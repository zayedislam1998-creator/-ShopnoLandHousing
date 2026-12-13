import { InquiryStatus, NotificationCategory } from '@prisma/client'
import { NextRequest, NextResponse } from 'next/server'
import { requireAdminUser } from '@/lib/auth'
import { notifyUser } from '@/lib/notifications'
import { prisma } from '@/lib/prisma'

type RouteContext = {
  params: Promise<{ id: string }>
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    await requireAdminUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await context.params
  const body = await request.json()
  if (typeof body.status !== 'string' || !(body.status in InquiryStatus)) {
    return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
  }

  const updated = await prisma.inquiry.update({
    where: { id },
    data: { status: body.status as InquiryStatus },
  })

  if (updated.userId) {
    const isOrder = Boolean(updated.subject?.startsWith('Order') || updated.subject?.startsWith('Booking'))
    await notifyUser(updated.userId, {
      category: isOrder ? NotificationCategory.ORDER : NotificationCategory.INQUIRY,
      eventKey: `inq-status:${updated.id}:${updated.status}`,
      title: `Status Updated (${updated.status})`,
      message: `${updated.subject || 'Your inquiry'} is now marked as ${updated.status}.`,
      href: '/account?tab=inquiries',
      entityType: 'Inquiry',
      entityId: updated.id,
    })
  }

  return NextResponse.json({ item: updated })
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    await requireAdminUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await context.params
  await prisma.inquiry.delete({ where: { id } })
  return NextResponse.json({ deleted: true })
}
