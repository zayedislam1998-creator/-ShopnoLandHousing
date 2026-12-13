import { mayAttachMedia } from '@/lib/media-links'
import { ListingStatus, PropertyType } from '@prisma/client'
import { revalidatePath } from 'next/cache'
import { NextRequest, NextResponse } from 'next/server'
import { isStaffRole, requireAuthUser } from '@/lib/auth'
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

  try {
    const body = await request.json()
    const mediaIds: string[] | undefined = Array.isArray(body.mediaIds)
      ? body.mediaIds.filter((mId: unknown): mId is string => typeof mId === 'string' && mId.trim().length > 0)
      : undefined

    if (mediaIds && !(await mayAttachMedia(mediaIds, user.id, id))) {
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
          ...(body.summary !== undefined ? { summary: typeof body.summary === 'string' ? body.summary.trim() || null : null } : {}),
          ...(body.description !== undefined
            ? { description: typeof body.description === 'string' ? body.description.trim() || null : null }
            : {}),
          ...(typeof body.status === 'string' && body.status in ListingStatus
            ? { status: body.status as ListingStatus }
            : {}),
          ...(typeof body.type === 'string' && body.type in PropertyType
            ? { type: body.type as PropertyType }
            : {}),
          ...(body.priceMin !== undefined ? { priceMin: Math.max(0, Number(body.priceMin) || 0) } : {}),
          ...(body.sizeMin !== undefined ? { sizeMin: body.sizeMin ? Math.max(0, Number(body.sizeMin)) : null } : {}),
          ...(typeof body.sizeUnit === 'string' && body.sizeUnit.trim() ? { sizeUnit: body.sizeUnit.trim() } : {}),
          ...(body.bedrooms !== undefined ? { bedrooms: Math.max(0, Number(body.bedrooms) || 0) } : {}),
          ...(body.bathrooms !== undefined ? { bathrooms: Math.max(0, Number(body.bathrooms) || 0) } : {}),
          ...(typeof body.address === 'string' && body.address.trim() ? { address: body.address.trim() } : {}),
          ...(typeof body.city === 'string' && body.city.trim() ? { city: body.city.trim() } : {}),
          ...(body.area !== undefined ? { area: typeof body.area === 'string' ? body.area.trim() || null : null } : {}),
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

    invalidateTags(CACHE_TAGS.properties)
    revalidatePath('/')
    revalidatePath('/properties')
    revalidatePath(`/properties/${existing.slug}`)

    return NextResponse.json({ item: serializeProperty(updated) })
  } catch (error) {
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

  await prisma.property.delete({ where: { id } })
  invalidateTags(CACHE_TAGS.properties)
  revalidatePath('/')
  revalidatePath('/properties')

  return NextResponse.json({ ok: true })
}
