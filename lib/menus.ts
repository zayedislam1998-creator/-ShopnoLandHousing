export type MenuItem = {
  id: string
  label: string
  href: string
  target?: '_self' | '_blank'
  children?: MenuItem[]
}

export type FooterMenuColumn = {
  id: string
  title: string
  items: MenuItem[]
}

export type NavigationConfig = {
  headerItems: MenuItem[]
  headerCtaLabel: string
  headerCtaHref: string
  footerColumns: FooterMenuColumn[]
}

export const BUILT_IN_MENU_PAGES: Array<{ label: string; href: string; category: string }> = [
  { label: 'Home', href: '/', category: 'Core' },
  { label: 'All Products & Services', href: '/properties', category: 'Catalog' },
  { label: 'Construction Materials', href: '/properties?category=construction-materials', category: 'Divisions' },
  { label: 'Real Estate & Housing', href: '/properties?category=real-estate-housing', category: 'Divisions' },
  { label: 'Hotel & Restaurant', href: '/properties?category=hotel-restaurant', category: 'Divisions' },
  { label: 'Student Hostel', href: '/properties?category=student-hostel', category: 'Divisions' },
  { label: 'Healthcare & Medical', href: '/properties?category=healthcare-medical-services', category: 'Divisions' },
  { label: 'Services', href: '/our-service', category: 'Company' },
  { label: 'Leadership & Team', href: '/team', category: 'Company' },
  { label: 'About Us', href: '/about-us', category: 'Company' },
  { label: 'Blogs', href: '/blog', category: 'Content' },
  { label: 'Client Reviews', href: '/reviews', category: 'Company' },
  { label: "FAQ's", href: '/faq', category: 'Support' },
  { label: 'Privacy Policy', href: '/privacy-policy', category: 'Support' },
  { label: 'Contact Us', href: '/contact', category: 'Core' },
]

export const DEFAULT_NAVIGATION_CONFIG: NavigationConfig = {
  headerItems: [
    { id: 'hdr-home', label: 'Home', href: '/' },
    {
      id: 'hdr-properties',
      label: 'Products & Services',
      href: '/properties',
      children: [
        { id: 'hdr-prop-all', label: 'All Products & Services', href: '/properties' },
        { id: 'hdr-cat-construction', label: 'Construction Materials (AAC)', href: '/properties?category=construction-materials' },
        { id: 'hdr-cat-housing', label: 'Real Estate & Housing', href: '/properties?category=real-estate-housing' },
        { id: 'hdr-cat-hotel', label: 'Hotel & Restaurant', href: '/properties?category=hotel-restaurant' },
        { id: 'hdr-cat-hostel', label: 'Student Hostel', href: '/properties?category=student-hostel' },
        { id: 'hdr-cat-health', label: 'Healthcare & Medical', href: '/properties?category=healthcare-medical-services' },
      ],
    },
    { id: 'hdr-services', label: 'Divisions', href: '/our-service' },
    { id: 'hdr-team', label: 'Team', href: '/team' },
    {
      id: 'hdr-about',
      label: 'About',
      href: '/about-us',
      children: [
        { id: 'hdr-about-us', label: 'About Us', href: '/about-us' },
        { id: 'hdr-reviews', label: 'Client Reviews', href: '/reviews' },
        { id: 'hdr-faq', label: "FAQ's", href: '/faq' },
      ],
    },
    { id: 'hdr-blog', label: 'Blogs', href: '/blog' },
    { id: 'hdr-contact', label: 'Contact', href: '/contact' },
  ],
  headerCtaLabel: 'View Catalog',
  headerCtaHref: '/properties',
  footerColumns: [
    {
      id: 'ftr-col-1',
      title: 'Quick Links',
      items: [
        { id: 'ftr-home', label: 'Home', href: '/' },
        { id: 'ftr-props', label: 'All Products & Services', href: '/properties' },
        { id: 'ftr-services', label: 'Our Divisions', href: '/our-service' },
        { id: 'ftr-team', label: 'Team', href: '/team' },
        { id: 'ftr-contact', label: 'Contact Us', href: '/contact' },
      ],
    },
    {
      id: 'ftr-col-2',
      title: 'Our Divisions',
      items: [
        { id: 'ftr-cat-construction', label: 'AAC Blocks & Materials', href: '/properties?category=construction-materials' },
        { id: 'ftr-cat-housing', label: 'Real Estate & Housing', href: '/properties?category=real-estate-housing' },
        { id: 'ftr-cat-hotel', label: 'Hotel & Restaurant', href: '/properties?category=hotel-restaurant' },
        { id: 'ftr-cat-hostel', label: 'Student Hostel', href: '/properties?category=student-hostel' },
        { id: 'ftr-cat-health', label: 'Healthcare Services', href: '/properties?category=healthcare-medical-services' },
      ],
    },
    {
      id: 'ftr-col-3',
      title: 'Company & Support',
      items: [
        { id: 'ftr-about', label: 'About Us', href: '/about-us' },
        { id: 'ftr-blog', label: 'Blogs & News', href: '/blog' },
        { id: 'ftr-reviews', label: 'Client Reviews', href: '/reviews' },
        { id: 'ftr-faq', label: "FAQ's", href: '/faq' },
        { id: 'ftr-privacy', label: 'Privacy Policy', href: '/privacy-policy' },
      ],
    },
  ],
}

