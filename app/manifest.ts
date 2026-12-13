import { getRenderSiteSettings, getSiteIcon } from '@/lib/site-settings'
import type { MetadataRoute } from 'next'

export const dynamic = 'force-dynamic'

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const settings = await getRenderSiteSettings()
  const icon = getSiteIcon(settings)
  return {
    name: settings.siteName,
    short_name: settings.siteName,
    description: 'Buy, sell, and rent verified residential properties and land.',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#1b4d3e',
    icons: icon ? [{ src: icon }] : [],
  }
}
