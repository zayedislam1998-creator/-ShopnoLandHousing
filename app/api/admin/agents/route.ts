import { revalidatePath } from 'next/cache'
import { NextRequest, NextResponse } from 'next/server'
import { authErrorStatus, requireAdminUser, requireOperationsAdmin } from '@/lib/auth'
import { isPlainObject, parseFiniteNumber, parseJsonObject } from '@/lib/api-utils'
import { CACHE_TAGS, invalidateTags } from '@/lib/cache-tags'
import { sanitizeSafeHref } from '@/lib/safe-url'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    await requireAdminUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const items = await prisma.teamMember.findMany({
    include: { _count: { select: { properties: true } } },
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    take: 200,
  })

  return NextResponse.json({ items })
}

export async function POST(request: NextRequest) {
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
    const name = typeof body.name === 'string' ? body.name.trim().slice(0, 120) : ''
    const designation = typeof body.designation === 'string' ? body.designation.trim().slice(0, 120) : ''

    if (!name || !designation) {
      return NextResponse.json({ error: 'Name and designation are required' }, { status: 400 })
    }

    const socialLinks = isPlainObject(body.socialLinks)
      ? Object.fromEntries(
          Object.entries(body.socialLinks)
            .filter(([, v]) => typeof v === 'string' && v.trim())
            .map(([k, v]) => [k, sanitizeSafeHref(v, '')])
            .filter(([, v]) => Boolean(v)),
        )
      : undefined

    const created = await prisma.teamMember.create({
      data: {
        name,
        designation,
        phone: typeof body.phone === 'string' ? body.phone.trim().slice(0, 40) || null : null,
        email: typeof body.email === 'string' ? body.email.trim().slice(0, 180) || null : null,
        photoUrl: typeof body.photoUrl === 'string' ? sanitizeSafeHref(body.photoUrl, '') || null : null,
        bio: typeof body.bio === 'string' ? body.bio.trim().slice(0, 2000) || null : null,
        experience: Math.max(0, Math.round(parseFiniteNumber(body.experience) ?? 0)),
        socialLinks,
        isActive: body.isActive !== false,
        sortOrder: Math.round(parseFiniteNumber(body.sortOrder) ?? 0),
      },
    })

    invalidateTags(CACHE_TAGS.team, CACHE_TAGS.properties)
    revalidatePath('/')
    revalidatePath('/team')
    revalidatePath('/about-us')
    revalidatePath('/properties')

    return NextResponse.json({ item: created }, { status: 201 })
  } catch (error) {
    console.error('Create team member error:', error)
    return NextResponse.json({ error: 'Failed to create agent' }, { status: 500 })
  }
}
