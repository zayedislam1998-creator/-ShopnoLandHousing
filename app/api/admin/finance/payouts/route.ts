import { randomUUID } from 'node:crypto'
import { getPayouts } from '@/lib/dashboard-data'
import { CommissionStatus, Prisma } from '@prisma/client'
import { NextRequest, NextResponse } from 'next/server'
import { parseJsonObject } from '@/lib/api-utils'
import { authErrorStatus, requireOperationsAdmin } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

const ALLOWED_METHODS = new Set(['BANK_TRANSFER', 'CASH', 'CHEQUE', 'MOBILE_BANKING'])

export async function GET() {
  try {
    await requireOperationsAdmin()
  } catch (error) {
    const status = authErrorStatus(error)
    return NextResponse.json({ error: status === 403 ? 'Administrator access required.' : 'Unauthorized' }, { status })
  }

  return NextResponse.json(await getPayouts())
}

export async function POST(request: NextRequest) {
  let adminUser
  try {
    adminUser = await requireOperationsAdmin()
  } catch (error) {
    const status = authErrorStatus(error)
    return NextResponse.json({ error: status === 403 ? 'Administrator access required.' : 'Unauthorized' }, { status })
  }

  const parsed = await parseJsonObject(request)
  if (!parsed.ok) return parsed.response
  const body = parsed.data

  try {
    const beneficiaryUserId = typeof body.beneficiaryUserId === 'string' ? body.beneficiaryUserId.trim() : ''
    if (!beneficiaryUserId) {
      return NextResponse.json({ error: 'Beneficiary user is required.' }, { status: 400 })
    }

    const ledgerIds: string[] | undefined = Array.isArray(body.ledgerIds)
      ? body.ledgerIds.filter((id: unknown): id is string => typeof id === 'string' && id.trim().length > 0).map((id) => id.trim())
      : undefined

    if (Array.isArray(body.ledgerIds) && (!ledgerIds?.length || ledgerIds.length !== body.ledgerIds.length)) {
      return NextResponse.json({ error: 'Select valid ledger entries.' }, { status: 400 })
    }
    const rawMethod = typeof body.paymentMethod === 'string' ? body.paymentMethod.trim().toUpperCase() : ''
    const paymentMethod = rawMethod && ALLOWED_METHODS.has(rawMethod) ? rawMethod : 'BANK_TRANSFER'
    const referenceNo = typeof body.referenceNo === 'string' ? body.referenceNo.trim().slice(0, 120) || null : null
    const notes = typeof body.notes === 'string' ? body.notes.trim().slice(0, 1000) || null : null

    const payout = await prisma.$transaction(async (tx) => {
      const eligible = await tx.commissionLedger.findMany({
        where: {
          beneficiaryUserId,
          status: CommissionStatus.APPROVED,
          payoutId: null,
          netAmount: { gt: 0 },
          ...(ledgerIds && ledgerIds.length > 0 ? { id: { in: ledgerIds } } : {}),
        },
      })

      if (!eligible.length || (ledgerIds && eligible.length !== new Set(ledgerIds).size)) {
        throw new Error('NO_ELIGIBLE_COMMISSIONS')
      }

      const amount = eligible.reduce((sum, item) => sum + item.netAmount, 0)
      if (amount <= 0) {
        throw new Error('NO_ELIGIBLE_COMMISSIONS')
      }

      const receiptNumber = `PAY-${new Date().getFullYear()}-${randomUUID().slice(0, 12).toUpperCase()}`
      const createdPayout = await tx.agentPayout.create({
        data: {
          receiptNumber,
          beneficiaryUserId,
          amount,
          paymentMethod,
          referenceNo,
          notes,
          paidByUserId: adminUser.id,
        },
      })

      // Atomic status + payoutId lock prevents double-payout on concurrent operator clicks
      const eligibleIds = eligible.map((e) => e.id)
      const updated = await tx.commissionLedger.updateMany({
        where: {
          id: { in: eligibleIds },
          status: CommissionStatus.APPROVED,
          payoutId: null,
        },
        data: {
          status: CommissionStatus.PAID,
          payoutId: createdPayout.id,
        },
      })

      if (updated.count !== eligible.length) {
        throw new Error('CONCURRENT_PAYOUT_CONFLICT')
      }

      await tx.$executeRaw`
        UPDATE "CommissionLedger"
        SET "paidAmount" = "netAmount"
        WHERE "id" IN (${Prisma.join(eligibleIds)})
      `

      return tx.agentPayout.findUniqueOrThrow({
        where: { id: createdPayout.id },
        include: {
          beneficiary: { select: { id: true, firstName: true, lastName: true, email: true } },
          commissions: { select: { id: true, dealId: true, level: true, netAmount: true } },
        },
      })
    }, { isolationLevel: 'Serializable' })

    return NextResponse.json({ payout }, { status: 201 })
  } catch (error) {
    if ((error && typeof error === 'object' && 'code' in error && error.code === 'P2034') || error instanceof Error && (error.message === 'NO_ELIGIBLE_COMMISSIONS' || error.message === 'CONCURRENT_PAYOUT_CONFLICT')) {
      return NextResponse.json(
        { error: 'No unpaid approved commissions available (or already processed by another operator).' },
        { status: 409 },
      )
    }
    console.error('Issue payout error:', error)
    return NextResponse.json({ error: 'Could not issue payout receipt.' }, { status: 500 })
  }
}
