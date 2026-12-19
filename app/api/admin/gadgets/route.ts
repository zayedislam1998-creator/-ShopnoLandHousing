import { revalidatePath } from 'next/cache'
import { NextRequest, NextResponse } from 'next/server'
import { GADGET_META } from '@/components/gadgets/types'
import { requireAdminUser } from '@/lib/auth'
import { CACHE_TAGS, invalidateTags } from '@/lib/cache-tags'
import { getRouteForPageSlug } from '@/lib/page-builder'
import { prisma } from '@/lib/prisma'
import { headerLogoKey, normalizeHeaderLogo } from '@/lib/header-logo'

export async function GET(request: NextRequest) {
  try {
    await requireAdminUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const pageSlug = new URL(request.url).searchParams.get('pageSlug') || 'home'

  const [gadgets, settings, logo] = await Promise.all([
    prisma.pageGadget.findMany({ where: { pageSlug }, orderBy: { sortOrder: 'asc' } }),
    prisma.siteSettings.findUnique({ where: { id: 'default' } }),
    prisma.pageGadget.findUnique({ where: { pageSlug_gadgetKey: headerLogoKey }, select: { content: true } }),
  ])

  return NextResponse.json({ gadgets, settings, headerLogo: normalizeHeaderLogo(logo?.content) })
}

export async function POST(request: NextRequest) {
  try {
    await requireAdminUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const pageSlug = typeof body.pageSlug === 'string' && body.pageSlug ? body.pageSlug : 'home'
    const baseType = String(body.gadgetType || '').trim()
    const meta = GADGET_META[baseType]
    if (!meta) {
      return NextResponse.json({ error: 'Invalid section type' }, { status: 400 })
    }

    const existing = await prisma.pageGadget.findMany({
      where: { pageSlug },
      orderBy: { sortOrder: 'asc' },
    })

    const hasExactBase = existing.some((g) => g.gadgetKey === baseType)
    const gadgetKey = hasExactBase ? `${baseType}__${Date.now().toString(36)}` : baseType
    const insertIndex =
      typeof body.insertIndex === 'number'
        ? Math.max(0, Math.min(existing.length, body.insertIndex))
        : existing.length

    const variant = Math.max(1, Math.min(meta.maxVariant, Number(body.variant) || meta.maxVariant))
    const title =
      typeof body.title === 'string' && body.title.trim() ? body.title.trim() : meta.label

    const created = await prisma.pageGadget.create({
      data: {
        pageSlug,
        gadgetKey,
        title,
        variant,
        isActive: true,
        sortOrder: insertIndex + 1,
        content: (body.content as object) ?? {},
      },
    })

    const reordered = [...existing]
    reordered.splice(insertIndex, 0, created)

    await prisma.$transaction(
      reordered.map((g, idx) =>
        prisma.pageGadget.update({
          where: { id: g.id },
          data: { sortOrder: idx + 1 },
        }),
      ),
    )

    invalidateTags(CACHE_TAGS.gadgets)
    revalidatePath('/', 'layout')
    revalidatePath(getRouteForPageSlug(pageSlug))

    const gadgets = await prisma.pageGadget.findMany({
      where: { pageSlug },
      orderBy: { sortOrder: 'asc' },
    })

    return NextResponse.json({ gadgets, createdId: created.id }, { status: 201 })
  } catch (error) {
    console.error('Failed to insert gadget:', error)
    return NextResponse.json({ error: 'Failed to add section' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    await requireAdminUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const pageSlug = typeof body.pageSlug === 'string' && body.pageSlug ? body.pageSlug : 'home'

    const updates: Array<{
      id: string
      title?: string
      variant?: number
      isActive?: boolean
      sortOrder?: number
      content?: Record<string, unknown>
    }> = Array.isArray(body.gadgets) ? body.gadgets : body.id ? [body] : []

    const logo = body.headerLogo && typeof body.headerLogo === 'object' && !Array.isArray(body.headerLogo)
      ? normalizeHeaderLogo(body.headerLogo) : null
    if (!logo && updates.length === 0 && typeof body.headerStyle !== 'number' && typeof body.footerStyle !== 'number') {
      return NextResponse.json({ error: 'No gadget updates provided' }, { status: 400 })
    }

    if (updates.length > 0) {
      await prisma.$transaction(
        updates.map((item) =>
          prisma.pageGadget.update({
            where: { id: item.id },
            data: {
              ...(typeof item.title === 'string' ? { title: item.title.trim() } : {}),
              ...(typeof item.variant === 'number'
                ? { variant: Math.max(1, Math.min(4, item.variant)) }
                : {}),
              ...(typeof item.isActive === 'boolean' ? { isActive: item.isActive } : {}),
              ...(typeof item.sortOrder === 'number' ? { sortOrder: item.sortOrder } : {}),
              ...(item.content !== undefined ? { content: item.content as object } : {}),
            },
          }),
        ),
      )
    }

    if (typeof body.headerStyle === 'number' || typeof body.footerStyle === 'number') {
      await prisma.siteSettings.upsert({
        where: { id: 'default' },
        update: {
          ...(typeof body.headerStyle === 'number'
            ? { headerStyle: Math.min(5, Math.max(1, body.headerStyle)) }
            : {}),
          ...(typeof body.footerStyle === 'number'
            ? { footerStyle: Math.min(4, Math.max(1, body.footerStyle)) }
            : {}),
        },
        create: {
          id: 'default',
          headerStyle: typeof body.headerStyle === 'number' ? body.headerStyle : 4,
          footerStyle: typeof body.footerStyle === 'number' ? body.footerStyle : 4,
        },
      })
    }

    if (logo) {
      await prisma.pageGadget.upsert({
        where: { pageSlug_gadgetKey: headerLogoKey },
        update: { content: logo },
        create: { ...headerLogoKey, title: 'Header Logo', content: logo },
      })
    }
    invalidateTags(CACHE_TAGS.gadgets, CACHE_TAGS.siteSettings)
    revalidatePath('/', 'layout')
    revalidatePath(getRouteForPageSlug(pageSlug))

    const gadgets = await prisma.pageGadget.findMany({
      where: { pageSlug },
      orderBy: { sortOrder: 'asc' },
    })

    return NextResponse.json({ gadgets })
  } catch (error) {
    console.error('Failed to update gadgets:', error)
    return NextResponse.json({ error: 'Failed to update gadgets' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    await requireAdminUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const url = new URL(request.url)
  const id = url.searchParams.get('id')
  const pageSlug = url.searchParams.get('pageSlug') || 'home'
  if (!id) {
    return NextResponse.json({ error: 'Missing gadget id' }, { status: 400 })
  }

  try {
    const existing = await prisma.pageGadget.findUnique({ where: { id } })
    const targetSlug = existing?.pageSlug || pageSlug
    await prisma.pageGadget.delete({ where: { id } })
    const remaining = await prisma.pageGadget.findMany({
      where: { pageSlug: targetSlug },
      orderBy: { sortOrder: 'asc' },
    })
    await prisma.$transaction(
      remaining.map((g, idx) =>
        prisma.pageGadget.update({
          where: { id: g.id },
          data: { sortOrder: idx + 1 },
        }),
      ),
    )

    invalidateTags(CACHE_TAGS.gadgets)
    revalidatePath('/', 'layout')
    revalidatePath(getRouteForPageSlug(targetSlug))

    return NextResponse.json({ gadgets: remaining })
  } catch (error) {
    console.error('Failed to delete gadget:', error)
    return NextResponse.json({ error: 'Failed to delete section' }, { status: 500 })
  }
}
