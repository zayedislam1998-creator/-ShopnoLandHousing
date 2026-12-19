import type { PropertyDTO } from '@/lib/properties'

export type GadgetItemContent = {
  title?: string
  subtitle?: string
  description?: string
  image?: string
  href?: string
  badge?: string
}

export type GadgetContent = {
  eyebrow?: string
  heading?: string
  subheading?: string
  description?: string
  primaryCtaLabel?: string
  primaryCtaHref?: string
  backgroundImage?: string
  images?: string[]
  aspectRatio?: string
  imageFit?: 'contain' | 'cover'
  items?: GadgetItemContent[]
}

export type PageGadgetRecord = {
  id: string
  pageSlug: string
  gadgetKey: string
  title: string
  variant: number
  isActive: boolean
  sortOrder: number
  content: GadgetContent
}

export type TeamMemberPublic = {
  id: string
  name: string
  designation: string
  phone?: string | null
  email?: string | null
  bio?: string | null
  experience?: number
  photoUrl: string | null
  socialLinks?: { facebook?: string; linkedin?: string; instagram?: string } | null
}

export type TestimonialPublic = {
  id: string
  clientName: string
  clientRole: string | null
  quote: string
  rating: number
  avatarUrl: string | null
}

export type BlogPostPublic = {
  id: string
  slug: string
  title: string
  excerpt: string | null
  coverImageUrl: string | null
  category: string | null
  publishedAt: string | null
  authorName?: string
}

export type ReviewPublic = {
  id: string
  authorName: string
  rating: number
  comment: string
  createdAt: string
  propertyTitle?: string
  propertySlug?: string
}

export type PublicCategoryDTO = {
  id: string
  slug: string
  name: string
  nameBn: string | null
  sortOrder: number
  productCount: number
  coverImage?: string | null
}

export type GadgetExtraData = {
  teamMembers?: TeamMemberPublic[]
  testimonials?: TestimonialPublic[]
  posts?: BlogPostPublic[]
  properties?: PropertyDTO[]
  productCount?: number
  showcaseProperties?: PropertyDTO[]
  categories?: PublicCategoryDTO[]
  propertyPage?: { number: number; hasNext: boolean; cities: string[] }
  reviews?: ReviewPublic[]
  initialFilters?: {
    status?: string
    type?: string
    category?: string
    city?: string
    q?: string
  }
}

export type GadgetVariantMeta = {
  label: string
  maxVariant: number
  variantLabels?: string[]
  supportsContent?: boolean
  supportsBackgroundImage?: boolean
  supportsImages?: boolean
  supportsDynamicImages?: boolean
  supportsSizing?: boolean
  imageSlots?: number
  supportsItems?: boolean
}

export function baseGadgetKey(gadgetKey: string): string {
  return gadgetKey.split('__')[0]
}

export const GADGET_META: Record<string, GadgetVariantMeta> = {
  'page-banner': {
    label: 'Page Header Banner',
    maxVariant: 1,
    supportsContent: true,
    supportsBackgroundImage: true,
  },
  hero: {
    label: 'Hero Banner & Search Box',
    maxVariant: 4,
    supportsContent: true,
    supportsBackgroundImage: true,
    supportsImages: true,
    supportsDynamicImages: true,
    supportsSizing: true,
    imageSlots: 3,
  },
  others: {
    label: 'Search Bar / Quick City Strip',
    maxVariant: 4,
    supportsContent: true,
    supportsItems: true,
  },
  about: {
    label: 'About Us & Company Stats',
    maxVariant: 4,
    supportsContent: true,
    supportsImages: true,
    imageSlots: 3,
  },
  'about-story': {
    label: 'Mission, Vision & Company Story',
    maxVariant: 1,
    supportsContent: true,
    supportsBackgroundImage: true,
    supportsImages: true,
    imageSlots: 1,
  },
  properties: {
    label: 'Featured Properties Showcase',
    maxVariant: 4,
    supportsContent: true,
  },
  'property-catalog': {
    label: 'Properties Catalog & Filters',
    maxVariant: 4,
    variantLabels: ['Clean 3-Col Grid', 'Sidebar + Grid', 'Sidebar + List', 'Map Split View'],
    supportsContent: true,
  },
  project: {
    label: 'Buy/Sell Steps / Gallery Showcase',
    maxVariant: 2,
    supportsContent: true,
    supportsImages: true,
    imageSlots: 5,
    supportsItems: true,
  },
  items: {
    label: 'Featured Property Spotlight Slider',
    maxVariant: 4,
    supportsContent: true,
    supportsBackgroundImage: true,
    supportsImages: true,
    imageSlots: 3,
    supportsItems: true,
  },
  work: {
    label: '4-Step Workflow ("How We Work")',
    maxVariant: 1,
    supportsContent: true,
    supportsItems: true,
  },
  'services-grid': {
    label: 'Real Estate Services Grid',
    maxVariant: 1,
    supportsContent: true,
    supportsItems: true,
  },
  locations: {
    label: 'Explore Locations / Cities Grid',
    maxVariant: 4,
    supportsContent: true,
    supportsItems: true,
  },
  testimonial: {
    label: 'Client Testimonials & Feedback',
    maxVariant: 4,
    supportsContent: true,
    supportsBackgroundImage: true,
  },
  'reviews-section': {
    label: 'Customer Property Reviews',
    maxVariant: 1,
    supportsContent: true,
  },
  team: {
    label: 'Agents & Advisory Team',
    maxVariant: 3,
    supportsContent: true,
  },
  blog: {
    label: 'Latest Blog Grid (Home)',
    maxVariant: 1,
    supportsContent: true,
  },
  'blog-list': {
    label: 'Blog & News Archive (Dedicated)',
    maxVariant: 2,
    variantLabels: ['Sidebar List Layout', '3-Column Card Grid'],
    supportsContent: true,
  },
  'contact-section': {
    label: 'Contact Info, Map & Inquiry Form',
    maxVariant: 1,
    supportsContent: true,
  },
  'faq-section': {
    label: 'FAQ Accordion Section',
    maxVariant: 1,
    supportsContent: true,
    supportsItems: true,
  },
  cta: {
    label: 'Call To Action / Newsletter Banner',
    maxVariant: 4,
    supportsContent: true,
    supportsBackgroundImage: true,
  },
}
