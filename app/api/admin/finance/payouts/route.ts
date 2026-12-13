import { getPayouts } from '@/lib/dashboard-data'
import { CommissionStatus } from '@prisma/client'
import { NextRequest, NextResponse } from 'next/server'
import { requireOperationsAdmin } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    await requireOperationsAdmin()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  return NextResponse.json(await getPayouts())
}

export async function POST(request: NextRequest) {
  let adminUser
  try {
    adminUser = await requireOperationsAdmin()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const beneficiaryUserId = typeof body.beneficiaryUserId === 'string' ? body.beneficiaryUserId.trim() : ''
    if (!beneficiaryUserId) {
      return NextResponse.json({ error: 'Beneficiary user is required.' }, { status: 400 })
    }

    const ledgerIds: string[] | undefined = Array.isArray(body.ledgerIds)
      ? body.ledgerIds.filter((id: unknown): id is string => typeof id === 'string')
      : undefined

    if (ledgerIds && (!ledgerIds.length || ledgerIds.length !== body.ledgerIds.length)) return NextResponse.json({ error: 'Select valid ledger entries.' }, { status: 400 })
    const paymentMethod = typeof body.paymentMethod === 'string' && body.paymentMethod.trim()
      ? body.paymentMethod.trim()
      : 'BANK_TRANSFER'
    const referenceNo = typeof body.referenceNo === 'string' ? body.referenceNo.trim() || null : null
    const notes = typeof body.notes === 'string' ? body.notes.trim() || null : null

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

      const receiptNumber = `PAY-${new Date().getFullYear()}-${crypto.randomUUID().slice(0,12).toUpperCase()}`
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
      const updated = await tx.commissionLedger.updateMany({
        where: {
          id: { in: eligible.map((e) => e.id) },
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

      for (const row of eligible) {
        await tx.commissionLedger.update({where:{id:row.id},data:{paidAmount:row.netAmount}})
      }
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
