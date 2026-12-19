import { requireAdminUser } from '@/lib/auth'
import { CACHE_TAGS, invalidateTags } from '@/lib/cache-tags'
import { prisma } from '@/lib/prisma'
import { revalidatePath } from 'next/cache'
import { NextRequest, NextResponse } from 'next/server'

function toSlug(val: string): string {
  return val
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

export async function GET(request: NextRequest) {
  try {
    await requireAdminUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const withCover = new URL(request.url).searchParams.get('withCover') === '1'
  if (withCover) {
    const coverSelect = {
      where: { isPublished: true },
      orderBy: [{ isFeatured: 'desc' as const }, { sortOrder: 'asc' as const }, { id: 'asc' as const }],
      take: 1,
      select: {
        media: {
          orderBy: [{ isCover: 'desc' as const }, { sortOrder: 'asc' as const }],
          take: 1,
          select: { media: { select: { url: true, revision: true } } },
        },
      },
    }
    const parents = await prisma.propertyCategory.findMany({
      where: { isActive: true, parentId: null },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: {
        _count: { select: { properties: { where: { isPublished: true } } } },
        properties: coverSelect,
        children: {
          where: { isActive: true },
          orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
          include: {
            _count: { select: { properties: { where: { isPublished: true } } } },
            properties: coverSelect,
          },
        },
      },
    })
    return NextResponse.json({
      items: parents.map((cat) => {
        const sample = [...cat.properties, ...cat.children.flatMap((c) => c.properties)]
          .map((p) => p.media[0]?.media)
          .find((m) => m?.url)
        return {
          id: cat.id,
          name: cat.name,
          slug: cat.slug,
          productCount:
            cat._count.properties + cat.children.reduce((sum, child) => sum + child._count.properties, 0),
          coverImage: sample ? (sample.revision ? `${sample.url}?v=${sample.revision}` : sample.url) : '',
        }
      }),
    })
  }

  const items = await prisma.propertyCategory.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    include: {
      _count: { select: { properties: true, children: true } },
    },
  })

  return NextResponse.json({ items })
}

export async function POST(request: NextRequest) {
  try {
    await requireAdminUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const name = typeof body.name === 'string' ? body.name.trim() : ''
    if (!name) {
      return NextResponse.json({ error: 'Category name is required' }, { status: 400 })
    }

    const baseSlug = toSlug(body.slug || name) || `cat-${Date.now()}`
    let slug = baseSlug
    let counter = 1
    while (await prisma.propertyCategory.findUnique({ where: { slug } })) {
      slug = `${baseSlug}-${counter++}`
    }

    const created = await prisma.propertyCategory.create({
      data: {
        name,
        slug,
        description: typeof body.description === 'string' ? body.description.trim() || null : null,
        icon: typeof body.icon === 'string' ? body.icon.trim() || null : null,
        parentId: typeof body.parentId === 'string' && body.parentId.trim() ? body.parentId.trim() : null,
      },
    })

    invalidateTags(CACHE_TAGS.properties, CACHE_TAGS.gadgets)
    revalidatePath('/', 'layout')
    revalidatePath('/')
    revalidatePath('/properties')
    revalidatePath('/our-service')
    return NextResponse.json({ item: created }, { status: 201 })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to create category' },
      { status: 500 },
    )
  }
}

export async function PATCH(request: NextRequest) {
  try {
    await requireAdminUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const id = typeof body.id === 'string' ? body.id.trim() : ''
    if (!id) return NextResponse.json({ error: 'Category id required' }, { status: 400 })

    const updated = await prisma.propertyCategory.update({
      where: { id },
      data: {
        ...(typeof body.name === 'string' && body.name.trim() ? { name: body.name.trim() } : {}),
        ...(typeof body.description === 'string' ? { description: body.description.trim() || null } : {}),
        ...(body.parentId !== undefined ? { parentId: body.parentId || null } : {}),
        ...(typeof body.isActive === 'boolean' ? { isActive: body.isActive } : {}),
      },
    })

    invalidateTags(CACHE_TAGS.properties, CACHE_TAGS.gadgets)
    revalidatePath('/', 'layout')
    revalidatePath('/')
    revalidatePath('/properties')
    revalidatePath('/our-service')

    return NextResponse.json({ item: updated })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to update category' },
      { status: 500 },
    )
  }
}
