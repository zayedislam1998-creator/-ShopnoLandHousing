import { cache } from 'react'
import { CACHE_TAGS, cachedQuery } from './cache-query'
import { DEFAULT_NAVIGATION_CONFIG, normalizeNavigationConfig } from './menus'
import { prisma } from './prisma'
import {
  DEFAULT_SITE_SETTINGS,
  getSiteIcon,
  type AboutConfig,
  type ContactConfig,
  type PublicSiteSettings,
  type SeoMetaConfig,
  type SocialLinksConfig,
} from './site-settings-shared'

export {
  DEFAULT_SITE_SETTINGS,
  getSiteIcon,
  type AboutConfig,
  type ContactConfig,
  type PublicSiteSettings,
  type SeoMetaConfig,
  type SocialLinksConfig,
}

// Older settings may still contain the theme's bundled default images.
function configuredBrandImage(value: string | null): string {
  const url = value?.trim() ?? ''
  return /^\/assets\/img\/logo\/(?:logo[1-5]|fav-logo[1-4]|preloader)\.png(?:[?#].*)?$/i.test(url) ? '' : url
}

export async function getSiteSettings(): Promise<PublicSiteSettings> {
  const [row, navRow] = await Promise.all([
    prisma.siteSettings.findUnique({ where: { id: 'default' } }),
    prisma.pageGadget.findUnique({
      where: {
        pageSlug_gadgetKey: {
          pageSlug: 'global',
          gadgetKey: 'navigation-menus',
        },
      },
    }),
  ])

  const navigation = navRow ? normalizeNavigationConfig(navRow.content) : DEFAULT_NAVIGATION_CONFIG

  if (!row) {
    return {
      ...DEFAULT_SITE_SETTINGS,
      navigation,
    }
  }

  return {
    siteName: row.siteName || DEFAULT_SITE_SETTINGS.siteName,
    tagline: row.tagline ?? DEFAULT_SITE_SETTINGS.tagline,
    logoUrl: configuredBrandImage(row.logoUrl),
    logoLightUrl: configuredBrandImage(row.logoLightUrl),
    faviconUrl: configuredBrandImage(row.faviconUrl),
    phone: row.phone || DEFAULT_SITE_SETTINGS.phone,
    email: row.email || DEFAULT_SITE_SETTINGS.email,
    address: row.address || DEFAULT_SITE_SETTINGS.address,
    currencyCode: row.currencyCode || DEFAULT_SITE_SETTINGS.currencyCode,
    currencySign: row.currencySign || DEFAULT_SITE_SETTINGS.currencySign,
    headerStyle: row.headerStyle ?? DEFAULT_SITE_SETTINGS.headerStyle,
    footerStyle: row.footerStyle ?? DEFAULT_SITE_SETTINGS.footerStyle,
    footerText: row.footerText || DEFAULT_SITE_SETTINGS.footerText,
    contactConfig: {
      ...DEFAULT_SITE_SETTINGS.contactConfig,
      ...((row.contactConfig as ContactConfig | null) ?? {}),
    },
    aboutConfig: {
      ...DEFAULT_SITE_SETTINGS.aboutConfig,
      ...((row.aboutConfig as AboutConfig | null) ?? {}),
    },
    socialLinks: {
      ...DEFAULT_SITE_SETTINGS.socialLinks,
      ...((row.socialLinks as SocialLinksConfig | null) ?? {}),
    },
    seoMeta: {
      ...DEFAULT_SITE_SETTINGS.seoMeta,
      ...((row.seoMeta as SeoMetaConfig | null) ?? {}),
    },
    navigation,
  }
}

const getCachedSiteSettings = cachedQuery(
  getSiteSettings,
  ['site-settings'],
  [CACHE_TAGS.siteSettings],
)

// Share reads between metadata, layouts and page components within one render.
export const getRenderSiteSettings = cache(getCachedSiteSettings)
