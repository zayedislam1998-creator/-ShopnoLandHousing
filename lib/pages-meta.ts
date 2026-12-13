export type ManagedPageMeta = {
  slug: string
  label: string
  route: string
  description: string
}

export const SITE_PAGES: ManagedPageMeta[] = [
  { slug: 'home', label: 'Home (Default)', route: '/', description: 'Main landing page' },
  { slug: 'properties', label: 'Properties', route: '/properties', description: 'Dedicated property catalog & filters' },
  { slug: 'about', label: 'About Us', route: '/about-us', description: 'Company profile, mission & team' },
  { slug: 'services', label: 'Services', route: '/our-service', description: 'Real estate & advisory services' },
  { slug: 'team', label: 'Team', route: '/team', description: 'Agents & advisory team directory' },
  { slug: 'blog', label: 'Blogs', route: '/blog', description: 'News & property guides' },
  { slug: 'reviews', label: 'Reviews', route: '/reviews', description: 'Client testimonials & verified reviews' },
  { slug: 'contact', label: 'Contact', route: '/contact', description: 'Office contact, inquiry form & map' },
]

export function getRouteForPageSlug(slug: string): string {
  return SITE_PAGES.find((p) => p.slug === slug)?.route ?? '/'
}
