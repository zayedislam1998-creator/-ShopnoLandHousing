import { baseGadgetKey, type GadgetContent, type GadgetExtraData, type PageGadgetRecord, type PublicCategoryDTO } from '@/components/gadgets/types'
import { BRAND_BANNER_1 } from './brand-media'
import { CACHE_TAGS, cachedQuery } from './cache-query'
import { SITE_PAGES, getRouteForPageSlug } from './pages-meta'
import { prisma } from './prisma'
import { getCachedPublicProperties, PUBLIC_CATALOG_PAGE_SIZE, type PublicPropertyFilters } from './properties'
import { getRenderSiteSettings, type PublicSiteSettings } from './site-settings'

export { SITE_PAGES, getRouteForPageSlug }

type DefaultSectionSeed = {
  gadgetKey: string
  title: string
  variant: number
  isActive: boolean
  sortOrder: number
  content: GadgetContent
}

export const DEFAULT_PAGE_SECTIONS: Record<string, DefaultSectionSeed[]> = {
  properties: [
    {
      gadgetKey: 'page-banner',
      title: 'Properties Page Banner',
      variant: 1,
      isActive: true,
      sortOrder: 1,
      content: {
        eyebrow: 'Properties',
        heading: 'Explore Verified Properties',
        description: 'Browse verified apartments, homes, villas, and residential plots.',
        backgroundImage: BRAND_BANNER_1,
      },
    },
    {
      gadgetKey: 'property-catalog',
      title: 'Property Catalog & Filters',
      variant: 2,
      isActive: true,
      sortOrder: 2,
      content: {
        eyebrow: 'Listings',
        heading: 'Available Properties',
      },
    },
    {
      gadgetKey: 'cta',
      title: 'Consultation Call To Action',
      variant: 1,
      isActive: true,
      sortOrder: 3,
      content: {
        heading: 'Need Help Finding the Right Property?',
        subheading: 'Talk to our property advisors for verified options and site visits.',
        primaryCtaLabel: 'Contact Advisors',
        primaryCtaHref: '/contact',
      },
    },
  ],
  about: [
    {
      gadgetKey: 'page-banner',
      title: 'About Page Banner',
      variant: 1,
      isActive: true,
      sortOrder: 1,
      content: {
        eyebrow: 'About Us',
        heading: 'About Shopno Green City Ltd.',
        backgroundImage: BRAND_BANNER_1,
      },
    },
    {
      gadgetKey: 'about',
      title: 'About Overview & Stats',
      variant: 1,
      isActive: true,
      sortOrder: 2,
      content: {},
    },
    {
      gadgetKey: 'about-story',
      title: 'Mission & Vision',
      variant: 1,
      isActive: true,
      sortOrder: 3,
      content: {
        eyebrow: 'Our Mission & Vision',
        heading: 'স্বপ্ন গ্রীন সিটি লিমিটেড — লক্ষ্য, উদ্দেশ্য ও ভবিষ্যৎ পরিকল্পনা',
      },
    },
    {
      gadgetKey: 'team',
      title: 'Leadership & Advisors',
      variant: 3,
      isActive: true,
      sortOrder: 4,
      content: {
        eyebrow: 'Our Team',
        heading: 'Meet Our Property Experts',
      },
    },
    {
      gadgetKey: 'cta',
      title: 'About Page CTA',
      variant: 1,
      isActive: true,
      sortOrder: 5,
      content: {},
    },
  ],
  services: [
    {
      gadgetKey: 'page-banner',
      title: 'Services Page Banner',
      variant: 1,
      isActive: true,
      sortOrder: 1,
      content: {
        eyebrow: 'Services',
        heading: 'Our Real Estate Services',
        backgroundImage: BRAND_BANNER_1,
      },
    },
    {
      gadgetKey: 'services-grid',
      title: 'Core Real Estate Services',
      variant: 1,
      isActive: true,
      sortOrder: 2,
      content: {
        eyebrow: 'What We Offer',
        heading: 'Complete Buying, Selling & Land Advisory',
      },
    },
    {
      gadgetKey: 'work',
      title: 'How We Work (4 Steps)',
      variant: 1,
      isActive: true,
      sortOrder: 3,
      content: {
        eyebrow: 'Our Process',
        heading: 'How We Deliver Verified Properties',
      },
    },
    {
      gadgetKey: 'cta',
      title: 'Services CTA Banner',
      variant: 1,
      isActive: true,
      sortOrder: 4,
      content: {},
    },
  ],
  team: [
    {
      gadgetKey: 'page-banner',
      title: 'Team Page Banner',
      variant: 1,
      isActive: true,
      sortOrder: 1,
      content: {
        eyebrow: 'Our Team',
        heading: 'Agents & Advisory Team',
        backgroundImage: BRAND_BANNER_1,
      },
    },
    {
      gadgetKey: 'team',
      title: 'Team Members Directory',
      variant: 3,
      isActive: true,
      sortOrder: 2,
      content: {
        eyebrow: 'Trusted Advisors',
        heading: 'Experts Behind Shopno Green City Ltd.',
      },
    },
    {
      gadgetKey: 'cta',
      title: 'Team Contact CTA',
      variant: 1,
      isActive: true,
      sortOrder: 3,
      content: {},
    },
  ],
  blog: [
    {
      gadgetKey: 'page-banner',
      title: 'Blog Page Banner',
      variant: 1,
      isActive: true,
      sortOrder: 1,
      content: {
        eyebrow: 'Our Blog',
        heading: 'Real Estate News & Guides',
        backgroundImage: BRAND_BANNER_1,
      },
    },
    {
      gadgetKey: 'blog-list',
      title: 'Published Articles & Guides',
      variant: 1,
      isActive: true,
      sortOrder: 2,
      content: {
        eyebrow: 'Latest Articles',
        heading: 'Insights From Our Team',
      },
    },
    {
      gadgetKey: 'cta',
      title: 'Blog CTA Banner',
      variant: 1,
      isActive: true,
      sortOrder: 3,
      content: {},
    },
  ],
  reviews: [
    {
      gadgetKey: 'page-banner',
      title: 'Reviews Page Banner',
      variant: 1,
      isActive: true,
      sortOrder: 1,
      content: {
        eyebrow: 'Reviews',
        heading: 'Client Reviews & Testimonials',
        backgroundImage: BRAND_BANNER_1,
      },
    },
    {
      gadgetKey: 'testimonial',
      title: 'Client Testimonials Showcase',
      variant: 4,
      isActive: true,
      sortOrder: 2,
      content: {
        eyebrow: 'Client Feedback',
        heading: 'What Our Homeowners Say',
      },
    },
    {
      gadgetKey: 'reviews-section',
      title: 'Verified Property Reviews',
      variant: 1,
      isActive: true,
      sortOrder: 3,
      content: {
        eyebrow: 'Property Ratings',
        heading: 'Recent Customer Reviews',
      },
    },
  ],
  contact: [
    {
      gadgetKey: 'page-banner',
      title: 'Contact Page Banner',
      variant: 1,
      isActive: true,
      sortOrder: 1,
      content: {
        eyebrow: 'Contact Us',
        heading: 'Contact Us',
        backgroundImage: BRAND_BANNER_1,
      },
    },
    {
      gadgetKey: 'contact-section',
      title: 'Office Contact, Form & Map',
      variant: 1,
      isActive: true,
      sortOrder: 2,
      content: {
        eyebrow: 'Contact Us',
        heading: "Let's Start the Conversation",
      },
    },
    {
      gadgetKey: 'faq-section',
      title: 'Frequently Asked Questions',
      variant: 1,
      isActive: true,
      sortOrder: 3,
      content: {
        eyebrow: "FAQ's",
        heading: 'Frequently Asked Questions',
      },
    },
  ],
}

