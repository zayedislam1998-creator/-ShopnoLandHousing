import type { PublicCategoryDTO } from '@/components/gadgets/types'

export type DisplayableProduct = {
  priceMin?: number
  minPrice?: number
  priceMax?: number | null
  maxPrice?: number | null
  minSize?: number | null
  sizeMin?: number | null
  sizeUnit?: string
  bedrooms?: number
  bathrooms?: number
  city?: string
  status?: string
  statusLabel?: string
  type?: string
  typeLabel?: string
  badgeLabel?: string | null
  label?: string
  dynamicSpecs?: Record<string, unknown> | null
  category?: {
    slug: string
    name: string
    nameBn: string | null
    parent?: { slug: string; name: string; nameBn: string | null } | null
  } | null
}

export type ShowcaseTab = {
  key: string
  label: string
}

export function getProductSpecs(item: DisplayableProduct): Record<string, unknown> {
  return (item.dynamicSpecs && typeof item.dynamicSpecs === 'object' ? item.dynamicSpecs : {}) as Record<string, unknown>
}

export function productName(title: string) {
  return title.replace(/^(?:Shopno Green City Ltd\.?|স্বপ্ন গ্রীন সিটি লিমিটেড)\s+[–—-]\s+/i, '').trim() || title
}

export function listingLocation(item: { address: string; city: string; area?: string | null }, office: string) {
  const street = item.address.trim() === office.trim() ? '' : item.address.trim()
  const parts = [street]
  for (const part of [item.area, item.city]) {
    if (part?.trim() && !parts.join(', ').toLowerCase().includes(part.trim().toLowerCase())) parts.push(part.trim())
  }
  return parts.filter(Boolean).join(', ')
}

export function formatProductPrice(item: DisplayableProduct, currency = '৳'): string {
  const specs = getProductSpecs(item)
  const priceType = typeof specs.priceType === 'string' ? specs.priceType : ''
  const priceUnit = typeof specs.priceUnit === 'string' ? specs.priceUnit : ''
  const minVal = Number(item.priceMin ?? item.minPrice ?? 0)
  const maxVal = item.priceMax ?? item.maxPrice ?? null

  if (!Number.isFinite(minVal) || minVal <= 0 || priceType === 'contact_for_price') {
    return 'Contact for Price'
  }

  const formattedMin = `${currency}${minVal.toLocaleString('en-US')}`
  if (priceType === 'starting_from') {
    return `From ${formattedMin}${priceUnit ? ` / ${priceUnit}` : ''}`
  }

  if (maxVal && Number(maxVal) > minVal) {
    return `${formattedMin} – ${currency}${Number(maxVal).toLocaleString('en-US')}`
  }

  return `${formattedMin}${priceUnit && !['sqft', 'katha', 'decimal'].includes(priceUnit) ? ` / ${priceUnit}` : ''}`
}

export function getProductCardHighlights(item: DisplayableProduct): string[] {
  const beds = Number(item.bedrooms ?? 0)
  const baths = Number(item.bathrooms ?? 0)
  const size = Number(item.minSize ?? item.sizeMin ?? 0)
  const unit = item.sizeUnit || 'sqft'

  if (beds > 0 || baths > 0) {
    return [
      `${beds} Beds`,
      `${baths} Baths`,
      `${size.toLocaleString('en-US')} ${unit}`,
    ]
  }

  const specs = getProductSpecs(item)
  const nested =
    specs.specifications && typeof specs.specifications === 'object'
      ? (specs.specifications as Record<string, unknown>)
      : {}

  const chips: string[] = []
  if (nested.length_mm && nested.height_mm && nested.thickness_mm) {
    chips.push(`${nested.length_mm}×${nested.height_mm}×${nested.thickness_mm} mm`)
  }
  if (typeof nested.room_type === 'string' && nested.room_type) {
    chips.push(nested.room_type)
  }
  if (nested.meals_per_day) {
    chips.push(`${nested.meals_per_day} Meals/Day`)
  }
  if (typeof specs.priceUnit === 'string' && specs.priceUnit) {
    chips.push(`Per ${specs.priceUnit}`)
  } else if (item.category?.name) {
    chips.push(item.category.name)
  }
  if (typeof specs.shareholderBenefits === 'string' && specs.shareholderBenefits) {
    chips.push('Shareholder Benefit')
  }
  if (chips.length === 0 && size > 0) {
    chips.push(`${size.toLocaleString('en-US')} ${unit}`)
  }
  if (chips.length === 0 && item.city) {
    chips.push(item.city)
  }

  return chips.slice(0, 3)
}

export function buildShowcaseTabs(
  categories: PublicCategoryDTO[] | undefined,
  properties: DisplayableProduct[] | undefined,
): ShowcaseTab[] {
  const tabs: ShowcaseTab[] = [{ key: 'ALL', label: 'All Products' }]
  const list = properties ?? []

  if (categories && categories.length > 0) {
    for (const cat of categories) {
      const hasMatch = list.some(
        (p) => p.category?.slug === cat.slug || p.category?.parent?.slug === cat.slug,
      )
      if (hasMatch || cat.productCount > 0) {
        tabs.push({ key: `cat:${cat.slug}`, label: cat.name })
      }
    }
    return tabs
  }

  tabs.push(
    { key: 'COMMERCIAL', label: 'Products & Services' },
    { key: 'HOUSE', label: 'Housing Projects' },
    { key: 'LAND', label: 'Land & Plots' },
    { key: 'RENT', label: 'Hostel & Rental' },
  )
  return tabs
}

export function filterShowcaseProperties<T extends DisplayableProduct>(
  properties: T[] | undefined,
  activeTab: string,
): T[] {
  const list = properties ?? []
  if (activeTab === 'ALL') return list.slice(0, 6)

  if (activeTab.startsWith('cat:')) {
    const slug = activeTab.slice(4)
    return list
      .filter((p) => p.category?.slug === slug || p.category?.parent?.slug === slug)
      .slice(0, 6)
  }

  if (activeTab === 'SALE' || activeTab === 'RENT') {
    return list
      .filter((p) => (p.statusLabel || p.status || '').toUpperCase().includes(activeTab))
      .slice(0, 6)
  }

  return list
    .filter((p) => (p.typeLabel || p.type || '').toUpperCase().includes(activeTab))
    .slice(0, 6)
}
