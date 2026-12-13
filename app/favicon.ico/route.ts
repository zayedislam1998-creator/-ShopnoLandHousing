import { getSiteIcon, getSiteSettings } from '@/lib/site-settings'

export async function GET(request: Request) {
  const settings = await getSiteSettings()
  const icon = getSiteIcon(settings)
  if (icon) {
    const target = new URL(icon, request.url)
    const current = new URL(request.url)
    if (target.origin !== current.origin || target.pathname !== current.pathname) {
      return Response.redirect(target, 307)
    }
  }
  return new Response(null, { status: 204 })
}