export const getCachedPageGadgets = cachedQuery(
  async (pageSlug: string): Promise<PageGadgetRecord[]> => {
    const rawGadgets = await prisma.pageGadget.findMany({
      where: { pageSlug, isActive: true }, orderBy: { sortOrder: 'asc' },
    })
    return rawGadgets
      .map((g) => ({
        id: g.id,
        pageSlug: g.pageSlug,
        gadgetKey: g.gadgetKey,
        title: g.title,
        variant: g.variant,
        isActive: g.isActive,
        sortOrder: g.sortOrder,
        content: (g.content as GadgetContent) ?? {},
      }))
  },
  ['page-gadgets'],
  [CACHE_TAGS.gadgets],
)

export const getCachedTeamMembers = cachedQuery(
  async (take: number = 12) => {
    const rows = await prisma.teamMember.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
      take,
    })
    return rows.map((m) => ({
      id: m.id,
      name: m.name,
      designation: m.designation,
      phone: m.phone,
      email: m.email,
      bio: m.bio,
      experience: m.experience,
      photoUrl: m.photoUrl,
      socialLinks:
        (m.socialLinks as { facebook?: string; linkedin?: string; instagram?: string }) ?? null,
    }))
  },
  ['team-members'],
  [CACHE_TAGS.team],
)

