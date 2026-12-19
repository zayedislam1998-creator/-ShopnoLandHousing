import { getRenderSiteSettings, getSiteIcon } from '@/lib/site-settings'

export async function GET(request: Request) {
  const settings = await getRenderSiteSettings()
  const icon = getSiteIcon(settings)
  if (icon) {
    const target = new URL(icon, request.url)
    const current = new URL(request.url)
    if (target.origin !== current.origin || target.pathname !== current.pathname) {
      return new Response(null, {
        status: 307,
        headers: {
          // Keep local icons on the browser's public host behind reverse proxies.
          Location: target.origin === current.origin && !target.pathname.startsWith('//')
            ? target.pathname + target.search + target.hash
            : target.href,
          'Cache-Control': 'public, max-age=300, stale-while-revalidate=3600',
        },
      })
    }
  }
  return new Response(null, { status: 204, headers: { 'Cache-Control': 'public, max-age=300' } })
}
