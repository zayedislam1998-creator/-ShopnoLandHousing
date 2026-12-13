import { NotificationCategory } from '@prisma/client'
import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { REFERRAL_COOKIE_NAME } from '@/lib/commissions'
import { notifyAdmins, notifyUser } from '@/lib/notifications'
import { prisma } from '@/lib/prisma'

export async function POST(request: NextRequest) {
  try {
    const currentUser = await getCurrentUser()
    const body = await request.json()
    const name = typeof body.name === 'string' ? body.name.trim().slice(0, 120) : ''
    const phone = typeof body.phone === 'string' ? body.phone.trim().slice(0, 40) : ''
    const message = typeof body.message === 'string' ? body.message.trim().slice(0, 4000) : ''

    if (!name || !phone || !message) {
      return NextResponse.json(
        { error: 'Name, phone number, and message are required.' },
        { status: 400 },
      )
    }

    const propertyId = typeof body.propertyId === 'string' && body.propertyId.trim() ? body.propertyId.trim() : null
    if (propertyId) {
      const targetProperty = await prisma.property.findFirst({
        where: { id: propertyId, isPublished: true },
        select: { id: true },
      })
      if (!targetProperty) {
        return NextResponse.json({ error: 'Selected listing was not found.' }, { status: 404 })
      }
    }

    const rawRefCode =
      (typeof body.referralCode === 'string' && body.referralCode.trim()) ||
      request.cookies.get(REFERRAL_COOKIE_NAME)?.value?.trim() ||
      ''
    let referralCode: string | null = null
    let referredByUserId: string | null = null
    if (rawRefCode) {
      const refOwner = await prisma.user.findUnique({
        where: { referralCode: rawRefCode.toUpperCase() },
        select: { id: true, referralCode: true },
      })
      if (refOwner && refOwner.id !== currentUser?.id) {
        referralCode = refOwner.referralCode
        referredByUserId = refOwner.id
      }
    }

    const emailInput =
      typeof body.email === 'string' ? body.email.trim().toLowerCase().slice(0, 180) || null : null
    const inquiry = await prisma.inquiry.create({
      data: {
        name,
        phone,
        email: emailInput ?? currentUser?.email ?? null,
        subject: typeof body.subject === 'string' ? body.subject.trim().slice(0, 200) || null : null,
        message,
        propertyId,
        userId: currentUser?.id ?? null,
        referralCode,
        referredByUserId,
      },
    })

    const isOrder = Boolean(inquiry.subject?.startsWith('Order') || inquiry.subject?.startsWith('Booking'))
    const cat = isOrder ? NotificationCategory.ORDER : NotificationCategory.INQUIRY
    await Promise.all([
      currentUser?.id
        ? notifyUser(currentUser.id, {
            actorId: currentUser.id,
            category: cat,
            eventKey: `member-inq:${inquiry.id}`,
            title: isOrder ? `Confirmed: ${inquiry.subject}` : `Inquiry Received: ${inquiry.subject || 'Inquiry'}`,
            message: 'Our team has received your request and will contact you shortly.',
            href: '/account?tab=inquiries',
            entityType: 'Inquiry',
            entityId: inquiry.id,
          })
        : Promise.resolve(),
      notifyAdmins({
        actorId: currentUser?.id ?? null,
        category: cat,
        eventKey: `inq:${inquiry.id}`,
        title: `${isOrder ? 'New Order / Booking' : 'New Inquiry'}: ${inquiry.name}`,
        message: inquiry.subject || 'Website contact inquiry',
        href: '/admin/messages',
        entityType: 'Inquiry',
        entityId: inquiry.id,
      }),
    ])

    return NextResponse.json({ inquiry }, { status: 201 })
  } catch (error) {
    console.error('Create inquiry error:', error)
    return NextResponse.json({ error: 'Could not submit inquiry' }, { status: 500 })
  }
}
