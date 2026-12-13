import { ReviewStatus } from '@prisma/client'
import { revalidatePath } from 'next/cache'
import { NextRequest, NextResponse } from 'next/server'
import { requireAdminUser } from '@/lib/auth'
import { CACHE_TAGS, invalidateTags } from '@/lib/cache-tags'
import { prisma } from '@/lib/prisma'

type RouteContext = { params: Promise<{ id: string }> }

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    await requireAdminUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await context.params
  const body = await request.json()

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

  const item = await prisma.testimonial.update({
    where: { id },
    data: {
      ...(typeof body.clientName === 'string' && body.clientName.trim()
        ? { clientName: body.clientName.trim() }
        : {}),
      ...(body.clientRole !== undefined
        ? { clientRole: typeof body.clientRole === 'string' ? body.clientRole.trim() || null : null }
        : {}),
      ...(typeof body.quote === 'string' && body.quote.trim() ? { quote: body.quote.trim() } : {}),
      ...(typeof body.rating === 'number' ? { rating: Math.min(5, Math.max(1, body.rating)) } : {}),
      ...(body.avatarUrl !== undefined
        ? { avatarUrl: typeof body.avatarUrl === 'string' ? body.avatarUrl.trim() || null : null }
        : {}),
      ...(typeof body.isActive === 'boolean' ? { isActive: body.isActive } : {}),
    },
  })

  invalidateTags(CACHE_TAGS.testimonials)
  revalidatePath('/')
  return NextResponse.json({ item })
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    await requireAdminUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await context.params
  const kind = new URL(request.url).searchParams.get('kind')
  if (kind === 'review') {
    await prisma.review.delete({ where: { id } })
    invalidateTags(CACHE_TAGS.reviews)
    revalidatePath('/reviews')
  } else {
    await prisma.testimonial.delete({ where: { id } })
    invalidateTags(CACHE_TAGS.testimonials)
    revalidatePath('/')
  }
  return NextResponse.json({ deleted: true })
}
