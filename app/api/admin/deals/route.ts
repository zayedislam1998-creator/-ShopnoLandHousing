import { getDeals } from '@/lib/dashboard-data'
import { DealStatus, NotificationCategory } from '@prisma/client'
import { NextRequest, NextResponse } from 'next/server'
import { requireOperationsAdmin } from '@/lib/auth'
import { notifyAdmins, notifyUser } from '@/lib/notifications'
import { prisma } from '@/lib/prisma'

import { dealInclude } from '@/lib/deal-include'

export async function GET() {
  try {
    await requireOperationsAdmin()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  return NextResponse.json(await getDeals())
}

export async function POST(request: NextRequest) {
  try {
    await requireOperationsAdmin()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const sourceInquiryId =
      typeof body.sourceInquiryId === 'string' && body.sourceInquiryId.trim()
        ? body.sourceInquiryId.trim()
        : null

    // Idempotency check: prevent duplicate Deal creation from repeated clicks on the same Inquiry
    if (sourceInquiryId) {
      const existingByInquiry = await prisma.deal.findUnique({
        where: { sourceInquiryId },
        include: dealInclude,
      })
      if (existingByInquiry) {
        return NextResponse.json(
          { error: 'A deal already exists for this inquiry.', item: existingByInquiry, alreadyExists: true },
          { status: 409 },
        )
      }
    }

    let buyerUserId = typeof body.buyerUserId === 'string' && body.buyerUserId.trim() ? body.buyerUserId.trim() : null
    let buyerName = typeof body.buyerName === 'string' ? body.buyerName.trim() || null : null
    let propertyId = typeof body.propertyId === 'string' && body.propertyId.trim() ? body.propertyId.trim() : null
    let referrerUserId =
      typeof body.referrerUserId === 'string' && body.referrerUserId.trim() ? body.referrerUserId.trim() : null

    if (sourceInquiryId) {
      const inq = await prisma.inquiry.findUnique({ where: { id: sourceInquiryId } })
      if (inq) {
        buyerUserId = buyerUserId ?? inq.userId
        buyerName = buyerName ?? inq.name
        propertyId = propertyId ?? inq.propertyId
        referrerUserId = referrerUserId ?? inq.referredByUserId
      }
    }

    // If buyerUser has an upline referrer and no explicit referrer was picked, default to buyer's referrer
    if (!referrerUserId && buyerUserId) {
      const buyer = await prisma.user.findUnique({ where: { id: buyerUserId }, select: { referredById: true } })
      if (buyer?.referredById) referrerUserId = buyer.referredById
    }

    let programId = typeof body.programId === 'string' && body.programId.trim() ? body.programId.trim() : null
    if (!programId) {
      const defaultProg = await prisma.commissionProgram.findFirst({
        where: { isActive: true },
        orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
        select: { id: true },
      })
      programId = defaultProg?.id ?? null
    }

    const dealAmount = Math.max(0, Math.round(Number(body.dealAmount ?? 0) || 0))
    const companyIncome = Math.max(0, Math.round(Number(body.companyIncome ?? 0) || 0))
    const confirmedReceiptAmount = Math.max(
      0,
      Math.round(Number(body.confirmedReceiptAmount ?? 0) || 0),
    )

    const dealNumber = `SLD-${new Date().getFullYear()}-${Date.now().toString(36).toUpperCase().slice(-5)}`

    const created = await prisma.deal.create({
      data: {
        dealNumber,
        bookingAmount: Math.max(0, Math.round(Number(body.bookingAmount) || 0)),
        propertyId,
        buyerUserId,
        buyerName,
        closingAgentId:
          typeof body.closingAgentId === 'string' && body.closingAgentId.trim() ? body.closingAgentId.trim() : null,
        referrerUserId,
        programId,
        sourceInquiryId,
        dealAmount,
        companyIncome: companyIncome || confirmedReceiptAmount,
        confirmedReceiptAmount,
        status: DealStatus.DRAFT,
        notes: typeof body.notes === 'string' ? body.notes.trim() || null : null,
      },
      include: dealInclude,
    })

    await Promise.all([
      buyerUserId
        ? notifyUser(buyerUserId, {
            category: NotificationCategory.DEAL,
            eventKey: `deal:${created.id}`,
            title: `Deal Created: ${created.dealNumber}`,
            message: created.property?.title || 'A new property/order deal has been created for your account.',
            href: '/account?tab=inquiries',
            entityType: 'Deal',
            entityId: created.id,
          })
        : Promise.resolve(),
      notifyAdmins({
        actorId: buyerUserId,
        category: NotificationCategory.DEAL,
        eventKey: `admin-deal:${created.id}`,
        title: `New Deal: ${created.dealNumber}`,
        message: `${created.buyerName || 'Customer'} · ${created.property?.title || 'Deal recorded'}`,
        href: '/admin/sales/deals',
        entityType: 'Deal',
        entityId: created.id,
      }),
    ])

    return NextResponse.json({ item: created }, { status: 201 })
  } catch (error) {
    console.error('Create deal error:', error)
    return NextResponse.json({ error: 'Could not create deal.' }, { status: 500 })
  }
}
