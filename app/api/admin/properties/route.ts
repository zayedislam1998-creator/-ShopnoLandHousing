import { mayAttachMedia } from '@/lib/media-links'
import { getAdminPropertyList } from '@/lib/admin-property-list'
import { ListingStatus, PropertyType } from '@prisma/client'
import { revalidatePath } from 'next/cache'
import { NextRequest, NextResponse } from 'next/server'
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

  try {
    const body = await request.json()
    const title = typeof body.title === 'string' ? body.title.trim() : ''
    const address = typeof body.address === 'string' ? body.address.trim() : ''
    const city = typeof body.city === 'string' ? body.city.trim() : 'Dhaka'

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
      ? body.mediaIds.filter((id: unknown): id is string => typeof id === 'string')
      : []

    // Support external image URLs pasted in Smart Builder
    const mediaUrls: string[] = Array.isArray(body.mediaUrls)
      ? body.mediaUrls.filter((u: unknown): u is string => typeof u === 'string' && u.trim().length > 0)
      : []

    for (const rawUrl of mediaUrls) {
      const cleanUrl = rawUrl.trim()
      const existing = await prisma.mediaAsset.findUnique({ where: { url: cleanUrl } })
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

    if (mediaIds && !(await mayAttachMedia(mediaIds, null))) {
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

    const createData = {
      slug,
      sku: typeof body.sku === 'string' && body.sku.trim() ? body.sku.trim() : null,
      title,
      nameBn: typeof body.nameBn === 'string' && body.nameBn.trim() ? body.nameBn.trim() : null,
      sortOrder: Math.max(0, Number(body.sortOrder ?? 0) || 0),
      summary: typeof body.summary === 'string' ? body.summary.trim() || null : null,
      description: typeof body.description === 'string' ? body.description.trim() || null : null,
      status,
      type,
      commerceMode,
      categoryId: typeof body.categoryId === 'string' && body.categoryId.trim() ? body.categoryId.trim() : null,
      customTypeId: typeof body.customTypeId === 'string' && body.customTypeId.trim() ? body.customTypeId.trim() : null,
      badgeLabel: typeof body.badgeLabel === 'string' ? body.badgeLabel.trim() || null : null,
      tags,
      seoMeta: body.seoMeta && typeof body.seoMeta === 'object' ? body.seoMeta : undefined,
      dynamicSpecs: body.dynamicSpecs && typeof body.dynamicSpecs === 'object' ? body.dynamicSpecs : undefined,
      priceMin: Math.max(0, Number(body.priceMin ?? 0) || 0),
      priceMax: body.priceMax ? Number(body.priceMax) : null,
      sizeMin: body.sizeMin ? Number(body.sizeMin) : null,
      sizeMax: body.sizeMax ? Number(body.sizeMax) : null,
      sizeUnit: typeof body.sizeUnit === 'string' && body.sizeUnit.trim() ? body.sizeUnit.trim() : 'sqft',
      bedrooms: Math.max(0, Number(body.bedrooms ?? 0) || 0),
      bathrooms: Math.max(0, Number(body.bathrooms ?? 0) || 0),
      garages: Math.max(0, Number(body.garages ?? 0) || 0),
      rooms: Math.max(0, Number(body.rooms ?? 0) || 0),
      floors: body.floors ? Number(body.floors) : null,
      address,
      city,
      area: typeof body.area === 'string' ? body.area.trim() || null : null,
      state: typeof body.state === 'string' ? body.state.trim() || null : null,
      amenities: Array.isArray(body.amenities)
        ? body.amenities.filter((a: unknown): a is string => typeof a === 'string')
        : [],
      videoUrl: typeof body.videoUrl === 'string' ? body.videoUrl.trim() || null : null,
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
    console.error('Create property error:', error)
    return NextResponse.json({ error: 'Failed to create property' }, { status: 500 })
  }
}
