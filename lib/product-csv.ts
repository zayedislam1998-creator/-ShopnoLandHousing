import { CommerceMode, ListingStatus, PropertyType, type Prisma } from '@prisma/client'
import Papa from 'papaparse'
import { formatPropertyDescription } from './property-description'
import { prisma } from './prisma'

export type RawProductCsvRow = Record<string, string | undefined>

export type ParsedCategoryPlan = {
  slug: string
  name: string
  nameBn: string | null
  sortOrder: number
  isPublished: boolean
  explicitPublish: boolean
  parentSlug: string | null
}

export type ParsedProductPlan = {
  sku: string
  slug: string
  title: string
  nameBn: string | null
  summary: string | null
  description: string | null
  status: ListingStatus
  type: PropertyType
  commerceMode: CommerceMode
  badgeLabel: string | null
  priceMin: number
  priceMax: number | null
  sizeUnit: string
  address: string
  city: string
  amenities: string[]
  tags: string[]
  isFeatured: boolean
  isPublished: boolean
  explicitPublish: boolean
  sortOrder: number
  categorySlug: string | null
  seoMeta: Prisma.InputJsonValue
  dynamicSpecs: Prisma.InputJsonValue
  featuredImageUrl: string | null
  galleryImageUrls: string[]
}

function clean(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function parseIntOrNull(value: unknown): number | null {
  const raw = clean(value)
  if (!raw) return null
  const num = Number(raw)
  return Number.isFinite(num) ? Math.round(num) : null
}

function parseJsonArray(value: unknown): string[] {
  const raw = clean(value)
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed)
      ? parsed.map((v) => String(v ?? '').trim()).filter(Boolean)
      : []
  } catch {
    return raw.split(',').map((s) => s.trim()).filter(Boolean)
  }
}

function parseJsonObject(value: unknown): Record<string, unknown> {
  const raw = clean(value)
  if (!raw) return {}
  try {
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {}
  } catch {
    return {}
  }
}

function parseCsvList(value: unknown): string[] {
  const raw = clean(value)
  if (!raw) return []
  return Array.from(new Set(raw.split(',').map((s) => s.trim()).filter(Boolean)))
}

function mapListingStatus(row: RawProductCsvRow): ListingStatus {
  const unit = clean(row.price_unit).toLowerCase()
  return unit === 'month' ? ListingStatus.RENT : ListingStatus.SALE
}

function mapPropertyType(row: RawProductCsvRow): PropertyType {
  const productType = clean(row.product_type).toLowerCase()
  const categorySlug = clean(row.category_slug).toLowerCase()
  const subSlug = clean(row.subcategory_slug).toLowerCase()
  if (productType === 'property' || subSlug.includes('land') || categorySlug === 'real-estate-housing') {
    return productType === 'project' ? PropertyType.HOUSE : PropertyType.LAND
  }
  if (productType === 'project') return PropertyType.HOUSE
  if (productType === 'physical') return PropertyType.COMMERCIAL
  if (subSlug.includes('hostel')) return PropertyType.APARTMENT
  return PropertyType.COMMERCIAL
}

function mapBadgeLabel(row: RawProductCsvRow): string | null {
  const projectStatus = clean(row.project_status).toLowerCase()
  if (projectStatus === 'proposed') return 'Proposed'
  const productType = clean(row.product_type).toLowerCase()
  if (productType === 'physical') return 'Construction Material'
  if (productType === 'property') return 'Land & Plot'
  if (productType === 'service') return 'Service'
  return null
}

