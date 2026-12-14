import { mayAttachMedia } from '@/lib/media-links'
import { ListingStatus, NotificationCategory, PropertyType } from '@prisma/client'
import { revalidatePath } from 'next/cache'
import { NextRequest, NextResponse } from 'next/server'
import { requireAdminUser } from '@/lib/auth'
import { CACHE_TAGS, invalidateTags } from '@/lib/cache-tags'
import { notifyUser } from '@/lib/notifications'
import { prisma } from '@/lib/prisma'
import { propertyInclude, serializeProperty } from '@/lib/properties'

type RouteContext = {
  params: Promise<{ id: string }>
}

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    await requireAdminUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await context.params
  const row = await prisma.property.findUnique({
    where: { id },
    include: propertyInclude,
  })

  if (!row) {
    return NextResponse.json({ error: 'Property not found' }, { status: 404 })
  }

  return NextResponse.json({ item: serializeProperty(row) })
}

export async function PUT(request: NextRequest, context: RouteContext) {
  try {
    await requireAdminUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await context.params
  try {
    const body = await request.json()

    const existing = await prisma.property.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: 'Property not found' }, { status: 404 })
    }

    const mediaIds: string[] | undefined = Array.isArray(body.mediaIds)
      ? body.mediaIds.filter((mId: unknown): mId is string => typeof mId === 'string')
      : undefined

    if (mediaIds && !(await mayAttachMedia(mediaIds, null, id))) {
      return NextResponse.json({ error: 'Choose images from your own library.' }, { status: 403 })
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (mediaIds) {
        await tx.propertyMedia.deleteMany({ where: { propertyId: id } })
      }

      return tx.property.update({
        where: { id },
        data: {
          ...(typeof body.title === 'string' && body.title.trim() ? { title: body.title.trim() } : {}),
          ...(body.nameBn !== undefined ? { nameBn: typeof body.nameBn === 'string' ? body.nameBn.trim() || null : null } : {}),
          ...(body.sku !== undefined ? { sku: typeof body.sku === 'string' ? body.sku.trim() || null : null } : {}),
          ...(body.categoryId !== undefined ? { categoryId: typeof body.categoryId === 'string' && body.categoryId.trim() ? body.categoryId.trim() : null } : {}),
          ...(body.sortOrder !== undefined ? { sortOrder: Math.max(0, Number(body.sortOrder) || 0) } : {}),
          ...(Array.isArray(body.tags) ? { tags: body.tags.filter((t: unknown): t is string => typeof t === 'string' && t.trim().length > 0).map((t: string) => t.trim()) } : {}),
          ...(body.seoMeta !== undefined && typeof body.seoMeta === 'object' ? { seoMeta: body.seoMeta } : {}),
          ...(body.dynamicSpecs !== undefined && typeof body.dynamicSpecs === 'object' ? { dynamicSpecs: body.dynamicSpecs } : {}),
          ...(body.summary !== undefined ? { summary: typeof body.summary === 'string' ? body.summary.trim() || null : null } : {}),
          ...(body.description !== undefined ? { description: typeof body.description === 'string' ? body.description.trim() || null : null } : {}),
          ...(typeof body.status === 'string' && body.status in ListingStatus
            ? { status: body.status as ListingStatus }
            : {}),
          ...(typeof body.type === 'string' && body.type in PropertyType
            ? { type: body.type as PropertyType }
            : {}),
          ...(body.badgeLabel !== undefined ? { badgeLabel: typeof body.badgeLabel === 'string' ? body.badgeLabel.trim() || null : null } : {}),
          ...(body.priceMin !== undefined ? { priceMin: Math.max(0, Number(body.priceMin) || 0) } : {}),
          ...(body.priceMax !== undefined ? { priceMax: body.priceMax ? Number(body.priceMax) : null } : {}),
          ...(body.sizeMin !== undefined ? { sizeMin: body.sizeMin ? Number(body.sizeMin) : null } : {}),
          ...(body.sizeMax !== undefined ? { sizeMax: body.sizeMax ? Number(body.sizeMax) : null } : {}),
          ...(typeof body.sizeUnit === 'string' ? { sizeUnit: body.sizeUnit.trim() || 'sqft' } : {}),
          ...(body.bedrooms !== undefined ? { bedrooms: Math.max(0, Number(body.bedrooms) || 0) } : {}),
          ...(body.bathrooms !== undefined ? { bathrooms: Math.max(0, Number(body.bathrooms) || 0) } : {}),
          ...(body.garages !== undefined ? { garages: Math.max(0, Number(body.garages) || 0) } : {}),
          ...(body.rooms !== undefined ? { rooms: Math.max(0, Number(body.rooms) || 0) } : {}),
          ...(body.floors !== undefined ? { floors: body.floors ? Number(body.floors) : null } : {}),
          ...(typeof body.address === 'string' && body.address.trim() ? { address: body.address.trim() } : {}),
          ...(typeof body.city === 'string' && body.city.trim() ? { city: body.city.trim() } : {}),
          ...(body.area !== undefined ? { area: typeof body.area === 'string' ? body.area.trim() || null : null } : {}),
          ...(body.state !== undefined ? { state: typeof body.state === 'string' ? body.state.trim() || null : null } : {}),
          ...(Array.isArray(body.amenities)
            ? { amenities: body.amenities.filter((a: unknown): a is string => typeof a === 'string') }
            : {}),
          ...(body.videoUrl !== undefined ? { videoUrl: typeof body.videoUrl === 'string' ? body.videoUrl.trim() || null : null } : {}),
          ...(typeof body.isFeatured === 'boolean' ? { isFeatured: body.isFeatured } : {}),
          ...(typeof body.isPublished === 'boolean' ? { isPublished: body.isPublished } : {}),
          ...(body.agentId !== undefined ? { agentId: typeof body.agentId === 'string' && body.agentId.trim() ? body.agentId.trim() : null } : {}),
          ...(mediaIds && mediaIds.length > 0
            ? {
                media: {
                  create: mediaIds.map((mediaId, index) => ({
                    mediaId,
                    isCover: index === 0,
                    sortOrder: index,
                  })),
                },
              }
            : {}),
        },
        include: propertyInclude,
      })
    })

    invalidateTags(CACHE_TAGS.properties, CACHE_TAGS.gadgets)
    revalidatePath('/', 'layout')
    revalidatePath('/')
    revalidatePath('/properties')
    revalidatePath('/about-us')
    revalidatePath('/our-service')
    revalidatePath('/sidebar-grid')
    revalidatePath('/sidebar-list')
    revalidatePath(`/properties/${updated.slug}`)

    if (!existing.isPublished && updated.isPublished && updated.submittedById) {
      await notifyUser(updated.submittedById, {
        category: NotificationCategory.LISTING,
        eventKey: `listing-published:${updated.id}`,
        title: `Listing Published: ${updated.title}`,
        message: 'Your submitted property has been approved and is now live.',
        href: `/properties/${updated.slug}`,
        entityType: 'Property',
        entityId: updated.id,
      })
    }

    return NextResponse.json({ item: serializeProperty(updated) })
  } catch (error) {
    console.error('Update property error:', error)
    return NextResponse.json({ error: 'Failed to update property' }, { status: 500 })
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    await requireAdminUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await context.params
  await prisma.property.delete({ where: { id } })

  invalidateTags(CACHE_TAGS.properties, CACHE_TAGS.gadgets)
  revalidatePath('/', 'layout')
  revalidatePath('/')
  revalidatePath('/properties')
  revalidatePath('/about-us')
  revalidatePath('/our-service')
  revalidatePath('/sidebar-grid')
  revalidatePath('/sidebar-list')

  return NextResponse.json({ deleted: true })
}
