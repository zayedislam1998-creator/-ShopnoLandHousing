import { getMenuEditor } from '@/lib/dashboard-data'
import { revalidatePath } from 'next/cache'
import { NextRequest, NextResponse } from 'next/server'
import { requireAdminUser } from '@/lib/auth'
import { CACHE_TAGS, invalidateTags } from '@/lib/cache-tags'
import { DEFAULT_NAVIGATION_CONFIG, normalizeNavigationConfig } from '@/lib/menus'
import { prisma } from '@/lib/prisma'

const GLOBAL_PAGE_SLUG = 'global'
const NAV_GADGET_KEY = 'navigation-menus'

export async function GET() {
  try {
    await requireAdminUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  return NextResponse.json(await getMenuEditor())
}

export async function PUT(request: NextRequest) {
  try {
    await requireAdminUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const normalized = normalizeNavigationConfig(body.navigation ?? body)

    await prisma.pageGadget.upsert({
      where: {
        pageSlug_gadgetKey: {
          pageSlug: GLOBAL_PAGE_SLUG,
          gadgetKey: NAV_GADGET_KEY,
        },
      },
      update: {
        title: 'Navigation Menus (Header & Footer)',
        isActive: false,
        content: normalized as unknown as object,
      },
      create: {
        pageSlug: GLOBAL_PAGE_SLUG,
        gadgetKey: NAV_GADGET_KEY,
        title: 'Navigation Menus (Header & Footer)',
        variant: 1,
        isActive: false,
        sortOrder: 999,
        content: normalized as unknown as object,
      },
    })

    if (typeof body.headerStyle === 'number' || typeof body.footerStyle === 'number') {
      await prisma.siteSettings.upsert({
        where: { id: 'default' },
        update: {
          ...(typeof body.headerStyle === 'number'
            ? { headerStyle: Math.min(5, Math.max(1, body.headerStyle)) }
            : {}),
          ...(typeof body.footerStyle === 'number'
            ? { footerStyle: Math.min(4, Math.max(1, body.footerStyle)) }
            : {}),
        },
        create: {
          id: 'default',
          headerStyle: typeof body.headerStyle === 'number' ? body.headerStyle : 4,
          footerStyle: typeof body.footerStyle === 'number' ? body.footerStyle : 4,
        },
      })
    }

    invalidateTags(CACHE_TAGS.siteSettings, CACHE_TAGS.gadgets)
    revalidatePath('/', 'layout')
    revalidatePath('/')

    return NextResponse.json({ navigation: normalized })
  } catch (error) {
    console.error('Failed to update menus:', error)
    return NextResponse.json({ error: 'Failed to save menus' }, { status: 500 })
  }
}
