import { revalidatePath } from 'next/cache'
import { NextRequest, NextResponse } from 'next/server'
import { requireAdminUser } from '@/lib/auth'
import { CACHE_TAGS, invalidateTags } from '@/lib/cache-tags'
import { prisma } from '@/lib/prisma'

function makeSlug(title: string): string {
  const base =
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'post'
  return `${base}-${Date.now().toString(36)}`
}

export async function GET() {
  try {
    await requireAdminUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const items = await prisma.blogPost.findMany({
    include: { author: { select: { firstName: true, lastName: true } } },
    orderBy: { createdAt: 'desc' },
    take: 200,
  })

  return NextResponse.json({ items })
}

export async function POST(request: NextRequest) {
  let user
  try {
    user = await requireAdminUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const title = typeof body.title === 'string' ? body.title.trim() : ''
    const content = typeof body.content === 'string' ? body.content.trim() : ''

    if (!title || !content) {
      return NextResponse.json({ error: 'Title and content are required' }, { status: 400 })
    }

    const isPublished = body.isPublished !== false
    const created = await prisma.blogPost.create({
      data: {
        slug: makeSlug(title),
        title,
        excerpt: typeof body.excerpt === 'string' ? body.excerpt.trim() || null : null,
        content,
        coverImageUrl: typeof body.coverImageUrl === 'string' ? body.coverImageUrl.trim() || null : null,
        category: typeof body.category === 'string' ? body.category.trim() || null : null,
        tags: Array.isArray(body.tags)
          ? body.tags.filter((t: unknown): t is string => typeof t === 'string' && t.trim().length > 0)
          : [],
        isPublished,
        publishedAt: isPublished ? new Date() : null,
        authorId: user.id,
      },
    })

    invalidateTags(CACHE_TAGS.posts)
    revalidatePath('/')
    revalidatePath('/blog')

    return NextResponse.json({ item: created }, { status: 201 })
  } catch (error) {
    console.error('Create post error:', error)
    return NextResponse.json({ error: 'Failed to create post' }, { status: 500 })
  }
}
