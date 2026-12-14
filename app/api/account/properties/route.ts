import { mayAttachMedia } from '@/lib/media-links'
import { ListingStatus, NotificationCategory, PropertyType } from '@prisma/client'
import { revalidatePath } from 'next/cache'
import { NextRequest, NextResponse } from 'next/server'
import { requireAuthUser } from '@/lib/auth'
import { CACHE_TAGS, invalidateTags } from '@/lib/cache-tags'
import { notifyAdmins, notifyUser } from '@/lib/notifications'
import { prisma } from '@/lib/prisma'
import { generateUniqueSlug, propertyInclude, serializeProperty } from '@/lib/properties'

const ALLOWED_MEMBER_STATUSES = new Set<ListingStatus>([ListingStatus.SALE, ListingStatus.RENT])

export async function GET() {
  let user
  try {
    user = await requireAuthUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const rows = await prisma.property.findMany({
    where: { submittedById: user.id },
    include: propertyInclude,
    orderBy: { createdAt: 'desc' },
    take: 100,
  })

  return NextResponse.json({ items: rows.map(serializeProperty) })
}

export async function POST(request: NextRequest) {
  let user
  try {
    user = await requireAuthUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const title = typeof body.title === 'string' ? body.title.trim() : ''
    const address = typeof body.address === 'string' ? body.address.trim() : ''
    const city = typeof body.city === 'string' && body.city.trim() ? body.city.trim() : 'Dhaka'

    if (!title || !address) {
      return NextResponse.json({ error: 'Property title and address are required.' }, { status: 400 })
    }

    const rawStatus =
      typeof body.status === 'string' && body.status in ListingStatus
        ? (body.status as ListingStatus)
        : ListingStatus.SALE
    const status = ALLOWED_MEMBER_STATUSES.has(rawStatus) ? rawStatus : ListingStatus.SALE

    const type =
      typeof body.type === 'string' && body.type in PropertyType
        ? (body.type as PropertyType)
        : PropertyType.APARTMENT

    const priceMin = Math.max(0, Number(body.priceMin ?? 0) || 0)
    if (priceMin <= 0) {
      return NextResponse.json({ error: 'Asking price must be greater than zero.' }, { status: 400 })
    }

    const mediaIds: string[] = Array.isArray(body.mediaIds)
      ? body.mediaIds.filter((id: unknown): id is string => typeof id === 'string' && id.trim().length > 0)
      : []

    if (mediaIds && !(await mayAttachMedia(mediaIds, user.id))) {
      return NextResponse.json({ error: 'Choose images from your own library.' }, { status: 403 })
    }

    const slug = await generateUniqueSlug(title)
    const created = await prisma.property.create({
      data: {
        slug,
        title,
        summary: typeof body.summary === 'string' ? body.summary.trim() || null : null,
        description: typeof body.description === 'string' ? body.description.trim() || null : null,
        status,
        type,
        badgeLabel: 'Member Listing',
        priceMin,
        priceMax: body.priceMax ? Math.max(priceMin, Number(body.priceMax)) : null,
        sizeMin: body.sizeMin ? Math.max(0, Number(body.sizeMin)) : null,
        sizeMax: body.sizeMax ? Math.max(0, Number(body.sizeMax)) : null,
        sizeUnit: typeof body.sizeUnit === 'string' && body.sizeUnit.trim() ? body.sizeUnit.trim() : 'sqft',
        bedrooms: Math.max(0, Number(body.bedrooms ?? 0) || 0),
        bathrooms: Math.max(0, Number(body.bathrooms ?? 0) || 0),
        garages: Math.max(0, Number(body.garages ?? 0) || 0),
        rooms: Math.max(0, Number(body.rooms ?? 0) || 0),
        address,
        city,
        area: typeof body.area === 'string' ? body.area.trim() || null : null,
        amenities: Array.isArray(body.amenities)
          ? body.amenities.filter((a: unknown): a is string => typeof a === 'string' && a.trim().length > 0)
          : [],
        // All member/vendor listings enter moderation queue until approved by Admin
        isFeatured: false,
        isPublished: false,
        submittedById: user.id,
        media: {
          create: mediaIds.map((mediaId, idx) => ({
            mediaId,
            isCover: idx === 0,
            sortOrder: idx,
          })),
        },
      },
      include: propertyInclude,
    })

    invalidateTags(CACHE_TAGS.properties)
    revalidatePath('/admin/property/list')

    await Promise.all([
      notifyUser(user.id, {
        actorId: user.id,
        category: NotificationCategory.LISTING,
        eventKey: `member-listing:${created.id}`,
        title: `Listing Submitted: ${created.title}`,
        message: 'Your property submission is waiting for administrator review.',
        href: '/account?tab=listings',
        entityType: 'Property',
        entityId: created.id,
      }),
      notifyAdmins({
        actorId: user.id,
        category: NotificationCategory.LISTING,
        eventKey: `listing-pending:${created.id}`,
        title: 'Member Listing Pending Review',
        message: created.title,
        href: `/admin/property/details?id=${encodeURIComponent(created.id)}`,
        entityType: 'Property',
        entityId: created.id,
      }),
    ])

    return NextResponse.json({ item: serializeProperty(created) }, { status: 201 })
  } catch (error) {
    console.error('Member property submit error:', error)
    return NextResponse.json({ error: 'Could not submit property.' }, { status: 500 })
  }
}
