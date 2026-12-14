import { mayAttachMedia } from '@/lib/media-links'
import { getAdminPropertyList } from '@/lib/admin-property-list'
import { ListingStatus, PropertyType } from '@prisma/client'
import { revalidatePath } from 'next/cache'
import { NextRequest, NextResponse } from 'next/server'
import { isPlainObject, parseFiniteNumber, parseJsonObject, prismaErrorResponse } from '@/lib/api-utils'
import { requireAdminUser } from '@/lib/auth'
import { CACHE_TAGS, invalidateTags } from '@/lib/cache-tags'
import { prisma } from '@/lib/prisma'
import { generateUniqueSlug, propertyInclude, serializeProperty } from '@/lib/properties'

export async function GET(request: NextRequest) {
  try {
    await requireAdminUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const q = searchParams.get('q')?.trim()
  const status = searchParams.get('status')?.trim().toUpperCase()
  const pendingOnly = searchParams.get('pending') === '1'

  const page = searchParams.has('page') ? Math.min(1000000,Math.max(1,parseInt(searchParams.get('page')??'1',10)||1)) : undefined
  return NextResponse.json(await getAdminPropertyList(q,status,pendingOnly,page))
}

export async function POST(request: NextRequest) {
  try {
    await requireAdminUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const parsed = await parseJsonObject(request)
  if (!parsed.ok) return parsed.response
  const body = parsed.data

  try {
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 180) : ''
    const address = typeof body.address === 'string' ? body.address.trim().slice(0, 300) : ''
    const city = typeof body.city === 'string' && body.city.trim() ? body.city.trim().slice(0, 100) : 'Dhaka'

    if (!title || !address) {
      return NextResponse.json({ error: 'Property title and address are required' }, { status: 400 })
    }

    const status =
      typeof body.status === 'string' && body.status in ListingStatus
        ? (body.status as ListingStatus)
        : ListingStatus.SALE

    const type =
      typeof body.type === 'string' && body.type in PropertyType
        ? (body.type as PropertyType)
        : PropertyType.APARTMENT

    const slug = await generateUniqueSlug(title)
    const mediaIds: string[] = Array.isArray(body.mediaIds)
      ? body.mediaIds.filter((id: unknown): id is string => typeof id === 'string' && id.trim().length > 0)
      : []

    // Support external image URLs pasted in Smart Builder
    const mediaUrls: string[] = Array.isArray(body.mediaUrls)
      ? body.mediaUrls.filter((u: unknown): u is string => typeof u === 'string' && u.trim().length > 0)
      : []

    for (const rawUrl of mediaUrls) {
      const cleanUrl = rawUrl.trim()
      const normalizedUrl = cleanUrl.startsWith('/uploads/') ? cleanUrl.split('?')[0] : cleanUrl
      const existing = await prisma.mediaAsset.findUnique({ where: { url: normalizedUrl } })
      if (existing) {
        if (!mediaIds.includes(existing.id)) mediaIds.push(existing.id)
      } else {
        if (!/^https?:\/\//i.test(cleanUrl) && !cleanUrl.startsWith('/assets/')) {
          return NextResponse.json({ error: 'Select an existing upload from File Manager.' }, { status: 400 })
        }
        const createdAsset = await prisma.mediaAsset.create({
          data: {
            title: title.slice(0, 80),
            url: cleanUrl,
            fileName: cleanUrl.split('/').pop()?.split('?')[0] || 'external-image',
            mimeType: 'image/external',
            sizeBytes: 0,
            folder: 'external',
            source: 'url',
          },
        })
        mediaIds.push(createdAsset.id)
      }
    }

    if (mediaIds.length > 0 && !(await mayAttachMedia(mediaIds, null))) {
      return NextResponse.json({ error: 'Choose images from your own library.' }, { status: 403 })
    }

    const commerceMode =
      typeof body.commerceMode === 'string' &&
      ['SALE', 'RENT', 'INSTALLMENT', 'PHYSICAL', 'DIGITAL'].includes(body.commerceMode)
        ? body.commerceMode
        : status === ListingStatus.RENT || status === ListingStatus.RENTED
          ? 'RENT'
          : 'SALE'

    const tags: string[] = Array.isArray(body.tags)
      ? body.tags.filter((t: unknown): t is string => typeof t === 'string' && t.trim().length > 0).map((t: string) => t.trim())
      : []

    const parsedPriceMin = Math.max(0, Math.round(parseFiniteNumber(body.priceMin) ?? 0))
    const parsedPriceMax = body.priceMax ? parseFiniteNumber(body.priceMax) : null
    const parsedSizeMin = body.sizeMin ? parseFiniteNumber(body.sizeMin) : null
    const parsedSizeMax = body.sizeMax ? parseFiniteNumber(body.sizeMax) : null
    const parsedFloors = body.floors ? parseFiniteNumber(body.floors) : null

    const createData = {
      slug,
      sku: typeof body.sku === 'string' && body.sku.trim() ? body.sku.trim().slice(0, 100) : null,
      title,
      nameBn: typeof body.nameBn === 'string' && body.nameBn.trim() ? body.nameBn.trim().slice(0, 180) : null,
      sortOrder: Math.max(0, Math.round(parseFiniteNumber(body.sortOrder) ?? 0)),
      summary: typeof body.summary === 'string' ? body.summary.trim().slice(0, 500) || null : null,
      description: typeof body.description === 'string' ? body.description.trim() || null : null,
      status,
      type,
      commerceMode,
      categoryId: typeof body.categoryId === 'string' && body.categoryId.trim() ? body.categoryId.trim() : null,
      customTypeId: typeof body.customTypeId === 'string' && body.customTypeId.trim() ? body.customTypeId.trim() : null,
      badgeLabel: typeof body.badgeLabel === 'string' ? body.badgeLabel.trim().slice(0, 60) || null : null,
      tags,
      seoMeta: isPlainObject(body.seoMeta) ? body.seoMeta : undefined,
      dynamicSpecs: isPlainObject(body.dynamicSpecs) ? body.dynamicSpecs : undefined,
      priceMin: parsedPriceMin,
      priceMax: parsedPriceMax !== null ? Math.max(0, Math.round(parsedPriceMax)) : null,
      sizeMin: parsedSizeMin !== null ? Math.max(0, Math.round(parsedSizeMin)) : null,
      sizeMax: parsedSizeMax !== null ? Math.max(0, Math.round(parsedSizeMax)) : null,
      sizeUnit: typeof body.sizeUnit === 'string' && body.sizeUnit.trim() ? body.sizeUnit.trim().slice(0, 30) : 'sqft',
      bedrooms: Math.max(0, Math.round(parseFiniteNumber(body.bedrooms) ?? 0)),
      bathrooms: Math.max(0, Math.round(parseFiniteNumber(body.bathrooms) ?? 0)),
      garages: Math.max(0, Math.round(parseFiniteNumber(body.garages) ?? 0)),
      rooms: Math.max(0, Math.round(parseFiniteNumber(body.rooms) ?? 0)),
      floors: parsedFloors !== null ? Math.max(0, Math.round(parsedFloors)) : null,
      address,
      city,
      area: typeof body.area === 'string' ? body.area.trim().slice(0, 120) || null : null,
      state: typeof body.state === 'string' ? body.state.trim().slice(0, 120) || null : null,
      amenities: Array.isArray(body.amenities)
        ? body.amenities.filter((a: unknown): a is string => typeof a === 'string')
        : [],
      videoUrl: typeof body.videoUrl === 'string' ? body.videoUrl.trim().slice(0, 500) || null : null,
      isFeatured: Boolean(body.isFeatured),
      isPublished: body.isPublished !== false,
      agentId: typeof body.agentId === 'string' && body.agentId.trim() ? body.agentId.trim() : null,
      media:
        mediaIds.length > 0
          ? {
              create: mediaIds.map((mediaId, index) => ({
                mediaId,
                isCover: index === 0,
                sortOrder: index,
              })),
            }
          : undefined,
    }

    const created = await prisma.property.create({
      data: createData as never,
      include: propertyInclude,
    })

    invalidateTags(CACHE_TAGS.properties, CACHE_TAGS.gadgets)
    revalidatePath('/', 'layout')
    revalidatePath('/')
    revalidatePath('/properties')
    revalidatePath('/about-us')
    revalidatePath('/our-service')
    revalidatePath('/sidebar-grid')
    revalidatePath('/sidebar-list')

    return NextResponse.json({ item: serializeProperty(created) }, { status: 201 })
  } catch (error) {
    const mapped = prismaErrorResponse(error, 'Failed to create property', 'Record not found', 'SKU or slug already exists.')
    if (mapped) return mapped
    console.error('Create property error:', error)
    return NextResponse.json({ error: 'Failed to create property' }, { status: 500 })
  }
}