export const getCachedTestimonials = cachedQuery(
  async (take: number = 10) => {
    const rows = await prisma.testimonial.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
      take,
    })
    return rows.map((t) => ({
      id: t.id,
      clientName: t.clientName,
      clientRole: t.clientRole,
      quote: t.quote,
      rating: t.rating,
      avatarUrl: t.avatarUrl,
    }))
  },
  ['testimonials'],
  [CACHE_TAGS.testimonials],
)

export const getCachedPublishedPosts = cachedQuery(
  async (take: number = 12) => {
    const rows = await prisma.blogPost.findMany({
      where: { isPublished: true },
      include: { author: { select: { firstName: true, lastName: true } } },
      orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
      take,
    })
    return rows.map((p) => ({
      id: p.id,
      slug: p.slug,
      title: p.title,
      excerpt: p.excerpt,
      coverImageUrl: p.coverImageUrl,
      category: p.category,
      publishedAt: p.publishedAt ? p.publishedAt.toISOString() : p.createdAt.toISOString(),
      authorName: p.author ? `${p.author.firstName} ${p.author.lastName}`.trim() : 'Shopno Green City Ltd. Team',
    }))
  },
  ['published-posts'],
  [CACHE_TAGS.posts],
)

export const getCachedPublishedPostBySlug = cachedQuery(
  async (slug: string) => {
    const post = await prisma.blogPost.findFirst({
      where: { slug, isPublished: true },
      include: { author: { select: { firstName: true, lastName: true } } },
    })
    if (!post) return null
    return {
      id: post.id,
      slug: post.slug,
      title: post.title,
      excerpt: post.excerpt,
      content: post.content,
      coverImageUrl: post.coverImageUrl,
      category: post.category,
      publishedAt: (post.publishedAt ?? post.createdAt).toISOString(),
      authorName: post.author ? `${post.author.firstName} ${post.author.lastName}`.trim() : 'Shopno Green City Ltd. Team',
    }
  },
  ['published-post-by-slug'],
  [CACHE_TAGS.posts],
)

export const getCachedPublishedReviews = cachedQuery(
  async (take: number = 12) => {
    const rows = await prisma.review.findMany({
      where: { status: 'PUBLISHED' },
      include: { property: { select: { title: true, slug: true } } },
      orderBy: { createdAt: 'desc' },
      take,
    })
    return rows.map((r) => ({
      id: r.id,
      authorName: r.authorName,
      rating: r.rating,
      comment: r.comment,
      createdAt: r.createdAt.toISOString(),
      propertyTitle: r.property?.title,
      propertySlug: r.property?.slug,
    }))
  },
  ['published-reviews'],
  [CACHE_TAGS.reviews],
)

export const getCachedPropertyCities = cachedQuery(
  async () => {
    const cities = await prisma.property.groupBy({
      by: ['city'],
      where: { isPublished: true },
      orderBy: { city: 'asc' },
    })
    return cities.map((row) => row.city)
  },
  ['property-cities'],
  [CACHE_TAGS.properties],
)

