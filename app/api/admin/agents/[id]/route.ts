import { revalidatePath } from 'next/cache'
import { NextRequest, NextResponse } from 'next/server'
import { authErrorStatus, requireAdminUser, requireOperationsAdmin } from '@/lib/auth'
import { isPlainObject, parseFiniteNumber, parseJsonObject, prismaErrorResponse } from '@/lib/api-utils'
import { CACHE_TAGS, invalidateTags } from '@/lib/cache-tags'
import { sanitizeSafeHref } from '@/lib/safe-url'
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
    await requireOperationsAdmin()
  } catch (error) {
    const status = authErrorStatus(error)
    return NextResponse.json({ error: status === 403 ? 'Administrator access required.' : 'Unauthorized' }, { status })
  }

  const parsed = await parseJsonObject(request)
  if (!parsed.ok) return parsed.response
  const body = parsed.data

  const { id } = await context.params
  const socialLinks = isPlainObject(body.socialLinks)
    ? Object.fromEntries(
        Object.entries(body.socialLinks)
          .filter(([, v]) => typeof v === 'string' && v.trim())
          .map(([k, v]) => [k, sanitizeSafeHref(v, '')])
          .filter(([, v]) => Boolean(v)),
      )
    : undefined

  try {
    const item = await prisma.teamMember.update({
      where: { id },
      data: {
        ...(typeof body.name === 'string' && body.name.trim() ? { name: body.name.trim().slice(0, 120) } : {}),
        ...(typeof body.designation === 'string' && body.designation.trim()
          ? { designation: body.designation.trim().slice(0, 120) }
          : {}),
        ...(body.phone !== undefined ? { phone: typeof body.phone === 'string' ? body.phone.trim().slice(0, 40) || null : null } : {}),
        ...(body.email !== undefined ? { email: typeof body.email === 'string' ? body.email.trim().slice(0, 180) || null : null } : {}),
        ...(body.photoUrl !== undefined
          ? { photoUrl: typeof body.photoUrl === 'string' ? sanitizeSafeHref(body.photoUrl, '') || null : null }
          : {}),
        ...(body.bio !== undefined ? { bio: typeof body.bio === 'string' ? body.bio.trim().slice(0, 2000) || null : null } : {}),
        ...(body.experience !== undefined ? { experience: Math.max(0, Math.round(parseFiniteNumber(body.experience) ?? 0)) } : {}),
        ...(socialLinks !== undefined ? { socialLinks } : {}),
        ...(typeof body.isActive === 'boolean' ? { isActive: body.isActive } : {}),
        ...(parseFiniteNumber(body.sortOrder) !== null ? { sortOrder: Math.round(parseFiniteNumber(body.sortOrder)!) } : {}),
      },
    })

    invalidateTags(CACHE_TAGS.team, CACHE_TAGS.properties)
    revalidatePath('/')
    revalidatePath('/team')
    revalidatePath('/about-us')
    revalidatePath('/properties')
    return NextResponse.json({ item })
  } catch (error) {
    return (
      prismaErrorResponse(error, 'Failed to update agent', 'Agent not found') ??
      NextResponse.json({ error: 'Failed to update agent' }, { status: 500 })
    )
  }
}

export async function DELETE(_request: NextRequest, context: RouteContext) {
  try {
    await requireOperationsAdmin()
  } catch (error) {
    const status = authErrorStatus(error)
    return NextResponse.json({ error: status === 403 ? 'Administrator access required.' : 'Unauthorized' }, { status })
  }

  const { id } = await context.params
  try {
    await prisma.teamMember.delete({ where: { id } })
  } catch (error) {
    return (
      prismaErrorResponse(error, 'Failed to delete agent', 'Agent not found') ??
      NextResponse.json({ error: 'Failed to delete agent' }, { status: 500 })
    )
  }
  invalidateTags(CACHE_TAGS.team, CACHE_TAGS.properties)
  revalidatePath('/')
  revalidatePath('/team')
  revalidatePath('/about-us')
  revalidatePath('/properties')
  return NextResponse.json({ deleted: true })
}
