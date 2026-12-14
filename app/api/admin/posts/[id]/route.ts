import { revalidatePath } from 'next/cache'
import { NextRequest, NextResponse } from 'next/server'
import { parseJsonObject, prismaErrorResponse } from '@/lib/api-utils'
import { requireAdminUser } from '@/lib/auth'
import { CACHE_TAGS, invalidateTags } from '@/lib/cache-tags'
import { sanitizeSafeHref } from '@/lib/safe-url'
import { prisma } from '@/lib/prisma'

type RouteContext = { params: Promise<{ id: string }> }

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    await requireAdminUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await context.params
  const item = await prisma.blogPost.findUnique({ where: { id } })
  if (!item) return NextResponse.json({ error: 'Post not found' }, { status: 404 })
  return NextResponse.json({ item })
}

export async function PUT(request: NextRequest, context: RouteContext) {
  try {
    await requireAdminUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const parsed = await parseJsonObject(request)
  if (!parsed.ok) return parsed.response
  const body = parsed.data

  const { id } = await context.params
  const existing = await prisma.blogPost.findUnique({ where: { id } })
  if (!existing) return NextResponse.json({ error: 'Post not found' }, { status: 404 })

  const nextPublished = typeof body.isPublished === 'boolean' ? body.isPublished : existing.isPublished

  const item = await prisma.blogPost.update({
    where: { id },
    data: {
      ...(typeof body.title === 'string' && body.title.trim() ? { title: body.title.trim().slice(0, 200) } : {}),
      ...(body.excerpt !== undefined ? { excerpt: typeof body.excerpt === 'string' ? body.excerpt.trim().slice(0, 500) || null : null } : {}),
      ...(typeof body.content === 'string' && body.content.trim() ? { content: body.content.trim() } : {}),
      ...(body.coverImageUrl !== undefined
        ? { coverImageUrl: typeof body.coverImageUrl === 'string' ? sanitizeSafeHref(body.coverImageUrl, '') || null : null }
        : {}),
      ...(body.category !== undefined ? { category: typeof body.category === 'string' ? body.category.trim().slice(0, 80) || null : null } : {}),
      ...(Array.isArray(body.tags)
        ? { tags: body.tags.filter((t): t is string => typeof t === 'string' && t.trim().length > 0).map((t) => t.trim()) }
        : {}),
      isPublished: nextPublished,
      publishedAt: nextPublished && !existing.publishedAt ? new Date() : existing.publishedAt,
    },
  })

  invalidateTags(CACHE_TAGS.posts)
  revalidatePath('/')
  revalidatePath('/blog')
  revalidatePath(`/blog/${item.slug}`)

  return NextResponse.json({ item })
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    await requireAdminUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await context.params
  try {
    const deleted = await prisma.blogPost.delete({ where: { id }, select: { slug: true } })
    invalidateTags(CACHE_TAGS.posts)
    revalidatePath('/')
    revalidatePath('/blog')
    revalidatePath(`/blog/${deleted.slug}`)
    return NextResponse.json({ deleted: true })
  } catch (error) {
    return (
      prismaErrorResponse(error, 'Failed to delete post', 'Post not found') ??
      NextResponse.json({ error: 'Failed to delete post' }, { status: 500 })
    )
  }
}
