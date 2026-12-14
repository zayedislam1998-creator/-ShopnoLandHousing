import { revalidatePath } from 'next/cache'
import { NextRequest, NextResponse } from 'next/server'
import { requireAdminUser } from '@/lib/auth'
import { CACHE_TAGS, invalidateTags } from '@/lib/cache-tags'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    await requireAdminUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const [testimonials, reviews] = await Promise.all([
    prisma.testimonial.findMany({ orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }], take: 100 }),
    prisma.review.findMany({
      include: { property: { select: { id: true, title: true, slug: true } } },
      orderBy: { createdAt: 'desc' },
      take: 200,
    }),
  ])

  return NextResponse.json({ testimonials, reviews })
}

export async function POST(request: NextRequest) {
  try {
    await requireAdminUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const clientName = typeof body.clientName === 'string' ? body.clientName.trim() : ''
    const quote = typeof body.quote === 'string' ? body.quote.trim() : ''
    if (!clientName || !quote) {
      return NextResponse.json({ error: 'Client name and quote are required' }, { status: 400 })
    }

    const item = await prisma.testimonial.create({
      data: {
        clientName,
        clientRole: typeof body.clientRole === 'string' ? body.clientRole.trim() || null : null,
        quote,
        rating: Math.min(5, Math.max(1, Number(body.rating ?? 5) || 5)),
        avatarUrl: typeof body.avatarUrl === 'string' ? body.avatarUrl.trim() || null : null,
        isActive: body.isActive !== false,
        sortOrder: Number(body.sortOrder ?? 0) || 0,
      },
    })

    invalidateTags(CACHE_TAGS.testimonials)
    revalidatePath('/')
    return NextResponse.json({ item }, { status: 201 })
  } catch (error) {
    console.error('Create testimonial error:', error)
    return NextResponse.json({ error: 'Failed to create testimonial' }, { status: 500 })
  }
}
