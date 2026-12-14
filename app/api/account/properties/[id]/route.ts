import { mayAttachMedia } from '@/lib/media-links'
import { ListingStatus, PropertyType } from '@prisma/client'
import { revalidatePath } from 'next/cache'
import { NextRequest, NextResponse } from 'next/server'
import { isStaffRole, requireAuthUser } from '@/lib/auth'
import { parseFiniteNumber, parseJsonObject, parsePositiveInt, prismaErrorResponse } from '@/lib/api-utils'
import { CACHE_TAGS, invalidateTags } from '@/lib/cache-tags'
import { prisma } from '@/lib/prisma'
import { propertyInclude, serializeProperty } from '@/lib/properties'

type RouteContext = {
  params: Promise<{ id: string }>
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  let user
  try {
    user = await requireAuthUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await context.params
  const existing = await prisma.property.findUnique({ where: { id } })
  if (!existing) {
    return NextResponse.json({ error: 'Listing not found.' }, { status: 404 })
  }
  if (existing.submittedById !== user.id && !isStaffRole(user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const parsed = await parseJsonObject(request)
  if (!parsed.ok) return parsed.response
  const body = parsed.data
  const staff = isStaffRole(user.role)

  try {
    const mediaIds: string[] | undefined = Array.isArray(body.mediaIds)
      ? body.mediaIds.filter((mId: unknown): mId is string => typeof mId === 'string' && mId.trim().length > 0)
      : undefined

    if (mediaIds && !(await mayAttachMedia(mediaIds, staff ? null : user.id, id))) {
      return NextResponse.json({ error: 'Choose images from your own library.' }, { status: 403 })
    }

    if (body.status !== undefined) {
      const s = typeof body.status === 'string' ? body.status : ''
      if (!(s in ListingStatus) || (!staff && s !== ListingStatus.SALE && s !== ListingStatus.RENT)) {
        return NextResponse.json({ error: 'Select For Sale or For Rent status.' }, { status: 400 })
      }
    }

    const nextPriceMin = body.priceMin !== undefined ? parseFiniteNumber(body.priceMin) : undefined
    if (nextPriceMin !== undefined && (nextPriceMin === null || (!staff && nextPriceMin <= 0) || nextPriceMin < 0)) {
      return NextResponse.json({ error: 'Enter a valid price.' }, { status: 400 })
    }

    const nextBedrooms = body.bedrooms !== undefined ? parsePositiveInt(body.bedrooms, 0, 100) : undefined
    const nextBathrooms = body.bathrooms !== undefined ? parsePositiveInt(body.bathrooms, 0, 100) : undefined
    const nextSizeMin = body.sizeMin !== undefined && body.sizeMin !== null && body.sizeMin !== '' ? parseFiniteNumber(body.sizeMin) : undefined
    if (nextSizeMin !== undefined && (nextSizeMin === null || nextSizeMin < 0)) {
      return NextResponse.json({ error: 'Enter a valid size.' }, { status: 400 })
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (mediaIds) {
        await tx.propertyMedia.deleteMany({ where: { propertyId: id } })
      }
      return tx.property.update({
        where: { id },
        data: {
          ...(typeof body.title === 'string' && body.title.trim() ? { title: body.title.trim().slice(0, 180) } : {}),
          ...(body.summary !== undefined ? { summary: typeof body.summary === 'string' ? body.summary.trim().slice(0, 500) || null : null } : {}),
          ...(body.description !== undefined
            ? { description: typeof body.description === 'string' ? body.description.trim().slice(0, 20000) || null : null }
            : {}),
          ...(typeof body.status === 'string' && body.status in ListingStatus
            ? { status: body.status as ListingStatus }
            : {}),
          ...(typeof body.type === 'string' && body.type in PropertyType
            ? { type: body.type as PropertyType }
            : {}),
          ...(nextPriceMin !== undefined && nextPriceMin !== null ? { priceMin: Math.round(nextPriceMin) } : {}),
          ...(body.sizeMin !== undefined ? { sizeMin: nextSizeMin !== undefined && nextSizeMin !== null ? Math.round(nextSizeMin) : null } : {}),
          ...(typeof body.sizeUnit === 'string' && body.sizeUnit.trim() ? { sizeUnit: body.sizeUnit.trim().slice(0, 30) } : {}),
          ...(nextBedrooms !== undefined && nextBedrooms !== null ? { bedrooms: nextBedrooms } : {}),
          ...(nextBathrooms !== undefined && nextBathrooms !== null ? { bathrooms: nextBathrooms } : {}),
          ...(typeof body.address === 'string' && body.address.trim() ? { address: body.address.trim().slice(0, 300) } : {}),
          ...(typeof body.city === 'string' && body.city.trim() ? { city: body.city.trim().slice(0, 100) } : {}),
          ...(body.area !== undefined ? { area: typeof body.area === 'string' ? body.area.trim().slice(0, 120) || null : null } : {}),
          // Non-staff edits to a listing require fresh staff approval before returning live.
          ...(!staff ? { isPublished: false, isFeatured: false } : {}),
          ...(mediaIds
            ? {
                media: {
                  create: mediaIds.map((mediaId, idx) => ({
                    mediaId,
                    isCover: idx === 0,
                    sortOrder: idx,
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
    revalidatePath(`/properties/${existing.slug}`)

    return NextResponse.json({ item: serializeProperty(updated) })
  } catch (error) {
    const mapped = prismaErrorResponse(error, 'Could not update listing.', 'Listing not found.')
    if (mapped) return mapped
    console.error('Update member listing error:', error)
    return NextResponse.json({ error: 'Could not update listing.' }, { status: 500 })
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  let user
  try {
    user = await requireAuthUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await context.params
  const existing = await prisma.property.findUnique({ where: { id } })
  if (!existing) {
    return NextResponse.json({ error: 'Listing not found.' }, { status: 404 })
  }
  if (existing.submittedById !== user.id && !isStaffRole(user.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  try {
    await prisma.property.delete({ where: { id } })
  } catch (error) {
    const mapped = prismaErrorResponse(error, 'Could not delete listing.', 'Listing not found.')
    if (mapped) return mapped
    throw error
  }
  invalidateTags(CACHE_TAGS.properties, CACHE_TAGS.gadgets)
  revalidatePath('/', 'layout')
  revalidatePath('/')
  revalidatePath('/properties')
  revalidatePath('/about-us')
  revalidatePath('/our-service')
  revalidatePath(`/properties/${existing.slug}`)

  return NextResponse.json({ ok: true })
}
