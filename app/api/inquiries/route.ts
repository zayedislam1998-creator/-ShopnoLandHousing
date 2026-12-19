import { NextRequest, NextResponse } from 'next/server'
import { NotificationCategory } from '@prisma/client'
import { isPlainObject, parseJsonObject, prismaErrorResponse } from '@/lib/api-utils'
import { getCurrentUser } from '@/lib/auth'
import { REFERRAL_COOKIE_NAME } from '@/lib/commissions'
import { notifyAdmins, notifyUser } from '@/lib/notifications'
import { prisma } from '@/lib/prisma'
import { listingFlowFor } from '@/lib/listing-flow'
import { formatProductPrice, productName } from '@/lib/product-display'
import { checkRateLimit, getClientIp } from '@/lib/rate-limit'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export async function POST(request: NextRequest) {
  const ip = getClientIp(request)
  const limit = checkRateLimit('inquiries', ip, 15, 10 * 60_000)
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many inquiries submitted. Please try again shortly.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSec) } },
    )
  }

  const parsed = await parseJsonObject(request)
  if (!parsed.ok) return parsed.response
  const body = parsed.data

  try {
    const currentUser = await getCurrentUser()
    const name = typeof body.name === 'string' ? body.name.trim().slice(0, 120) : ''
    const phone = typeof body.phone === 'string' ? body.phone.trim().slice(0, 40) : ''
    let message = typeof body.message === 'string' ? body.message.trim().slice(0, 4000) : ''
    let subject = typeof body.subject === 'string' ? body.subject.trim().slice(0, 200) || null : null
    const order = isPlainObject(body.order) ? body.order : undefined
    if (!order && (body.order !== undefined || subject?.startsWith('Order ['))) {
      return NextResponse.json({ error: 'Please reopen the order form and try again.' }, { status: 400 })
    }

    if (!name || !phone || (!order && !message) || phone.length < 5) {
      return NextResponse.json(
        { error: 'Name, valid phone number, and message are required.' },
        { status: 400 },
      )
    }

    const emailInput =
      typeof body.email === 'string' ? body.email.trim().toLowerCase().slice(0, 180) || null : null
    if (emailInput && !EMAIL_RE.test(emailInput)) {
      return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 })
    }

    const propertyId = typeof body.propertyId === 'string' && body.propertyId.trim() ? body.propertyId.trim() : null
    if (order && !propertyId) return NextResponse.json({ error: 'Select a product.' }, { status: 400 })
    if (propertyId) {
      const targetProperty = await prisma.property.findFirst({
        where: { id: propertyId, isPublished: true },
        select: { id: true, title: true, sku: true, status: true, type: true, commerceMode: true,
          priceMin: true, priceMax: true, dynamicSpecs: true },
      })
      if (!targetProperty) {
        return NextResponse.json({ error: 'Selected listing was not found.' }, { status: 404 })
      }
      if (order) {
        const flow = listingFlowFor(targetProperty)
        const specs = targetProperty.dynamicSpecs as Record<string, unknown> | null
        const qty = order.quantity
        const address = typeof order.address === 'string' ? order.address.trim() : ''
        const note = typeof order.note === 'string' ? order.note.trim() : ''
        const limit = typeof specs?.stockQuantity === 'number' && specs.stockQuantity > 0 ? specs.stockQuantity : 999
        if (flow.kind !== 'product' || flow.isUnavailable || flow.confirmPrice !== order.confirmPrice ||
            (!flow.confirmPrice && order.unitPrice !== targetProperty.priceMin)) {
          return NextResponse.json({ error: 'Listing changed. Refresh and review your order.' }, { status: 409 })
        }
        if (typeof qty !== 'number' || !Number.isSafeInteger(qty) || qty < 1 || qty > limit ||
            !address || address.length > 500 || note.length > 2000) {
          return NextResponse.json({ error: 'Check quantity, delivery address and note.' }, { status: 400 })
        }
        const { currencySign } = await prisma.siteSettings.findUnique({
          where: { id: 'default' }, select: { currencySign: true },
        }) ?? { currencySign: '৳' }
        const product = productName(targetProperty.title)
        subject = `Order [${flow.confirmPrice ? 'Price pending' : 'COD'}]: ${product} ×${qty}`.slice(0, 200)
        message = [
          `Product: ${product}`, targetProperty.sku && `SKU: ${targetProperty.sku}`,
          `Quantity: ${qty}`, `Payment: ${flow.paymentTitle}`,
          `Listed price: ${formatProductPrice({ ...targetProperty, dynamicSpecs: specs }, currencySign)}`,
          flow.confirmPrice ? 'Total: Pending price confirmation' : `Total: ${currencySign} ${(targetProperty.priceMin * qty).toLocaleString('en-US')}`,
          `Delivery address: ${address}`, note && `Customer note: ${note}`,
        ].filter(Boolean).join('\n')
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

    const inquiry = await prisma.inquiry.create({
      data: {
        name,
        phone,
        email: emailInput ?? currentUser?.email ?? null,
        subject,
        message,
        propertyId,
        userId: currentUser?.id ?? null,
        referralCode,
        referredByUserId,
      },
      select: {
        id: true,
        name: true,
        subject: true,
        propertyId: true,
        status: true,
        createdAt: true,
      },
    })

    const isOrder = Boolean(propertyId && (order || inquiry.subject?.startsWith('Booking [')))
    const cat = isOrder ? NotificationCategory.ORDER : NotificationCategory.INQUIRY
    await Promise.all([
      currentUser?.id
        ? notifyUser(currentUser.id, {
            actorId: currentUser.id,
            category: cat,
            eventKey: `member-inq:${inquiry.id}`,
            title: isOrder ? `Received: ${inquiry.subject}` : `Inquiry Received: ${inquiry.subject || 'Inquiry'}`,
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
    const mapped = prismaErrorResponse(error, 'Could not submit inquiry')
    if (mapped) return mapped
    console.error('Create inquiry error:', error)
    return NextResponse.json({ error: 'Could not submit inquiry' }, { status: 500 })
  }
}
