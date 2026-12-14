import { UserRole } from '@prisma/client'
import { NextRequest, NextResponse } from 'next/server'
import { authErrorStatus, requireAdminUser, requireOperationsAdmin } from '@/lib/auth'
import { parseJsonObject, prismaErrorResponse } from '@/lib/api-utils'
import { validateReferralParent } from '@/lib/commissions'
import { prisma } from '@/lib/prisma'

type RouteContext = {
  params: Promise<{ id: string }>
}

export async function GET(_request: NextRequest, context: RouteContext) {
  let staff
  try {
    staff = await requireAdminUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id } = await context.params
  const user = await prisma.user.findFirst({
    where: { id, role: { in: [UserRole.CUSTOMER, UserRole.VENDOR] } },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      phone: true,
      avatarUrl: true,
      role: true,
      isActive: true,
      referralCode: true,
      referredById: true,
      referredBy: {
        select: { id: true, firstName: true, lastName: true, email: true, referralCode: true },
      },
      createdAt: true,
      inquiries: {
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: { property: { select: { id: true, title: true, slug: true } } },
      },
      ...(staff.role === 'ADMIN'
        ? {
            dealsAsBuyer: {
              orderBy: { createdAt: 'desc' },
              include: { property: { select: { id: true, title: true } } },
            },
          }
        : {}),
      referrals: {
        select: { id: true, firstName: true, lastName: true, email: true, role: true, createdAt: true },
      },
    },
  })

  if (!user) {
    return NextResponse.json({ error: 'Customer not found' }, { status: 404 })
  }

  return NextResponse.json({ item: user })
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  let staff
  try {
    staff = await requireAdminUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const parsed = await parseJsonObject(request)
  if (!parsed.ok) return parsed.response
  const body = parsed.data

  if (
    staff.role !== 'ADMIN' &&
    (body.isActive !== undefined || body.role !== undefined || body.referredById !== undefined)
  ) {
    return NextResponse.json(
      { error: 'Only administrators can change customer status, role, or referral attribution.' },
      { status: 403 },
    )
  }

  const { id } = await context.params
  const existing = await prisma.user.findUnique({ where: { id } })
  if (!existing || !['CUSTOMER', 'VENDOR'].includes(existing.role)) {
    return NextResponse.json({ error: 'User not found' }, { status: 404 })
  }

  try {
    const referredById =
      body.referredById !== undefined
        ? await validateReferralParent(
            id,
            typeof body.referredById === 'string' && body.referredById.trim() ? body.referredById.trim() : null,
          )
        : undefined

    const updated = await prisma.user.update({
      where: { id },
      data: {
        ...(typeof body.firstName === 'string' && body.firstName.trim() ? { firstName: body.firstName.trim().slice(0, 80) } : {}),
        ...(typeof body.lastName === 'string' ? { lastName: body.lastName.trim().slice(0, 80) } : {}),
        ...(body.phone !== undefined ? { phone: typeof body.phone === 'string' ? body.phone.trim().slice(0, 40) || null : null } : {}),
        ...(typeof body.isActive === 'boolean' ? { isActive: body.isActive } : {}),
        ...(body.role === 'VENDOR' || body.role === 'CUSTOMER' ? { role: body.role as UserRole } : {}),
        ...(referredById !== undefined ? { referredById } : {}),
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        role: true,
        isActive: true,
        referralCode: true,
        referredById: true,
      },
    })

    return NextResponse.json({ item: updated })
  } catch (error) {
    const mapped = prismaErrorResponse(error, 'Could not update customer', 'Customer not found')
    if (mapped) return mapped
    const msg = error instanceof Error ? error.message : 'Could not update customer'
    return NextResponse.json({ error: msg }, { status: 400 })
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
  const existing = await prisma.user.findUnique({ where: { id }, select: { role: true } })
  if (!existing || !['CUSTOMER', 'VENDOR'].includes(existing.role)) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  await prisma.user.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
