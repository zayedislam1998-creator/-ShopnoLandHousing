import bcrypt from 'bcryptjs'
import { UserRole } from '@prisma/client'
import { NextRequest, NextResponse } from 'next/server'
import { parseJsonObject } from '@/lib/api-utils'
import { isStaffRole, requireAuthUser } from '@/lib/auth'
import { ensureUserHasReferralCode } from '@/lib/commissions'
import { prisma } from '@/lib/prisma'

export async function GET() {
  let sessionUser
  try {
    sessionUser = await requireAuthUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const user = await prisma.user.findUnique({
    where: { id: sessionUser.id },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      phone: true,
      avatarUrl: true,
      role: true,
      referralCode: true,
      createdAt: true,
    },
  })

  if (!user) {
    return NextResponse.json({ error: 'User not found' }, { status: 404 })
  }

  const referralCode = user.referralCode || (await ensureUserHasReferralCode(user.id))

  const [favoritesCount, inquiriesCount, listingsCount, liveListingsCount, referralsCount, commissionSums] = await Promise.all([
    prisma.favorite.count({ where: { userId: user.id } }),
    prisma.inquiry.count({
      where: {
        userId: user.id,
        createdAt: { gte: user.createdAt },
      },
    }),
    prisma.property.count({ where: { submittedById: user.id } }),
    prisma.property.count({ where: { submittedById: user.id, isPublished: true } }),
    prisma.user.count({ where: { referredById: user.id } }),
    prisma.commissionLedger.groupBy({
      by: ['status'],
      where: { beneficiaryUserId: user.id, status: { not: 'VOIDED' } },
      _sum: { netAmount: true },
    }),
  ])

  const sumByStatus = new Map(commissionSums.map((row) => [row.status, row._sum.netAmount ?? 0]))
  const commissionPending = sumByStatus.get('PENDING') ?? 0
  const commissionApproved = sumByStatus.get('APPROVED') ?? 0
  const commissionPaid = sumByStatus.get('PAID') ?? 0

  return NextResponse.json({
    user: { ...user, referralCode },
    stats: {
      favoritesCount,
      inquiriesCount,
      listingsCount,
      liveListingsCount,
      pendingListingsCount: Math.max(0, listingsCount - liveListingsCount),
      referralsCount,
      commissionPending,
      commissionApproved,
      commissionPaid,
    },
  })
}

export async function PATCH(request: NextRequest) {
  let sessionUser
  try {
    sessionUser = await requireAuthUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const parsed = await parseJsonObject(request)
  if (!parsed.ok) return parsed.response
  const body = parsed.data

  try {
    const current = await prisma.user.findUnique({ where: { id: sessionUser.id } })
    if (!current) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    const fullName = typeof body.fullName === 'string' ? body.fullName.trim().slice(0, 160) : ''
    let firstName = typeof body.firstName === 'string' ? body.firstName.trim().slice(0, 80) : current.firstName
    let lastName = typeof body.lastName === 'string' ? body.lastName.trim().slice(0, 80) : current.lastName
    if (fullName) {
      const parts = fullName.split(/\s+/).filter(Boolean)
      firstName = parts.length > 1 ? parts.slice(0, -1).join(' ').slice(0, 80) : (parts[0] || firstName).slice(0, 80)
      lastName = parts.length > 1 ? parts[parts.length - 1].slice(0, 80) : ''
    }

    if (!firstName) {
      return NextResponse.json({ error: 'Name cannot be empty.' }, { status: 400 })
    }

    let nextPasswordHash: string | undefined
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : ''
    const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : ''
    if (newPassword) {
      if (newPassword.length < 6 || Buffer.byteLength(newPassword) > 72) {
        return NextResponse.json({ error: 'New password must be between 6 characters and 72 bytes.' }, { status: 400 })
      }
      if (!currentPassword) {
        return NextResponse.json({ error: 'Please enter your current password to change password.' }, { status: 400 })
      }
      const valid = await bcrypt.compare(currentPassword, current.passwordHash)
      if (!valid) {
        return NextResponse.json({ error: 'Current password is incorrect.' }, { status: 400 })
      }
      nextPasswordHash = await bcrypt.hash(newPassword, 10)
    }

    // Non-staff users can toggle cleanly between CUSTOMER and VENDOR; never promote to ADMIN/AGENT.
    let nextRole: UserRole | undefined
    if (typeof body.accountType === 'string' && !isStaffRole(current.role)) {
      const requested = body.accountType.toUpperCase()
      if (requested === 'VENDOR') nextRole = UserRole.VENDOR
      else if (requested === 'CUSTOMER') nextRole = UserRole.CUSTOMER
    }

    const updated = await prisma.user.update({
      where: { id: current.id },
      data: {
        firstName,
        lastName,
        ...(body.phone !== undefined ? { phone: typeof body.phone === 'string' ? body.phone.trim().slice(0, 40) || null : null } : {}),
        ...(nextRole ? { role: nextRole } : {}),
        ...(nextPasswordHash ? { passwordHash: nextPasswordHash, passwordResetAt: new Date() } : {}),
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        avatarUrl: true,
        role: true,
        referralCode: true,
        createdAt: true,
      },
    })

    return NextResponse.json({ user: updated })
  } catch (error) {
    console.error('Update profile error:', error)
    return NextResponse.json({ error: 'Could not update profile.' }, { status: 500 })
  }
}
