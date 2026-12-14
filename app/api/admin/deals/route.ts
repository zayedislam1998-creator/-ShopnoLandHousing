import { randomUUID } from 'node:crypto'
import { getDeals } from '@/lib/dashboard-data'
import { DealStatus, NotificationCategory, Prisma } from '@prisma/client'
import { NextRequest, NextResponse } from 'next/server'
import { parseFiniteNumber, parseJsonObject, prismaErrorResponse } from '@/lib/api-utils'
import { authErrorStatus, requireOperationsAdmin } from '@/lib/auth'
import { notifyAdmins, notifyUser } from '@/lib/notifications'
import { prisma } from '@/lib/prisma'

import { dealInclude } from '@/lib/deal-include'

export async function GET() {
  try {
    await requireOperationsAdmin()
  } catch (error) {
    const status = authErrorStatus(error)
    return NextResponse.json({ error: status === 403 ? 'Administrator access required.' : 'Unauthorized' }, { status })
  }

  return NextResponse.json(await getDeals())
}

export async function POST(request: NextRequest) {
  try {
    await requireOperationsAdmin()
  } catch (error) {
    const status = authErrorStatus(error)
    return NextResponse.json({ error: status === 403 ? 'Administrator access required.' : 'Unauthorized' }, { status })
  }

  const parsed = await parseJsonObject(request)
  if (!parsed.ok) return parsed.response
  const body = parsed.data

  try {
    const sourceInquiryId =
      typeof body.sourceInquiryId === 'string' && body.sourceInquiryId.trim()
        ? body.sourceInquiryId.trim()
        : null

    let buyerUserId = typeof body.buyerUserId === 'string' && body.buyerUserId.trim() ? body.buyerUserId.trim() : null
    let buyerName = typeof body.buyerName === 'string' ? body.buyerName.trim().slice(0, 120) || null : null
    let propertyId = typeof body.propertyId === 'string' && body.propertyId.trim() ? body.propertyId.trim() : null
    let referrerUserId =
      typeof body.referrerUserId === 'string' && body.referrerUserId.trim() ? body.referrerUserId.trim() : null

    if (sourceInquiryId) {
      const inq = await prisma.inquiry.findUnique({ where: { id: sourceInquiryId } })
      if (!inq) {
        return NextResponse.json({ error: 'Source inquiry not found.' }, { status: 404 })
      }
      buyerUserId = buyerUserId ?? inq.userId
      buyerName = buyerName ?? inq.name
      propertyId = propertyId ?? inq.propertyId
      referrerUserId = referrerUserId ?? inq.referredByUserId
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

    const dealAmount = Math.max(0, Math.round(parseFiniteNumber(body.dealAmount) ?? 0))
    const companyIncome = Math.max(0, Math.round(parseFiniteNumber(body.companyIncome) ?? 0))
    const confirmedReceiptAmount = Math.max(0, Math.round(parseFiniteNumber(body.confirmedReceiptAmount) ?? 0))
    const bookingAmount = Math.max(0, Math.round(parseFiniteNumber(body.bookingAmount) ?? 0))

    const dealNumber = `SLD-${new Date().getFullYear()}-${randomUUID().slice(0, 8).toUpperCase()}`

    const created = await prisma.$transaction(async (tx) => {
      if (sourceInquiryId) {
        const existingByInquiry = await tx.deal.findUnique({
          where: { sourceInquiryId },
          include: dealInclude,
        })
        if (existingByInquiry) {
          return { duplicate: existingByInquiry } as const
        }
      }

      const item = await tx.deal.create({
        data: {
          dealNumber,
          bookingAmount,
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
          notes: typeof body.notes === 'string' ? body.notes.trim().slice(0, 2000) || null : null,
        },
        include: dealInclude,
      })
      return { item } as const
    })

    if ('duplicate' in created) {
      return NextResponse.json(
        { error: 'A deal already exists for this inquiry.', item: created.duplicate, alreadyExists: true },
        { status: 409 },
      )
    }

    const dealItem = created.item
    await Promise.all([
      buyerUserId
        ? notifyUser(buyerUserId, {
            category: NotificationCategory.DEAL,
            eventKey: `deal:${dealItem.id}`,
            title: `Deal Created: ${dealItem.dealNumber}`,
            message: dealItem.property?.title || 'A new property/order deal has been created for your account.',
            href: '/account?tab=inquiries',
            entityType: 'Deal',
            entityId: dealItem.id,
          })
        : Promise.resolve(),
      notifyAdmins({
        actorId: buyerUserId,
        category: NotificationCategory.DEAL,
        eventKey: `admin-deal:${dealItem.id}`,
        title: `New Deal: ${dealItem.dealNumber}`,
        message: `${dealItem.buyerName || 'Customer'} · ${dealItem.property?.title || 'Deal recorded'}`,
        href: '/admin/sales/deals',
        entityType: 'Deal',
        entityId: dealItem.id,
      }),
    ])

    return NextResponse.json({ item: dealItem }, { status: 201 })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return NextResponse.json({ error: 'A deal already exists for this inquiry.' }, { status: 409 })
    }
    const mapped = prismaErrorResponse(error, 'Could not create deal.')
    if (mapped) return mapped
    console.error('Create deal error:', error)
    return NextResponse.json({ error: 'Could not create deal.' }, { status: 500 })
  }
}
