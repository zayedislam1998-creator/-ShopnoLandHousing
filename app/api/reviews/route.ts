import { NotificationCategory } from '@prisma/client'
import { NextRequest, NextResponse } from 'next/server'
import { notifyAdmins } from '@/lib/notifications'
import { prisma } from '@/lib/prisma'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const propertyId = typeof body.propertyId === 'string' ? body.propertyId.trim() : ''
    const authorName = typeof body.authorName === 'string' ? body.authorName.trim().slice(0, 120) : ''
    const comment = typeof body.comment === 'string' ? body.comment.trim().slice(0, 2000) : ''

    if (!propertyId || !authorName || !comment) {
      return NextResponse.json({ error: 'Property, name, and comment are required.' }, { status: 400 })
    }

    const targetProperty = await prisma.property.findFirst({
      where: { id: propertyId, isPublished: true },
      select: { id: true },
    })
    if (!targetProperty) {
      return NextResponse.json({ error: 'Listing not found.' }, { status: 404 })
    }

    const review = await prisma.review.create({
      data: {
        propertyId,
        authorName,
        authorEmail:
          typeof body.authorEmail === 'string' ? body.authorEmail.trim().slice(0, 180) || null : null,
        rating: Math.min(5, Math.max(1, Number(body.rating ?? 5) || 5)),
        comment,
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