function sanitizeMenuItem(item: unknown, fallbackPrefix: string, index: number): MenuItem | null {
  if (!item || typeof item !== 'object') return null
  const record = item as Record<string, unknown>
  const label = typeof record.label === 'string' ? record.label.trim() : ''
  const href = typeof record.href === 'string' ? record.href.trim() : '#'
  if (!label) return null

  const rawChildren = Array.isArray(record.children) ? record.children : []
  const children = rawChildren
    .map((child, cIdx) => {
      if (!child || typeof child !== 'object') return null
      const c = child as Record<string, unknown>
      const cLabel = typeof c.label === 'string' ? c.label.trim() : ''
      const cHref = typeof c.href === 'string' ? c.href.trim() : '#'
      if (!cLabel) return null
      return {
        id: typeof c.id === 'string' && c.id ? c.id : `${fallbackPrefix}-${index}-c${cIdx}`,
        label: cLabel,
        href: cHref || '#',
        target: c.target === '_blank' ? ('_blank' as const) : ('_self' as const),
      }
    })
    .filter(Boolean) as MenuItem[]

  return {
    id: typeof record.id === 'string' && record.id ? record.id : `${fallbackPrefix}-${index}`,
    label,
    href: href || '#',
    target: record.target === '_blank' ? '_blank' : '_self',
    ...(children.length > 0 ? { children } : {}),
  }
}

export function normalizeNavigationConfig(raw: unknown): NavigationConfig {
  if (!raw || typeof raw !== 'object') return DEFAULT_NAVIGATION_CONFIG
  const obj = raw as Record<string, unknown>

  const headerItems = Array.isArray(obj.headerItems)
    ? (obj.headerItems
        .map((item, idx) => sanitizeMenuItem(item, 'hdr', idx))
        .filter(Boolean) as MenuItem[])
    : DEFAULT_NAVIGATION_CONFIG.headerItems

  const footerColumns = Array.isArray(obj.footerColumns)
    ? obj.footerColumns
        .map((col, idx) => {
          if (!col || typeof col !== 'object') return null
          const c = col as Record<string, unknown>
          const title = typeof c.title === 'string' && c.title.trim() ? c.title.trim() : `Menu ${idx + 1}`
          const items = Array.isArray(c.items)
            ? (c.items
                .map((item, iIdx) => sanitizeMenuItem(item, `ftr-${idx}`, iIdx))
                .filter(Boolean) as MenuItem[])
            : []
          return {
            id: typeof c.id === 'string' && c.id ? c.id : `ftr-col-${idx + 1}`,
            title,
            items,
          }
        })
        .filter((col): col is FooterMenuColumn => Boolean(col))
    : DEFAULT_NAVIGATION_CONFIG.footerColumns

  return {
    headerItems: headerItems.length > 0 ? headerItems : DEFAULT_NAVIGATION_CONFIG.headerItems,
    headerCtaLabel:
      typeof obj.headerCtaLabel === 'string' && obj.headerCtaLabel.trim()
        ? obj.headerCtaLabel.trim()
        : DEFAULT_NAVIGATION_CONFIG.headerCtaLabel,
    headerCtaHref:
      typeof obj.headerCtaHref === 'string' && obj.headerCtaHref.trim()
        ? obj.headerCtaHref.trim()
        : DEFAULT_NAVIGATION_CONFIG.headerCtaHref,
    footerColumns: footerColumns.length > 0 ? footerColumns : DEFAULT_NAVIGATION_CONFIG.footerColumns,
  }
}
