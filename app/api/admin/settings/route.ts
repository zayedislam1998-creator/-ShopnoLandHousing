import { revalidatePath } from 'next/cache'
import { NextRequest, NextResponse } from 'next/server'
import { requireAdminUser } from '@/lib/auth'
import { CACHE_TAGS, invalidateTags } from '@/lib/cache-tags'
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
    await requireAdminUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const headerStyle = Math.min(5, Math.max(1, Number(body.headerStyle ?? 4)))
    const footerStyle = Math.min(4, Math.max(1, Number(body.footerStyle ?? 4)))

    const dataPayload = {
      siteName:
        typeof body.siteName === 'string' && body.siteName.trim()
          ? body.siteName.trim()
          : DEFAULT_SITE_SETTINGS.siteName,
      tagline: typeof body.tagline === 'string' ? body.tagline.trim() || null : null,
      logoUrl:
        typeof body.logoUrl === 'string' && body.logoUrl.trim()
          ? body.logoUrl.trim()
          : DEFAULT_SITE_SETTINGS.logoUrl,
      logoLightUrl:
        typeof body.logoLightUrl === 'string' && body.logoLightUrl.trim()
          ? body.logoLightUrl.trim()
          : DEFAULT_SITE_SETTINGS.logoLightUrl,
      faviconUrl:
        typeof body.faviconUrl === 'string' && body.faviconUrl.trim()
          ? body.faviconUrl.trim()
          : DEFAULT_SITE_SETTINGS.faviconUrl,
      phone: typeof body.phone === 'string' ? body.phone.trim() || null : null,
      email: typeof body.email === 'string' ? body.email.trim() || null : null,
      address: typeof body.address === 'string' ? body.address.trim() || null : null,
      currencyCode:
        typeof body.currencyCode === 'string' && body.currencyCode.trim()
          ? body.currencyCode.trim()
          : 'BDT',
      currencySign:
        typeof body.currencySign === 'string' && body.currencySign.trim()
          ? body.currencySign.trim()
          : '৳',
      headerStyle,
      footerStyle,
      footerText: typeof body.footerText === 'string' ? body.footerText.trim() || null : null,
      contactConfig: body.contactConfig ?? undefined,
      aboutConfig: body.aboutConfig ?? undefined,
      socialLinks: body.socialLinks ?? undefined,
      seoMeta: body.seoMeta ?? undefined,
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
