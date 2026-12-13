import { revalidatePath } from 'next/cache'
import { NextRequest, NextResponse } from 'next/server'
import { requireAdminUser } from '@/lib/auth'
import { CACHE_TAGS, invalidateTags } from '@/lib/cache-tags'
import { prisma } from '@/lib/prisma'

type RouteContext = { params: Promise<{ id: string }> }

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    await requireAdminUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await context.params
  const item = await prisma.teamMember.findUnique({ where: { id } })
  if (!item) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json({ item })
}

export async function PUT(request: NextRequest, context: RouteContext) {
  try {
    await requireAdminUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await context.params
  const body = await request.json()

  const item = await prisma.teamMember.update({
    where: { id },
    data: {
      ...(typeof body.name === 'string' && body.name.trim() ? { name: body.name.trim() } : {}),
      ...(typeof body.designation === 'string' && body.designation.trim()
        ? { designation: body.designation.trim() }
        : {}),
      ...(body.phone !== undefined ? { phone: typeof body.phone === 'string' ? body.phone.trim() || null : null } : {}),
      ...(body.email !== undefined ? { email: typeof body.email === 'string' ? body.email.trim() || null : null } : {}),
      ...(body.photoUrl !== undefined
        ? { photoUrl: typeof body.photoUrl === 'string' ? body.photoUrl.trim() || null : null }
        : {}),
      ...(body.bio !== undefined ? { bio: typeof body.bio === 'string' ? body.bio.trim() || null : null } : {}),
      ...(body.experience !== undefined ? { experience: Math.max(0, Number(body.experience) || 0) } : {}),
      ...(body.socialLinks !== undefined ? { socialLinks: body.socialLinks } : {}),
      ...(typeof body.isActive === 'boolean' ? { isActive: body.isActive } : {}),
      ...(typeof body.sortOrder === 'number' ? { sortOrder: body.sortOrder } : {}),
    },
  })

  invalidateTags(CACHE_TAGS.team)
  revalidatePath('/')
  revalidatePath('/team')
  revalidatePath('/about-us')
  return NextResponse.json({ item })
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    await requireAdminUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await context.params
  await prisma.teamMember.delete({ where: { id } })
  invalidateTags(CACHE_TAGS.team)
  revalidatePath('/')
  revalidatePath('/team')
  revalidatePath('/about-us')
  return NextResponse.json({ deleted: true })
}
