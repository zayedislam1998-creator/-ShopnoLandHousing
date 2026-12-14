import { ReviewStatus } from '@prisma/client'
import { revalidatePath } from 'next/cache'
import { NextRequest, NextResponse } from 'next/server'
import { parseFiniteNumber, parseJsonObject, prismaErrorResponse } from '@/lib/api-utils'
import { requireAdminUser } from '@/lib/auth'
import { CACHE_TAGS, invalidateTags } from '@/lib/cache-tags'
import { sanitizeSafeHref } from '@/lib/safe-url'
import { prisma } from '@/lib/prisma'

type RouteContext = { params: Promise<{ id: string }> }

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    await requireAdminUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const parsed = await parseJsonObject(request)
  if (!parsed.ok) return parsed.response
  const body = parsed.data

  const { id } = await context.params

  try {
    if (body.kind === 'review') {
      if (typeof body.status !== 'string' || !(body.status in ReviewStatus)) {
        return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
      }
      const item = await prisma.review.update({
        where: { id },
        data: { status: body.status as ReviewStatus },
      })
      invalidateTags(CACHE_TAGS.reviews)
      revalidatePath('/reviews')
      return NextResponse.json({ item })
    }

    const ratingRaw = parseFiniteNumber(body.rating)
    const item = await prisma.testimonial.update({
      where: { id },
      data: {
        ...(typeof body.clientName === 'string' && body.clientName.trim()
          ? { clientName: body.clientName.trim().slice(0, 120) }
          : {}),
        ...(body.clientRole !== undefined
          ? { clientRole: typeof body.clientRole === 'string' ? body.clientRole.trim().slice(0, 120) || null : null }
          : {}),
        ...(typeof body.quote === 'string' && body.quote.trim() ? { quote: body.quote.trim().slice(0, 2000) } : {}),
        ...(ratingRaw !== null ? { rating: Math.min(5, Math.max(1, Math.round(ratingRaw))) } : {}),
        ...(body.avatarUrl !== undefined
          ? { avatarUrl: typeof body.avatarUrl === 'string' ? sanitizeSafeHref(body.avatarUrl, '') || null : null }
          : {}),
        ...(typeof body.isActive === 'boolean' ? { isActive: body.isActive } : {}),
      },
    })

    invalidateTags(CACHE_TAGS.testimonials)
    revalidatePath('/')
    revalidatePath('/reviews')
    return NextResponse.json({ item })
  } catch (error) {
    return (
      prismaErrorResponse(error, 'Failed to update review', 'Record not found') ??
      NextResponse.json({ error: 'Failed to update review' }, { status: 500 })
    )
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    await requireAdminUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await context.params
  const kind = new URL(request.url).searchParams.get('kind')
  try {
    if (kind === 'review') {
      await prisma.review.delete({ where: { id } })
      invalidateTags(CACHE_TAGS.reviews)
      revalidatePath('/reviews')
    } else {
      await prisma.testimonial.delete({ where: { id } })
      invalidateTags(CACHE_TAGS.testimonials)
      revalidatePath('/')
      revalidatePath('/reviews')
    }
    return NextResponse.json({ deleted: true })
  } catch (error) {
    return (
      prismaErrorResponse(error, 'Failed to delete review', 'Record not found') ??
      NextResponse.json({ error: 'Failed to delete review' }, { status: 500 })
    )
  }
}