export function parseProductCsv(csvText: string): {
  categories: ParsedCategoryPlan[]
  products: ParsedProductPlan[]
  errors: string[]
} {
  const normalized = csvText.replace(/^\uFEFF/, '')
  const parsed = Papa.parse<RawProductCsvRow>(normalized, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.replace(/^\uFEFF/, '').trim(),
  })

  const errors: string[] = parsed.errors.map(
    (e) => `Row ${(e.row ?? 0) + 1}: ${e.message}`,
  )

  const categoryMap = new Map<string, ParsedCategoryPlan>()
  const products: ParsedProductPlan[] = []
  const seenSkus = new Set<string>()
  const seenSlugs = new Set<string>()

  for (const [idx, row] of parsed.data.entries()) {
    const sku = clean(row.sku)
    const slug = clean(row.slug)
    const title = clean(row.product_name_en) || clean(row.product_name_bn)
    if (!sku || !slug || !title) {
      errors.push(`Row ${idx + 2}: missing required sku, slug, or product name.`)
      continue
    }
    if (seenSkus.has(sku)) {
      errors.push(`Row ${idx + 2}: duplicate sku "${sku}" in CSV.`)
      continue
    }
    if (seenSlugs.has(slug)) {
      errors.push(`Row ${idx + 2}: duplicate slug "${slug}" in CSV.`)
      continue
    }
    seenSkus.add(sku)
    seenSlugs.add(slug)

    const parentSlug = clean(row.category_slug)
    const parentPubRaw = clean(row.category_publish_status).toLowerCase()
    if (parentSlug && !categoryMap.has(parentSlug)) {
      categoryMap.set(parentSlug, {
        slug: parentSlug,
        name: clean(row.category_name_en) || clean(row.category_name_bn) || parentSlug,
        nameBn: clean(row.category_name_bn) || null,
        sortOrder: parseIntOrNull(row.category_sort_order) ?? 0,
        isPublished: parentPubRaw === 'published',
        explicitPublish: parentPubRaw !== '',
        parentSlug: null,
      })
    }

    const subSlug = clean(row.subcategory_slug)
    const subPubRaw = clean(row.subcategory_publish_status).toLowerCase()
    if (subSlug && subSlug !== parentSlug && !categoryMap.has(subSlug)) {
      categoryMap.set(subSlug, {
        slug: subSlug,
        name: clean(row.subcategory_name_en) || clean(row.subcategory_name_bn) || subSlug,
        nameBn: clean(row.subcategory_name_bn) || null,
        sortOrder: parseIntOrNull(row.subcategory_sort_order) ?? 0,
        isPublished: subPubRaw === 'published',
        explicitPublish: subPubRaw !== '',
        parentSlug: parentSlug || null,
      })
    }

    const regularPrice = parseIntOrNull(row.regular_price)
    const discountPrice = parseIntOrNull(row.discount_price)
    const startingPrice = parseIntOrNull(row.starting_price)
    const priceMin = startingPrice ?? discountPrice ?? regularPrice ?? 0
    const priceMax = regularPrice && discountPrice && regularPrice > discountPrice ? regularPrice : null

    const rawHtml = clean(row.full_description)
    const formatted = rawHtml ? formatPropertyDescription(rawHtml) : null
    const safeHtml = formatted ? (formatted.html ?? formatted.text) : null

    const specifications = parseJsonObject(row.specifications_json)
    const features = parseJsonArray(row.features_json)
    const tags = parseCsvList(row.tags)
    const galleryImageUrls = parseCsvList(row.gallery_image_urls)
    const featuredImageUrl = clean(row.featured_image_url) || null

    const dynamicSpecs: Record<string, unknown> = {
      productType: clean(row.product_type) || 'service',
      brandBn: clean(row.brand_bn) || null,
      brandEn: clean(row.brand_en) || null,
      parentSku: clean(row.parent_sku) || null,
      specifications,
      shareholderBenefits: clean(row.shareholder_benefits) || null,
      currency: clean(row.currency) || 'BDT',
      priceType: clean(row.price_type) || 'contact_for_price',
      regularPrice,
      discountPrice,
      startingPrice,
      priceUnit: clean(row.price_unit) || null,
      priceNote: clean(row.price_note) || null,
      stockQuantity: parseIntOrNull(row.stock_quantity),
      availabilityStatus: clean(row.availability_status) || 'contact_for_availability',
      projectStatus: clean(row.project_status) || null,
      imageAltText: clean(row.image_alt_text) || null,
      ctaText: clean(row.cta_text) || null,
      contactPhone: clean(row.contact_phone) || null,
      alternatePhone: clean(row.alternate_phone) || null,
      contactEmail: clean(row.contact_email) || null,
      websiteUrl: clean(row.website_url) || null,
      countryCode: clean(row.country_code) || 'BD',
      categoryPathBn: clean(row.category_path_bn) || null,
      categoryPathEn: clean(row.category_path_en) || null,
    }

    const seoMeta: Record<string, unknown> = {
      title: clean(row.seo_title) || title,
      description: clean(row.seo_meta_description) || clean(row.short_description) || null,
      focusKeyword: clean(row.seo_focus_keyword) || null,
      keywords: parseCsvList(row.seo_keywords),
    }

    const pubRaw = clean(row.publish_status).toLowerCase()
    products.push({
      sku,
      slug,
      title,
      nameBn: clean(row.product_name_bn) || null,
      summary: clean(row.short_description) || null,
      description: safeHtml,
      status: mapListingStatus(row),
      type: mapPropertyType(row),
      commerceMode: mapListingStatus(row) === ListingStatus.RENT ? CommerceMode.RENT : CommerceMode.SALE,
      badgeLabel: mapBadgeLabel(row),
      priceMin,
      priceMax,
      sizeUnit: clean(row.price_unit) || 'unit',
      address: clean(row.office_address) || 'Tangail',
      city: clean(row.office_city) || 'Tangail',
      amenities: features,
      tags,
      isFeatured: ['1', 'true', 'yes'].includes(clean(row.is_featured).toLowerCase()),
      isPublished: pubRaw === 'published',
      explicitPublish: pubRaw !== '',
      sortOrder: parseIntOrNull(row.sort_order) ?? idx + 1,
      categorySlug: subSlug || parentSlug || null,
      seoMeta: seoMeta as Prisma.InputJsonValue,
      dynamicSpecs: dynamicSpecs as Prisma.InputJsonValue,
      featuredImageUrl,
      galleryImageUrls,
    })
  }

  return {
    categories: Array.from(categoryMap.values()),
    products,
    errors,
  }
}

