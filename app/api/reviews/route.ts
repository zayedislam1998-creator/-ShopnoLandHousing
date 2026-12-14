import { NotificationCategory } from '@prisma/client'
import { NextRequest, NextResponse } from 'next/server'
import { parseFiniteNumber, parseJsonObject } from '@/lib/api-utils'
import { notifyAdmins } from '@/lib/notifications'
import { prisma } from '@/lib/prisma'
import { checkRateLimit, getClientIp } from '@/lib/rate-limit'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export async function POST(request: NextRequest) {
  const ip = getClientIp(request)
  const limit = checkRateLimit('reviews', ip, 10, 15 * 60_000)
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many review submissions. Please try again later.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSec) } },
    )
  }

  const parsed = await parseJsonObject(request)
  if (!parsed.ok) return parsed.response
  const body = parsed.data

  try {
    const propertyId = typeof body.propertyId === 'string' ? body.propertyId.trim() : ''
    const authorName = typeof body.authorName === 'string' ? body.authorName.trim().slice(0, 120) : ''
    const comment = typeof body.comment === 'string' ? body.comment.trim().slice(0, 2000) : ''
    const authorEmail =
      typeof body.authorEmail === 'string' ? body.authorEmail.trim().toLowerCase().slice(0, 180) || null : null

    if (!propertyId || !authorName || !comment) {
      return NextResponse.json({ error: 'Property, name, and comment are required.' }, { status: 400 })
    }
    if (authorEmail && !EMAIL_RE.test(authorEmail)) {
      return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 })
    }

    const targetProperty = await prisma.property.findFirst({
      where: { id: propertyId, isPublished: true },
      select: { id: true },
    })
    if (!targetProperty) {
      return NextResponse.json({ error: 'Listing not found.' }, { status: 404 })
    }

    const ratingRaw = parseFiniteNumber(body.rating)
    const rating = Math.min(5, Math.max(1, Math.round(ratingRaw ?? 5)))

    const review = await prisma.review.create({
      data: {
        propertyId,
        authorName,
        authorEmail,
        rating,
        comment,
      },
      select: {
        id: true,
        propertyId: true,
        authorName: true,
        rating: true,
        comment: true,
        status: true,
        createdAt: true,
      },
    })

    await notifyAdmins({
      category: NotificationCategory.REVIEW,
      eventKey: `review:${review.id}`,
      title: `Pending Review from ${review.authorName}`,
      message: `Rated ${review.rating}/5 · awaiting moderation.`,
      href: '/admin/reviews',
      entityType: 'Review',
      entityId: review.id,
    })

    return NextResponse.json({ review }, { status: 201 })
  } catch (error) {
    console.error('Submit review error:', error)
    return NextResponse.json({ error: 'Failed to submit review' }, { status: 500 })
  }
}
