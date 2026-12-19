import { PRODUCT_FALLBACK_IMAGE } from './brand-media'
import { CommerceMode, ListingStatus, Prisma, PropertyType } from '@prisma/client'
import { CACHE_TAGS, cachedQuery } from './cache-query'
import { prisma } from './prisma'

export type PropertyDTO = {
  id: string
  sku?: string | null
  slug: string
  title: string
  nameBn?: string | null
  keyword: string
  sortOrder?: number
  categoryId?: string | null
  category?: {
    id: string
    slug: string
    name: string
    nameBn: string | null
    parent?: { id: string; slug: string; name: string; nameBn: string | null } | null
  } | null
  tags?: string[]
  seoMeta?: Record<string, unknown> | null
  dynamicSpecs?: Record<string, unknown> | null
  summary: string | null
  description: string | null
  status: ListingStatus
  statusLabel: string
  type: PropertyType
  typeLabel: string
  commerceMode?: CommerceMode
  badgeLabel: string | null
  label: string
  priceMin: number
  priceMax: number | null
  minPrice: number
  maxPrice: number
  sizeMin: number | null
  sizeMax: number | null
  minSize: number
  maxSize: number
  sizeUnit: string
  bedrooms: number
  bathrooms: number
  garages: number
  rooms: number
  floors: number | null
  address: string
  city: string
  area: string | null
  state: string | null
  latitude: number | null
  longitude: number | null
  amenities: string[]
  videoUrl: string | null
  isFeatured: boolean
  isPublished: boolean
  viewsCount: number
  submittedById?: string | null
  submittedBy?: { id: string; name: string; role: string } | null
  coverImage: string
  images: Record<string, string>
  mediaList: Array<{ id: string; url: string; isCover: boolean; sortOrder: number }>
  agent?: { id: string; name: string; phone: string | null; photoUrl: string | null } | null
  createdAt: string
}

export const propertyInclude = {
  category: {
    select: {
      id: true,
      slug: true,
      name: true,
      nameBn: true,
      parent: { select: { id: true, slug: true, name: true, nameBn: true } },
    },
  },
  media: {
    orderBy: [{ isCover: 'desc' as const }, { sortOrder: 'asc' as const }],
    include: {
      media: {
        select: { id: true, url: true, revision: true, title: true, altText: true },
      },
    },
  },
  agent: {
    select: { id: true, name: true, phone: true, photoUrl: true },
  },
  submittedBy: {
    select: { id: true, firstName: true, lastName: true, role: true },
  },
} satisfies Prisma.PropertyInclude

type PropertyRow = Prisma.PropertyGetPayload<{ include: typeof propertyInclude }>

export function statusToLabel(status: ListingStatus): string {
  switch (status) {
    case ListingStatus.RENT:
      return 'For Rent'
    case ListingStatus.SOLD:
      return 'Sold'
    case ListingStatus.RENTED:
      return 'Rented'
    default:
      return 'For Sale'
  }
}

export function typeToLabel(type: PropertyType): string {
  return type.charAt(0) + type.slice(1).toLowerCase()
}

export function serializeProperty(row: PropertyRow): PropertyDTO {
  const mediaList = row.media.map((m) => ({
    id: m.media.id,
    url: m.media.revision ? m.media.url + '?v=' + m.media.revision : m.media.url,
    isCover: m.isCover,
    sortOrder: m.sortOrder,
  }))

  const images: Record<string, string> = {}
  mediaList.forEach((m, idx) => {
    images[`img${idx + 1}`] = m.url
  })

  const coverImage =
    mediaList.find((m) => m.isCover)?.url ??
    mediaList[0]?.url ??
    PRODUCT_FALLBACK_IMAGE

  return {
    id: row.id,
    sku: row.sku ?? null,
    slug: row.slug,
    title: row.title,
    nameBn: row.nameBn ?? null,
    keyword: row.title,
    sortOrder: row.sortOrder ?? 0,
    categoryId: row.categoryId ?? null,
    category: row.category ?? null,
    tags: row.tags ?? [],
    seoMeta: (row.seoMeta as Record<string, unknown> | null) ?? null,
    dynamicSpecs: (row.dynamicSpecs as Record<string, unknown> | null) ?? null,
    summary: row.summary,
    description: row.description,
    status: row.status,
    statusLabel: statusToLabel(row.status),
    type: row.type,
    typeLabel: typeToLabel(row.type),
    commerceMode: row.commerceMode,
    badgeLabel: row.badgeLabel,
    label: row.badgeLabel ?? 'Verified',
    priceMin: row.priceMin,
    priceMax: row.priceMax,
    minPrice: row.priceMin,
    maxPrice: row.priceMax ?? row.priceMin,
    sizeMin: row.sizeMin,
    sizeMax: row.sizeMax,
    minSize: row.sizeMin ?? 0,
    maxSize: row.sizeMax ?? row.sizeMin ?? 0,
    sizeUnit: row.sizeUnit,
    bedrooms: row.bedrooms,
    bathrooms: row.bathrooms,
    garages: row.garages,
    rooms: row.rooms,
    floors: row.floors,
    address: row.address,
    city: row.city,
    area: row.area,
    state: row.state,
    latitude: row.latitude,
    longitude: row.longitude,
    amenities: row.amenities,
    videoUrl: row.videoUrl,
    isFeatured: row.isFeatured,
    isPublished: row.isPublished,
    viewsCount: row.viewsCount,
    submittedById: row.submittedById,
    submittedBy: row.submittedBy
      ? {
          id: row.submittedBy.id,
          name: `${row.submittedBy.firstName} ${row.submittedBy.lastName}`.trim(),
          role: row.submittedBy.role,
        }
      : null,
    coverImage,
    images,
    mediaList,
    agent: row.agent,
    createdAt: row.createdAt.toISOString(),
  }
}

