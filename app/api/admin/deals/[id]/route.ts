import { CommissionBasis, Prisma } from '@prisma/client'
import { NextRequest, NextResponse } from 'next/server'
import { requireOperationsAdmin } from '@/lib/auth'
import { calculateCommissionAllocations, resolveReferralChain, type CommissionRuleInput, type ReferralChainNode } from '@/lib/commissions'
import { dealInclude } from '@/lib/deal-include'
import { prisma } from '@/lib/prisma'

type Context = { params: Promise<{ id: string }> }
type Snapshot = { basis: CommissionBasis; rules: CommissionRuleInput[] }
const fail = (error: string, status = 409) => NextResponse.json({ error }, { status })

export async function PATCH(request: NextRequest, context: Context) {
  try { await requireOperationsAdmin() } catch { return fail('Administrator access required.', 403) }
  const { id } = await context.params
  try {
    const body = await request.json()
    for (const field of ['refundAmount', 'dealAmount', 'confirmedReceiptAmount', 'bookingAmount']) {
      const value = body[field]
      if (value !== undefined && (!Number.isSafeInteger(value) || value < 0 || value > 2147483647))
        return fail('Enter a non-negative whole amount in BDT.', 400)
    }
    return await prisma.$transaction(async tx => {
      await tx.$queryRaw`SELECT id FROM "Deal" WHERE id = ${id} FOR UPDATE`
      const deal = await tx.deal.findUnique({ where: { id }, include: { commissions: true } })
      if (!deal) return fail('Deal not found.', 404)
      const result = async () => NextResponse.json({ item: await tx.deal.findUniqueOrThrow({ where: { id }, include: dealInclude }) })
      switch (body.action ?? 'UPDATE_DRAFT') {
        case 'UPDATE_DRAFT': {
          if (deal.status !== 'DRAFT') return fail('Only draft deals can be edited.')
          await tx.deal.update({ where: { id }, data: {
            dealAmount: body.dealAmount, bookingAmount: body.bookingAmount, confirmedReceiptAmount: body.confirmedReceiptAmount,
            referrerUserId: body.referrerUserId === '' ? null : body.referrerUserId,
            programId: body.programId === '' ? null : body.programId,
            notes: typeof body.notes === 'string' ? body.notes.trim() || null : undefined,
          } })
          break
        }
        case 'CONFIRM_AND_CALCULATE': {
          if (deal.status === 'CANCELLED') return fail('Deal was cancelled.')
          if (deal.status !== 'DRAFT') return result()
          const programId = body.programId || deal.programId
          const referrerUserId = body.referrerUserId || deal.referrerUserId
          const companyIncome = body.confirmedReceiptAmount ?? deal.confirmedReceiptAmount
          const dealAmount = body.dealAmount ?? deal.dealAmount
          if (!companyIncome) return fail('Record a verified receipt.',400)
          if (!referrerUserId) {
            await tx.deal.update({where:{id},data:{companyIncome,dealAmount,confirmedReceiptAmount:companyIncome,status:'CONFIRMED',closedAt:new Date(),referralChainSnapshot:[],rulesSnapshot:{basis:'COMPANY_INCOME',rules:[]}}})
            if (deal.sourceInquiryId) await tx.inquiry.update({where:{id:deal.sourceInquiryId},data:{status:'CLOSED'}})
            return result()
          }
          if (!programId) return fail('Choose a commission program for the referred deal.',400)
          const program = await tx.commissionProgram.findUnique({ where: { id: programId }, include: { rules: true } })
          if (!program?.isActive) return fail('Choose an active program.', 400)
          const chain = await resolveReferralChain(referrerUserId, program.maxDepth, tx)
          if (!chain.length || chain.some(node => node.userId === deal.buyerUserId)) return fail('Invalid referral chain.', 400)
          const calculation = calculateCommissionAllocations({ ...program, dealAmount, companyIncome, bookingAmount: deal.bookingAmount, chain })
          if (calculation.capExceeded) return fail('Commission exceeds the configured payout cap.', 400)
          const rules = program.rules.map(({ id, level, label, minQualifyingAmount, maxQualifyingAmount, rewardType, rewardValue, isActive }) =>
            ({ id, level, label, minQualifyingAmount, maxQualifyingAmount, rewardType, rewardValue, isActive }))
          await tx.deal.update({ where: { id }, data: { programId, referrerUserId, companyIncome, dealAmount,
            confirmedReceiptAmount: companyIncome, status: 'CONFIRMED', closedAt: new Date(),
            referralChainSnapshot: chain, rulesSnapshot: { rules, basis: program.basis, maxDepth: program.maxDepth, cap: program.maxTotalPayoutPct },
          } })
          await tx.commissionLedger.createMany({ data: calculation.allocations.map(a => ({
            dealId: id, programId, beneficiaryUserId: a.beneficiaryUserId, level: a.level, ruleId: a.ruleId,
            qualifyingBase: a.qualifyingBase, calculatedAmount: a.calculatedAmount, netAmount: a.calculatedAmount,
            notes: a.ruleLabel, eventKey: `${id}:L${a.level}:${a.beneficiaryUserId}:INITIAL`,
          })) })
          if (deal.sourceInquiryId) await tx.inquiry.update({ where: { id: deal.sourceInquiryId }, data: { status: 'CLOSED' } })
          break
        }
        case 'APPROVE_COMMISSIONS': {
          if (deal.status !== 'CONFIRMED' && deal.status !== 'CLOSED') return fail('Confirm the deal before approval.')
          await tx.commissionLedger.updateMany({ where: { dealId: id, status: 'PENDING' }, data: { status: 'APPROVED' } })
          await tx.deal.update({ where: { id }, data: { status: 'CLOSED' } })
          break
        }
        case 'RECORD_REFUND': {
          const amount = body.refundAmount
          const eventId = body.eventId
          if (!amount || typeof eventId !== 'string' || !/^[a-zA-Z0-9-]{8,100}$/.test(eventId)) return fail('Refund amount and reference required.', 400)
          const prior = await tx.dealRefund.findUnique({ where: { id: eventId } })
          if (prior) return prior.dealId === id && prior.amount === amount ? result() : fail('Refund reference already used.')
          if (!['CONFIRMED','CLOSED'].includes(deal.status) || deal.refundedAmount !== body.expectedRefundedAmount)
            return fail('Deal or balance changed. Refresh before refunding.')
          const refundedAmount = deal.refundedAmount + amount
          const remaining = deal.confirmedReceiptAmount - refundedAmount
          if (remaining < 0) return fail('Refund exceeds available receipts.', 400)
          const snapshot = deal.rulesSnapshot as unknown as Snapshot | CommissionRuleInput[] | null
          if (!snapshot || !Array.isArray(deal.referralChainSnapshot)) return fail('Historical commission terms require review.')
          // The original format stored rule bands only. Use the recorded base where it disambiguates old deals.
          const historicalBase = deal.commissions[0]?.qualifyingBase
          const legacyBasis = historicalBase === deal.dealAmount && historicalBase !== deal.confirmedReceiptAmount ? 'DEAL_AMOUNT' : 'COMPANY_INCOME'
          const basis = Array.isArray(snapshot) ? legacyBasis : snapshot.basis
          const rules = Array.isArray(snapshot) ? snapshot.map(r => ({ ...r, isActive: r.isActive !== false })) : snapshot.rules
          const allocation = calculateCommissionAllocations({ basis, rules, maxDepth: 10,
            chain: deal.referralChainSnapshot as unknown as ReferralChainNode[], companyIncome: remaining,
            dealAmount: remaining > 0 ? deal.dealAmount : 0, bookingAmount: remaining > 0 ? Math.max(0, deal.bookingAmount - refundedAmount) : 0 })
          await tx.dealRefund.create({ data: { id: eventId, dealId: id, amount } })
          await tx.deal.update({ where: { id }, data: { refundedAmount, status: remaining === 0 ? 'CANCELLED' : deal.status } })
          for (const entry of deal.commissions) {
            const netAmount = allocation.allocations.find(a => a.level === entry.level && a.beneficiaryUserId === entry.beneficiaryUserId)?.calculatedAmount ?? 0
            await tx.commissionLedger.update({ where: { id: entry.id }, data: { netAmount, adjustmentAmount: netAmount - entry.calculatedAmount,
              status: entry.status !== 'PAID' && netAmount === 0 ? 'VOIDED' : entry.status } })
          }
          break
        }
        default: return fail('Unknown deal action.', 400)
      }
      return result()
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && ['P2034','P2002'].includes(error.code)) return fail('Concurrent change. Refresh and retry.')
    console.error('Deal update failed', error)
    return fail('Could not update deal.', 500)
  }
}

export async function DELETE(_request: NextRequest, context: Context) {
  try { await requireOperationsAdmin() } catch { return fail('Administrator access required.', 403) }
  const { id } = await context.params
  const removed = await prisma.deal.deleteMany({ where: { id, status: 'DRAFT', commissions: { none: {} } } })
  return removed.count ? NextResponse.json({ ok: true }) : fail('Only unposted drafts can be deleted.')
}
