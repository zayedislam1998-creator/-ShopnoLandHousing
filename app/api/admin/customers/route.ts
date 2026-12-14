import { randomBytes } from 'node:crypto'
import bcrypt from 'bcryptjs'
import { UserRole } from '@prisma/client'
import { NextRequest, NextResponse } from 'next/server'
import { requireAdminUser } from '@/lib/auth'
import { parseJsonObject, prismaErrorResponse } from '@/lib/api-utils'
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
    take: 200,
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
  let staff
  try {
    staff = await requireAdminUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const parsed = await parseJsonObject(request)
  if (!parsed.ok) return parsed.response
  const body = parsed.data

  if (staff.role !== 'ADMIN' && body.referredById !== undefined && body.referredById !== null && String(body.referredById).trim() !== '') {
    return NextResponse.json({ error: 'Only administrators can assign referral attribution.' }, { status: 403 })
  }

  try {
    const firstName = typeof body.firstName === 'string' ? body.firstName.trim().slice(0, 80) : ''
    const lastName = typeof body.lastName === 'string' ? body.lastName.trim().slice(0, 80) : ''
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase().slice(0, 180) : ''
    const phone = typeof body.phone === 'string' ? body.phone.trim().slice(0, 40) || null : null
    const rawPassword = typeof body.password === 'string' ? body.password.trim() : ''
    if (rawPassword && Buffer.byteLength(rawPassword) > 72) {
      return NextResponse.json({ error: 'Password must be at most 72 bytes.' }, { status: 400 })
    }
    const password = rawPassword.length >= 8 ? rawPassword : randomBytes(16).toString('base64url')
    const role = body.role === 'VENDOR' ? UserRole.VENDOR : UserRole.CUSTOMER

    if (!firstName || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'First name and valid email are required.' }, { status: 400 })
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
    const mapped = prismaErrorResponse(error, 'Failed to create customer', 'Customer not found', 'A user with this email already exists.')
    if (mapped) return mapped
    const msg = error instanceof Error ? error.message : 'Failed to create customer'
    return NextResponse.json({ error: msg }, { status: 400 })
  }
}
