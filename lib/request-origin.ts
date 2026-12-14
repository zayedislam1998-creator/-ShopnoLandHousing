import { headers } from 'next/headers'

function extractHostname(rawHost: string): string {
  const lower = rawHost.trim().toLowerCase()
  if (!lower) return ''
  try {
    return new URL(`https://${lower}`).hostname.toLowerCase()
  } catch {
    return ''
  }
}

async function getAllowedProductionHosts(): Promise<Set<string>> {
  const hosts = new Set<string>()
  const explicit = process.env.NEXTAUTH_URL?.trim()
  if (explicit) {
    try {
      hosts.add(new URL(explicit).hostname.toLowerCase())
    } catch {
      // ignore invalid env
    }
  }

  try {
    const { getRenderSiteSettings } = await import('./site-settings')
    const settings = await getRenderSiteSettings()
    const rawWebsite = settings.contactConfig?.websiteUrl?.trim()
    if (rawWebsite) {
      const normalized = /^https?:\/\//i.test(rawWebsite) ? rawWebsite : `https://${rawWebsite}`
      const host = new URL(normalized).hostname.toLowerCase()
      if (host) {
        hosts.add(host)
        if (host.startsWith('www.')) hosts.add(host.slice(4))
        else hosts.add(`www.${host}`)
      }
    }
  } catch {
    // Allow fallback when DB is unavailable
  }

  return hosts
}

/**
 * Resolves the public origin for redirects and emails from NEXTAUTH_URL when set,
 * or dynamically from validated Host headers (falling back to configured canonical site host in production).
 */
export async function getRequestOrigin(request?: Request): Promise<string> {
  const explicit = process.env.NEXTAUTH_URL?.trim()
  if (explicit) {
    try {
      return new URL(explicit).origin
    } catch {
      // Ignore malformed env value and fall back
    }
  }

  const h = request ? request.headers : await headers()
  const rawHost = h.get('host')?.split(',')[0]?.trim()
  const isProd = process.env.NODE_ENV === 'production'
  const allowedHosts = isProd ? await getAllowedProductionHosts() : null

  if (rawHost && !/[\s\\/@]/.test(rawHost)) {
    const hostname = extractHostname(rawHost)
    const isLocal = hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]' || hostname === '::1'
    if (!isProd || (allowedHosts && allowedHosts.size > 0 && allowedHosts.has(hostname))) {
      const rawProto = h.get('x-forwarded-proto')?.split(',')[0]?.trim().toLowerCase()
      const proto = rawProto === 'http' || rawProto === 'https' ? rawProto : isLocal ? 'http' : 'https'
      try {
        return new URL(`${proto}://${rawHost}`).origin
      } catch {
        // Fall through
      }
    }
  }

  if (isProd && allowedHosts && allowedHosts.size > 0) {
    const canonical = [...allowedHosts].find((host) => !host.startsWith('www.')) ?? [...allowedHosts][0]
    if (canonical) return `https://${canonical}`
  }

  return 'http://localhost:3000'
}
