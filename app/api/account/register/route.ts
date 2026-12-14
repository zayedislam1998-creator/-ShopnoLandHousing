import bcrypt from 'bcryptjs'
import { NextRequest, NextResponse } from 'next/server'
import { NotificationCategory, Prisma, UserRole } from '@prisma/client'
import { parseJsonObject } from '@/lib/api-utils'
import { ensureUniqueReferralCode, REFERRAL_COOKIE_NAME } from '@/lib/commissions'
import { notifyAdmins, notifyUser } from '@/lib/notifications'
import { prisma } from '@/lib/prisma'
import { checkRateLimit, getClientIp } from '@/lib/rate-limit'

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
  const ip = getClientIp(request)
  const limit = checkRateLimit('register', ip, 10, 15 * 60_000)
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many registration attempts. Please try again later.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSec) } },
    )
  }

  const parsed = await parseJsonObject(request)
  if (!parsed.ok) return parsed.response
  const body = parsed.data

  try {
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase().slice(0, 180) : ''
    const password = typeof body.password === 'string' ? body.password : ''
    const phone = typeof body.phone === 'string' ? body.phone.trim().slice(0, 40) || null : null
    const rawFullName = typeof body.fullName === 'string' ? body.fullName.trim().slice(0, 160) : ''
    const rawFirst = typeof body.firstName === 'string' ? body.firstName.trim().slice(0, 80) : ''
    const rawLast = typeof body.lastName === 'string' ? body.lastName.trim().slice(0, 80) : ''

    const nameParts = rawFullName
      ? splitFullName(rawFullName)
      : { firstName: rawFirst, lastName: rawLast }

    if (!nameParts.firstName || (!rawFullName && !nameParts.lastName)) {
      return NextResponse.json({ error: 'First and last name are required.' }, { status: 400 })
    }
    if (!email || !EMAIL_RE.test(email)) {
      return NextResponse.json({ error: 'Please provide a valid email address.' }, { status: 400 })
    }
    if (password.length < 6 || Buffer.byteLength(password) > 72) {
      return NextResponse.json({ error: 'Password must be between 6 characters and 72 bytes.' }, { status: 400 })
    }

    const divisionId = typeof body.divisionId === 'string' ? body.divisionId : ''
    const districtId = typeof body.districtId === 'string' ? body.districtId : ''
    const thanaId = typeof body.thanaId === 'string' ? body.thanaId : ''
    if (![divisionId, districtId, thanaId].every(id => id.length > 0 && id.length <= 64)) {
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
    const passwordHash = await bcrypt.hash(password, 10)
    let user
    for (let attempt = 0; attempt < 3; attempt++) {
      const ownReferralCode = await ensureUniqueReferralCode(nameParts.firstName)
      try {
        user = await prisma.user.create({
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
        break
      } catch (err) {
        if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
          const target = Array.isArray(err.meta?.target) ? err.meta.target.join(',') : String(err.meta?.target ?? '')
          if (target.includes('referralCode') && attempt < 2) continue
          return NextResponse.json(
            { error: 'An account with this email already exists. Please sign in.' },
            { status: 409 },
          )
        }
        throw err
      }
    }
    if (!user) {
      return NextResponse.json({ error: 'Could not create account.' }, { status: 500 })
    }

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