export async function generateUniqueSlug(title: string): Promise<string> {
  const base =
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'property'
  const candidate = `${base}-${Date.now().toString(36)}`
  const existing = await prisma.property.findUnique({ where: { slug: candidate } })
  return existing ? `${candidate}-${Math.random().toString(36).slice(2, 5)}` : candidate
}

export const PUBLIC_CATALOG_PAGE_SIZE = 6

export type PublicPropertyFilters = {
  status?: string
  type?: string
  category?: string
  city?: string
  q?: string
  featured?: boolean
  limit?: number
  offset?: number
}

export function buildPublicPropertyWhere(params?: PublicPropertyFilters): Prisma.PropertyWhereInput {
  const where: Prisma.PropertyWhereInput = {
    isPublished: true,
  }

  if (params?.status) {
    const s = params.status.toUpperCase()
    if (s === 'FOR SALE' || s === 'SALE') where.status = ListingStatus.SALE
    else if (s === 'FOR RENT' || s === 'RENT') where.status = ListingStatus.RENT
    else if (s === 'SOLD') where.status = ListingStatus.SOLD
    else if (s === 'RENTED') where.status = ListingStatus.RENTED
  }

  if (params?.type && params.type !== 'all') {
    const t = params.type.toUpperCase()
    if (t in PropertyType) where.type = t as PropertyType
  }

  if (params?.city && params.city !== 'all') {
    where.city = { equals: params.city, mode: 'insensitive' }
  }

  if (params?.category && params.category !== 'all') {
    where.category = {
      OR: [{ slug: params.category }, { parent: { slug: params.category } }],
    }
  }

  if (params?.featured) {
    where.isFeatured = true
  }

  if (params?.q?.trim()) {
    const q = params.q.trim()
    where.OR = [
      { title: { contains: q, mode: 'insensitive' } },
      { nameBn: { contains: q, mode: 'insensitive' } },
      { category: { isActive: true, isPublished: true, OR: [
        { name: { contains: q, mode: 'insensitive' } },
        { nameBn: { contains: q, mode: 'insensitive' } },
      ] } },
      { address: { contains: q, mode: 'insensitive' } },
      { city: { contains: q, mode: 'insensitive' } },
      { area: { contains: q, mode: 'insensitive' } },
      ...Object.values(PropertyType).filter(type => type.toLowerCase().includes(q.toLowerCase())).map(type => ({ type })),
    ]
  }

  return where
}

export async function getPublicProperties(params?: PublicPropertyFilters): Promise<PropertyDTO[]> {
  const rows = await prisma.property.findMany({
    where: buildPublicPropertyWhere(params),
    include: propertyInclude,
    orderBy: [{ isFeatured: 'desc' }, { sortOrder: 'asc' }, { createdAt: 'desc' }, { id: 'desc' }],
    take: params?.limit ?? 24,
    skip: params?.offset ?? 0,
  })

  return rows.map(serializeProperty)
}

export async function countPublicProperties(params?: PublicPropertyFilters): Promise<number> {
  return prisma.property.count({ where: buildPublicPropertyWhere(params) })
}

const getCachedPublicPropertiesBase = cachedQuery(
  async (params?: PublicPropertyFilters): Promise<PropertyDTO[]> => getPublicProperties(params),
  ['public-properties'],
  [CACHE_TAGS.properties],
)

const countCachedPublicPropertiesBase = cachedQuery(
  async (params?: PublicPropertyFilters): Promise<number> => countPublicProperties(params),
  ['public-properties-count'],
  [CACHE_TAGS.properties],
)

export async function getCachedPublicProperties(params?: PublicPropertyFilters): Promise<PropertyDTO[]> {
  // Bypass Data Cache for arbitrary keyword searches to avoid unbounded cache key growth.
  if (params?.q?.trim()) return getPublicProperties(params)
  return getCachedPublicPropertiesBase(params)
}

export async function countCachedPublicProperties(params?: PublicPropertyFilters): Promise<number> {
  if (params?.q?.trim()) return countPublicProperties(params)
  return countCachedPublicPropertiesBase(params)
}

export const getCachedPublishedPropertyBySlug = cachedQuery(
  async (slug: string): Promise<PropertyDTO | null> => {
    const row = await prisma.property.findFirst({
      where: {
        isPublished: true,
        OR: [{ slug }, { id: slug }],
      },
      include: propertyInclude,
    })
    return row ? serializeProperty(row) : null
  },
  ['published-property-by-slug'],
  [CACHE_TAGS.properties],
)
