import { revalidatePath } from 'next/cache'
import { NextRequest, NextResponse } from 'next/server'
import { authErrorStatus, requireAdminUser, requireOperationsAdmin } from '@/lib/auth'
import { isPlainObject, parseFiniteNumber, parseJsonObject } from '@/lib/api-utils'
import { CACHE_TAGS, invalidateTags } from '@/lib/cache-tags'
import { sanitizeSafeHref } from '@/lib/safe-url'
import { DEFAULT_SITE_SETTINGS, getSiteSettings } from '@/lib/site-settings'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    await requireAdminUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const settings = await getSiteSettings()
  return NextResponse.json({ settings })
}

export async function PUT(request: NextRequest) {
  try {
    await requireOperationsAdmin()
  } catch (error) {
    const status = authErrorStatus(error)
    return NextResponse.json({ error: status === 403 ? 'Administrator access required.' : 'Unauthorized' }, { status })
  }

  const parsed = await parseJsonObject(request)
  if (!parsed.ok) return parsed.response
  const body = parsed.data

  try {
    const rawHeader = parseFiniteNumber(body.headerStyle)
    const rawFooter = parseFiniteNumber(body.footerStyle)
    const headerStyle = Math.min(5, Math.max(1, Math.round(rawHeader ?? 4)))
    const footerStyle = Math.min(4, Math.max(1, Math.round(rawFooter ?? 4)))

    const sanitizeSocialLinks = (raw: unknown) => {
      if (!isPlainObject(raw)) return undefined
      const clean: Record<string, string> = {}
      for (const key of ['facebook', 'youtube', 'instagram', 'linkedin']) {
        if (typeof raw[key] === 'string' && raw[key].trim()) {
          const safe = sanitizeSafeHref(raw[key], '')
          if (safe) clean[key] = safe
        }
      }
      return clean
    }

    const dataPayload = {
      siteName:
        typeof body.siteName === 'string' && body.siteName.trim()
          ? body.siteName.trim().slice(0, 120)
          : DEFAULT_SITE_SETTINGS.siteName,
      tagline: typeof body.tagline === 'string' ? body.tagline.trim().slice(0, 300) || null : null,
      logoUrl:
        typeof body.logoUrl === 'string' && body.logoUrl.trim()
          ? sanitizeSafeHref(body.logoUrl, '') || null
          : null,
      logoLightUrl:
        typeof body.logoLightUrl === 'string' && body.logoLightUrl.trim()
          ? sanitizeSafeHref(body.logoLightUrl, '') || null
          : null,
      faviconUrl:
        typeof body.faviconUrl === 'string' && body.faviconUrl.trim()
          ? sanitizeSafeHref(body.faviconUrl, '') || null
          : null,
      phone: typeof body.phone === 'string' ? body.phone.trim().slice(0, 40) || null : null,
      email: typeof body.email === 'string' ? body.email.trim().slice(0, 180) || null : null,
      address: typeof body.address === 'string' ? body.address.trim().slice(0, 400) || null : null,
      currencyCode:
        typeof body.currencyCode === 'string' && body.currencyCode.trim()
          ? body.currencyCode.trim().slice(0, 10)
          : 'BDT',
      currencySign:
        typeof body.currencySign === 'string' && body.currencySign.trim()
          ? body.currencySign.trim().slice(0, 8)
          : '৳',
      headerStyle,
      footerStyle,
      footerText: typeof body.footerText === 'string' ? body.footerText.trim().slice(0, 2000) || null : null,
      contactConfig: isPlainObject(body.contactConfig) ? (body.contactConfig as object) : undefined,
      aboutConfig: isPlainObject(body.aboutConfig) ? (body.aboutConfig as object) : undefined,
      socialLinks: sanitizeSocialLinks(body.socialLinks),
      seoMeta: isPlainObject(body.seoMeta) ? (body.seoMeta as object) : undefined,
    }

    await prisma.siteSettings.upsert({
      where: { id: 'default' },
      update: dataPayload,
      create: {
        id: 'default',
        ...dataPayload,
      },
    })

    const settings = await getSiteSettings()
    invalidateTags(CACHE_TAGS.siteSettings)
    revalidatePath('/', 'layout')
    revalidatePath('/')
    revalidatePath('/contact')
    revalidatePath('/about-us')
    revalidatePath('/manifest.webmanifest')

    return NextResponse.json({ settings })
  } catch (error) {
    console.error('Failed to update SiteSettings:', error)
    return NextResponse.json({ error: 'Failed to save settings' }, { status: 500 })
  }
}
