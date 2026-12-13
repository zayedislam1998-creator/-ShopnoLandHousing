import bcrypt from 'bcryptjs'
import { NextRequest, NextResponse } from 'next/server'
import { NotificationCategory, UserRole } from '@prisma/client'
import { ensureUniqueReferralCode, REFERRAL_COOKIE_NAME } from '@/lib/commissions'
import { notifyAdmins, notifyUser } from '@/lib/notifications'
import { prisma } from '@/lib/prisma'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function splitFullName(fullName: string): { firstName: string; lastName: string } {
  const parts = fullName.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return { firstName: 'Member', lastName: '' }
  if (parts.length === 1) return { firstName: parts[0], lastName: '' }
  return {
    firstName: parts.slice(0, -1).join(' '),
    lastName: parts[parts.length - 1],
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
    const password = typeof body.password === 'string' ? body.password : ''
    const phone = typeof body.phone === 'string' ? body.phone.trim() || null : null
    const rawFullName = typeof body.fullName === 'string' ? body.fullName.trim() : ''
    const rawFirst = typeof body.firstName === 'string' ? body.firstName.trim() : ''
    const rawLast = typeof body.lastName === 'string' ? body.lastName.trim() : ''

    const nameParts = rawFullName
      ? splitFullName(rawFullName)
      : { firstName: rawFirst, lastName: rawLast }

    if (!nameParts.firstName || (!rawFullName && !nameParts.lastName)) {
      return NextResponse.json({ error: 'First and last name are required.' }, { status: 400 })
    }
    if (!email || !EMAIL_RE.test(email)) {
      return NextResponse.json({ error: 'Please provide a valid email address.' }, { status: 400 })
    }
    if (password.length < 6) {
      return NextResponse.json({ error: 'Password must be at least 6 characters.' }, { status: 400 })
    }

    const { divisionId, districtId, thanaId } = body
    if (![divisionId, districtId, thanaId].every(id => typeof id === 'string' && id.length > 0 && id.length <= 64)) {
      return NextResponse.json({ error: 'Select your division, district and thana.' }, { status: 400 })
    }
    // Public registration only permits CUSTOMER or VENDOR accounts — never ADMIN/AGENT.
    const requestedType = typeof body.accountType === 'string' ? body.accountType.toUpperCase() : 'CUSTOMER'
    const role: UserRole = requestedType === 'VENDOR' ? UserRole.VENDOR : UserRole.CUSTOMER
    const rawRefCode =
      (typeof body.referralCode === 'string' && body.referralCode.trim()) ||
      request.cookies.get(REFERRAL_COOKIE_NAME)?.value?.trim() ||
      ''

    const [location, existing, refOwner] = await Promise.all([
      prisma.registrationThana.findFirst({
        where: { id: thanaId, districtId, district: { divisionId } },
        select: { id: true },
      }),
      prisma.user.findUnique({ where: { email }, select: { id: true } }),
      rawRefCode
        ? prisma.user.findUnique({
            where: { referralCode: rawRefCode.toUpperCase() },
            select: { id: true },
          })
        : Promise.resolve(null),
    ])

    if (!location) {
      return NextResponse.json({ error: 'Select a thana within the chosen district and division.' }, { status: 400 })
    }

    if (existing) {
      return NextResponse.json(
        { error: 'An account with this email already exists. Please sign in.' },
        { status: 409 },
      )
    }

    const referredById: string | null = refOwner?.id ?? null
    const [ownReferralCode, passwordHash] = await Promise.all([
      ensureUniqueReferralCode(nameParts.firstName),
      bcrypt.hash(password, 10),
    ])
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        firstName: nameParts.firstName,
        lastName: nameParts.lastName,
        thanaId: location.id,
        phone,
        role,
        isActive: true,
        referralCode: ownReferralCode,
        referredById,
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        role: true,
        referralCode: true,
        referredById: true,
        createdAt: true,
      },
    })

    const fullName = `${user.firstName} ${user.lastName}`.trim() || user.email
    await Promise.all([
      notifyUser(user.id, {
        actorId: user.id,
        category: NotificationCategory.REGISTRATION,
        eventKey: `welcome:${user.id}`,
        title: `Welcome, ${user.firstName}!`,
        message: `Your ${user.role === 'VENDOR' ? 'Business / Vendor' : 'Customer'} account is ready.`,
        href: '/account?tab=overview',
        entityType: 'User',
        entityId: user.id,
      }),
      notifyAdmins({
        actorId: user.id,
        category: NotificationCategory.REGISTRATION,
        eventKey: `reg:${user.id}`,
        title: `New Registration: ${fullName}`,
        message: `${user.role === 'VENDOR' ? 'Owner / Vendor' : 'Buyer / Customer'} · ${user.email}`,
        href: `/admin/customers/details?id=${encodeURIComponent(user.id)}`,
        entityType: 'User',
        entityId: user.id,
      }),
    ])

    return NextResponse.json({ user }, { status: 201 })
  } catch (error) {
    console.error('Customer/vendor registration error:', error)
    return NextResponse.json({ error: 'Could not create account.' }, { status: 500 })
  }
}
