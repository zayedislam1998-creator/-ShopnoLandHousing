import { randomBytes } from 'node:crypto'
import bcrypt from 'bcryptjs'
import { UserRole } from '@prisma/client'
import { NextRequest, NextResponse } from 'next/server'
import { requireAdminUser } from '@/lib/auth'
import { ensureUniqueReferralCode, validateReferralParent } from '@/lib/commissions'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    await requireAdminUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const q = searchParams.get('q')?.trim()
  const roleParam = searchParams.get('role')?.trim().toUpperCase()

  const roleFilter =
    roleParam === 'VENDOR'
      ? { role: UserRole.VENDOR }
      : roleParam === 'CUSTOMER'
        ? { role: UserRole.CUSTOMER }
        : { role: { in: [UserRole.CUSTOMER, UserRole.VENDOR] } }

  const where = {
    ...roleFilter,
    ...(q
      ? {
          OR: [
            { firstName: { contains: q, mode: 'insensitive' as const } },
            { lastName: { contains: q, mode: 'insensitive' as const } },
            { email: { contains: q, mode: 'insensitive' as const } },
            { phone: { contains: q, mode: 'insensitive' as const } },
            { referralCode: { contains: q, mode: 'insensitive' as const } },
          ],
        }
      : {}),
  }

  const users = await prisma.user.findMany({
    where,
    orderBy: { createdAt: 'desc' },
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
        select: { id: true, firstName: true, lastName: true, referralCode: true },
      },
      createdAt: true,
      _count: {
        select: {
          inquiries: true,
          favorites: true,
          submittedProperties: true,
          dealsAsBuyer: true,
          referrals: true,
        },
      },
    },
  })

  return NextResponse.json({ items: users, total: users.length })
}

export async function POST(request: NextRequest) {
  try {
    await requireAdminUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const firstName = typeof body.firstName === 'string' ? body.firstName.trim() : ''
    const lastName = typeof body.lastName === 'string' ? body.lastName.trim() : ''
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
    const phone = typeof body.phone === 'string' ? body.phone.trim() || null : null
    const password =
      typeof body.password === 'string' && body.password.trim().length >= 8
        ? body.password.trim()
        : randomBytes(16).toString('base64url')
    const role = body.role === 'VENDOR' ? UserRole.VENDOR : UserRole.CUSTOMER

    if (!firstName || !email) {
      return NextResponse.json({ error: 'First name and email are required.' }, { status: 400 })
    }

    const exists = await prisma.user.findUnique({ where: { email }, select: { id: true } })
    if (exists) {
      return NextResponse.json({ error: 'A user with this email already exists.' }, { status: 409 })
    }

    const referredById = await validateReferralParent(
      null,
      typeof body.referredById === 'string' && body.referredById.trim() ? body.referredById.trim() : null,
    )

    const referralCode = await ensureUniqueReferralCode(firstName)
    const passwordHash = await bcrypt.hash(password, 10)

    const created = await prisma.user.create({
      data: {
        firstName,
        lastName,
        email,
        phone,
        role,
        passwordHash,
        referralCode,
        referredById,
        isActive: true,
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
        createdAt: true,
      },
    })

    return NextResponse.json({ item: created }, { status: 201 })
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Failed to create customer'
    return NextResponse.json({ error: msg }, { status: 400 })
  }
}
