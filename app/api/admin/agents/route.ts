import { revalidatePath } from 'next/cache'
import { NextRequest, NextResponse } from 'next/server'
import { requireAdminUser } from '@/lib/auth'
import { CACHE_TAGS, invalidateTags } from '@/lib/cache-tags'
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
  })

  return NextResponse.json({ items })
}

export async function POST(request: NextRequest) {
  try {
    await requireAdminUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const name = typeof body.name === 'string' ? body.name.trim() : ''
    const designation = typeof body.designation === 'string' ? body.designation.trim() : ''

    if (!name || !designation) {
      return NextResponse.json({ error: 'Name and designation are required' }, { status: 400 })
    }

    const created = await prisma.teamMember.create({
      data: {
        name,
        designation,
        phone: typeof body.phone === 'string' ? body.phone.trim() || null : null,
        email: typeof body.email === 'string' ? body.email.trim() || null : null,
        photoUrl: typeof body.photoUrl === 'string' ? body.photoUrl.trim() || null : null,
        bio: typeof body.bio === 'string' ? body.bio.trim() || null : null,
        experience: Math.max(0, Number(body.experience ?? 0) || 0),
        socialLinks: body.socialLinks ?? undefined,
        isActive: body.isActive !== false,
        sortOrder: Number(body.sortOrder ?? 0) || 0,
      },
    })

    invalidateTags(CACHE_TAGS.team)
    revalidatePath('/')
    revalidatePath('/team')
    revalidatePath('/about-us')

    return NextResponse.json({ item: created }, { status: 201 })
  } catch (error) {
    console.error('Create team member error:', error)
    return NextResponse.json({ error: 'Failed to create agent' }, { status: 500 })
  }
}
