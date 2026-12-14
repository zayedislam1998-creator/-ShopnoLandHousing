import { mayAttachMedia } from '@/lib/media-links'
import { ListingStatus, NotificationCategory, PropertyType } from '@prisma/client'
import { revalidatePath } from 'next/cache'
import { NextRequest, NextResponse } from 'next/server'
import { isPlainObject, parseFiniteNumber, parseJsonObject, parsePositiveInt, prismaErrorResponse } from '@/lib/api-utils'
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

  const parsed = await parseJsonObject(request)
  if (!parsed.ok) return parsed.response
  const body = parsed.data

  const { id } = await context.params
  try {
    const existing = await prisma.property.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json({ error: 'Property not found' }, { status: 404 })
    }

    const mediaIds: string[] | undefined = Array.isArray(body.mediaIds)
      ? body.mediaIds.filter((mId: unknown): mId is string => typeof mId === 'string' && mId.trim().length > 0)
      : undefined

    if (mediaIds && !(await mayAttachMedia(mediaIds, null, id))) {
      return NextResponse.json({ error: 'Choose images from your own library.' }, { status: 403 })
    }

    const existingSpecs = isPlainObject(existing.dynamicSpecs) ? existing.dynamicSpecs : {}
    const parsedPriceMin = body.priceMin !== undefined ? parseFiniteNumber(body.priceMin) : undefined
    const parsedPriceMax = body.priceMax !== undefined && body.priceMax !== null && body.priceMax !== '' ? parseFiniteNumber(body.priceMax) : undefined
    const parsedSizeMin = body.sizeMin !== undefined && body.sizeMin !== null && body.sizeMin !== '' ? parseFiniteNumber(body.sizeMin) : undefined
    const parsedSizeMax = body.sizeMax !== undefined && body.sizeMax !== null && body.sizeMax !== '' ? parseFiniteNumber(body.sizeMax) : undefined
    const parsedFloors = body.floors !== undefined && body.floors !== null && body.floors !== '' ? parsePositiveInt(body.floors, 0, 500) : undefined

    if (
      (parsedPriceMin !== undefined && (parsedPriceMin === null || parsedPriceMin < 0)) ||
      parsedPriceMax === null ||
      parsedSizeMin === null ||
      parsedSizeMax === null ||
      parsedFloors === null
    ) {
      return NextResponse.json({ error: 'Invalid numeric property specification.' }, { status: 400 })
    }

    const nextPriceMin = parsedPriceMin !== undefined && parsedPriceMin !== null ? Math.round(parsedPriceMin) : existing.priceMin
    const incomingSpecs = isPlainObject(body.dynamicSpecs) ? body.dynamicSpecs : undefined
    const mergedSpecs =
      incomingSpecs !== undefined
        ? { ...existingSpecs, ...incomingSpecs }
        : body.priceMin !== undefined && nextPriceMin > 0 && existingSpecs.priceType === 'contact_for_price'
          ? { ...existingSpecs, priceType: 'fixed' }
          : undefined

    const updated = await prisma.$transaction(async (tx) => {
      if (mediaIds) {
        await tx.propertyMedia.deleteMany({ where: { propertyId: id } })
      }

      return tx.property.update({
        where: { id },
        data: {
          ...(typeof body.title === 'string' && body.title.trim() ? { title: body.title.trim().slice(0, 180) } : {}),
          ...(body.nameBn !== undefined ? { nameBn: typeof body.nameBn === 'string' ? body.nameBn.trim().slice(0, 180) || null : null } : {}),
          ...(body.sku !== undefined ? { sku: typeof body.sku === 'string' ? body.sku.trim().slice(0, 100) || null : null } : {}),
          ...(body.categoryId !== undefined ? { categoryId: typeof body.categoryId === 'string' && body.categoryId.trim() ? body.categoryId.trim() : null } : {}),
          ...(body.sortOrder !== undefined ? { sortOrder: Math.max(0, Math.round(parseFiniteNumber(body.sortOrder) ?? 0)) } : {}),
          ...(Array.isArray(body.tags) ? { tags: body.tags.filter((t: unknown): t is string => typeof t === 'string' && t.trim().length > 0).map((t: string) => t.trim()) } : {}),
          ...(isPlainObject(body.seoMeta) ? { seoMeta: body.seoMeta as object } : {}),
          ...(mergedSpecs !== undefined ? { dynamicSpecs: mergedSpecs as object } : {}),
          ...(body.summary !== undefined ? { summary: typeof body.summary === 'string' ? body.summary.trim().slice(0, 500) || null : null } : {}),
          ...(body.description !== undefined ? { description: typeof body.description === 'string' ? body.description.trim() || null : null } : {}),
          ...(typeof body.status === 'string' && body.status in ListingStatus
            ? { status: body.status as ListingStatus }
            : {}),
          ...(typeof body.type === 'string' && body.type in PropertyType
            ? { type: body.type as PropertyType }
            : {}),
          ...(body.badgeLabel !== undefined ? { badgeLabel: typeof body.badgeLabel === 'string' ? body.badgeLabel.trim().slice(0, 60) || null : null } : {}),
          ...(parsedPriceMin !== undefined && parsedPriceMin !== null ? { priceMin: Math.round(parsedPriceMin) } : {}),
          ...(body.priceMax !== undefined ? { priceMax: parsedPriceMax !== undefined ? Math.round(parsedPriceMax) : null } : {}),
          ...(body.sizeMin !== undefined ? { sizeMin: parsedSizeMin !== undefined ? Math.round(parsedSizeMin) : null } : {}),
          ...(body.sizeMax !== undefined ? { sizeMax: parsedSizeMax !== undefined ? Math.round(parsedSizeMax) : null } : {}),
          ...(typeof body.sizeUnit === 'string' ? { sizeUnit: body.sizeUnit.trim().slice(0, 30) || 'sqft' } : {}),
          ...(body.bedrooms !== undefined ? { bedrooms: Math.max(0, Math.round(parseFiniteNumber(body.bedrooms) ?? 0)) } : {}),
          ...(body.bathrooms !== undefined ? { bathrooms: Math.max(0, Math.round(parseFiniteNumber(body.bathrooms) ?? 0)) } : {}),
          ...(body.garages !== undefined ? { garages: Math.max(0, Math.round(parseFiniteNumber(body.garages) ?? 0)) } : {}),
          ...(body.rooms !== undefined ? { rooms: Math.max(0, Math.round(parseFiniteNumber(body.rooms) ?? 0)) } : {}),
          ...(body.floors !== undefined ? { floors: parsedFloors !== undefined ? parsedFloors : null } : {}),
          ...(typeof body.address === 'string' && body.address.trim() ? { address: body.address.trim().slice(0, 300) } : {}),
          ...(typeof body.city === 'string' && body.city.trim() ? { city: body.city.trim().slice(0, 100) } : {}),
          ...(body.area !== undefined ? { area: typeof body.area === 'string' ? body.area.trim().slice(0, 120) || null : null } : {}),
          ...(body.state !== undefined ? { state: typeof body.state === 'string' ? body.state.trim().slice(0, 120) || null : null } : {}),
          ...(Array.isArray(body.amenities)
            ? { amenities: body.amenities.filter((a: unknown): a is string => typeof a === 'string') }
            : {}),
          ...(body.videoUrl !== undefined ? { videoUrl: typeof body.videoUrl === 'string' ? body.videoUrl.trim().slice(0, 500) || null : null } : {}),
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
    const mapped = prismaErrorResponse(error, 'Failed to update property', 'Property not found', 'SKU or slug already exists.')
    if (mapped) return mapped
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
  try {
    const deleted = await prisma.property.delete({ where: { id }, select: { slug: true } })

    invalidateTags(CACHE_TAGS.properties, CACHE_TAGS.gadgets)
    revalidatePath('/', 'layout')
    revalidatePath('/')
    revalidatePath('/properties')
    revalidatePath('/about-us')
    revalidatePath('/our-service')
    revalidatePath('/sidebar-grid')
    revalidatePath('/sidebar-list')
    revalidatePath(`/properties/${deleted.slug}`)

    return NextResponse.json({ deleted: true })
  } catch (error) {
    return (
      prismaErrorResponse(error, 'Failed to delete property', 'Property not found') ??
      NextResponse.json({ error: 'Failed to delete property' }, { status: 500 })
    )
  }
}