export const getCachedPublicCategories = cachedQuery(
  async (): Promise<PublicCategoryDTO[]> => {
    const coverSelect = {
      where: { isPublished: true },
      orderBy: [{ isFeatured: 'desc' as const }, { sortOrder: 'asc' as const }, { id: 'asc' as const }],
      take: 1,
      select: {
        media: {
          orderBy: [{ isCover: 'desc' as const }, { sortOrder: 'asc' as const }],
          take: 1,
          select: { media: { select: { url: true, revision: true } } },
        },
      },
    }
    const parents = await prisma.propertyCategory.findMany({
      where: { isActive: true, parentId: null },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: {
        _count: { select: { properties: { where: { isPublished: true } } } },
        properties: coverSelect,
        children: {
          where: { isActive: true },
          orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
          include: {
            _count: { select: { properties: { where: { isPublished: true } } } },
            properties: coverSelect,
          },
        },
      },
    })
    return parents.map((cat) => {
      const sample = [...cat.properties, ...cat.children.flatMap((c) => c.properties)]
        .map((p) => p.media[0]?.media)
        .find((m) => m?.url)
      return {
        id: cat.id,
        slug: cat.slug,
        name: cat.name,
        nameBn: cat.nameBn,
        sortOrder: cat.sortOrder,
        productCount:
          cat._count.properties + cat.children.reduce((sum, child) => sum + child._count.properties, 0),
        coverImage: sample ? (sample.revision ? `${sample.url}?v=${sample.revision}` : sample.url) : null,
      }
    })
  },
  ['public-categories'],
  [CACHE_TAGS.properties],
)

const getPublishedProductCount = cachedQuery(
  () => prisma.property.count({ where: { isPublished: true } }),
  ['published-product-count'], [CACHE_TAGS.properties],
)

export async function loadPageRenderData(
  pageSlug: string,
  filters?: PublicPropertyFilters,
): Promise<{
  settings: PublicSiteSettings
  gadgets: PageGadgetRecord[]
  extraData: GadgetExtraData
}> {
  const [settings, gadgets] = await Promise.all([getRenderSiteSettings(), getCachedPageGadgets(pageSlug)])
  const sections = new Set(gadgets.map(gadget => baseGadgetKey(gadget.gadgetKey)))
  const pageSize = PUBLIC_CATALOG_PAGE_SIZE
  const page = typeof filters?.offset === 'number' ? Math.floor(filters.offset / pageSize) + 1 : 1
  const needsShowcase =
    sections.has('properties') ||
    sections.has('items') ||
    sections.has('project') ||
    sections.has('others') ||
    sections.has('locations')
  const needsCategories =
    needsShowcase ||
    sections.has('property-catalog') ||
    sections.has('hero') ||
    sections.has('services-grid') || sections.has('about')
  const [teamMembers, testimonials, posts, propertyRows, reviews, showcaseProperties, cities, categories, productCount] =
    await Promise.all([
      sections.has('team') ? getCachedTeamMembers(pageSlug === 'home' ? 4 : 12) : [],
      sections.has('testimonial') ? getCachedTestimonials(pageSlug === 'home' ? 6 : 10) : [],
      (sections.has('blog') || sections.has('blog-list')) ? getCachedPublishedPosts(pageSlug === 'home' ? 3 : 12) : [],
      sections.has('property-catalog') ? getCachedPublicProperties({ ...filters, limit: pageSize + 1, offset: (page - 1) * pageSize }) : [],
      sections.has('reviews-section') ? getCachedPublishedReviews(12) : [],
      needsShowcase ? getCachedPublicProperties({ limit: 50 }) : [],
      sections.has('property-catalog') ? getCachedPropertyCities() : [],
      needsCategories ? getCachedPublicCategories() : [],
      sections.has('about') ? getPublishedProductCount() : undefined,
    ])

  const extraData: GadgetExtraData = {
    teamMembers,
    testimonials,
    posts,
    productCount,
    properties: propertyRows.slice(0, pageSize),
    showcaseProperties,
    categories,
    propertyPage: { number: page, hasNext: propertyRows.length > pageSize, cities },
    reviews,
    initialFilters: filters,
  }

  return { settings, gadgets, extraData }
}