export async function upsertCategoriesFromPlan(
  categories: ParsedCategoryPlan[],
  options?: { forcePublish?: boolean },
) {
  const parents = categories.filter((c) => !c.parentSlug)
  const children = categories.filter((c) => c.parentSlug)
  const slugToId = new Map<string, string>()

  for (const cat of parents) {
    const saved = await prisma.propertyCategory.upsert({
      where: { slug: cat.slug },
      update: {
        name: cat.name,
        nameBn: cat.nameBn,
        sortOrder: cat.sortOrder,
        isActive: true,
        ...(options?.forcePublish ? { isPublished: true } : cat.explicitPublish ? { isPublished: cat.isPublished } : {}),
      },
      create: {
        slug: cat.slug,
        name: cat.name,
        nameBn: cat.nameBn,
        sortOrder: cat.sortOrder,
        isActive: true,
        isPublished: options?.forcePublish ? true : cat.isPublished,
      },
    })
    slugToId.set(saved.slug, saved.id)
  }

  for (const sub of children) {
    let parentId = sub.parentSlug ? slugToId.get(sub.parentSlug) ?? null : null
    if (!parentId && sub.parentSlug) {
      const parentRow = await prisma.propertyCategory.findUnique({ where: { slug: sub.parentSlug }, select: { id: true } })
      parentId = parentRow?.id ?? null
    }
    const saved = await prisma.propertyCategory.upsert({
      where: { slug: sub.slug },
      update: {
        name: sub.name,
        nameBn: sub.nameBn,
        sortOrder: sub.sortOrder,
        parentId,
        isActive: true,
        ...(options?.forcePublish ? { isPublished: true } : sub.explicitPublish ? { isPublished: sub.isPublished } : {}),
      },
      create: {
        slug: sub.slug,
        name: sub.name,
        nameBn: sub.nameBn,
        sortOrder: sub.sortOrder,
        parentId,
        isActive: true,
        isPublished: options?.forcePublish ? true : sub.isPublished,
      },
    })
    slugToId.set(saved.slug, saved.id)
  }

  return slugToId
}
