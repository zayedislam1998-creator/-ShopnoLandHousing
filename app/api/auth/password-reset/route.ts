import { createHash, randomBytes } from 'node:crypto'
import bcrypt from 'bcryptjs'
import { NextResponse } from 'next/server'
import { parseJsonObject } from '@/lib/api-utils'
import { prisma } from '@/lib/prisma'
import { checkRateLimit, getClientIp } from '@/lib/rate-limit'
import { getRequestOrigin } from '@/lib/request-origin'
import { isEmailDeliveryConfigured, sendSystemEmail } from '@/lib/smtp'

const digest = (value: string) => createHash('sha256').update(value).digest('hex')
const accepted = () => NextResponse.json({ ok: true }, { status: 202 })

export async function POST(request: Request) {
  const ip = getClientIp(request)
  const limit = checkRateLimit('password-reset-req', ip, 10, 15 * 60_000)
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Please try again later.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSec) } },
    )
  }

  if (!(await isEmailDeliveryConfigured())) {
    return NextResponse.json(
      { error: 'Password reset email is not configured yet. Configure SMTP in Admin Settings.' },
      { status: 503 },
    )
  }
  const site = await getRequestOrigin(request)

  const parsed = await parseJsonObject(request)
  if (!parsed.ok) return parsed.response
  const data = parsed.data
  const email = typeof data.email === 'string' ? data.email.trim().toLowerCase() : ''
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 })
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, isActive: true, role: true },
  })
  if (!user?.isActive || (user.role !== 'ADMIN' && user.role !== 'AGENT')) return accepted()

  const now = new Date()
  const token = randomBytes(32).toString('hex')
  const tokenHash = digest(token)
  const updated = await prisma.user.updateMany({
    where: {
      id: user.id,
      OR: [{ passwordResetRequestedAt: null }, { passwordResetRequestedAt: { lt: new Date(now.getTime() - 5 * 60_000) } }],
    },
    data: {
      passwordResetHash: tokenHash,
      passwordResetRequestedAt: now,
      passwordResetExpiresAt: new Date(now.getTime() + 30 * 60_000),
    },
  })
  if (!updated.count) return accepted()

  const link = new URL('/admin/auth/reset-password', site)
  link.hash = token
  try {
    await sendSystemEmail({
      to: email,
      subject: 'Reset your Shopno Green City Ltd. staff password',
      text: 'Set a new password within 30 minutes: ' + link.href + '\n\nIf you did not request this, you can ignore this email.',
    })
  } catch {
    await prisma.user.updateMany({
      where: { id: user.id, passwordResetHash: tokenHash },
      data: { passwordResetHash: null, passwordResetExpiresAt: null },
    })
    console.error('Staff password reset email could not be sent')
  }
  return accepted()
}

export async function PATCH(request: Request) {
  const ip = getClientIp(request)
  const limit = checkRateLimit('password-reset-apply', ip, 15, 15 * 60_000)
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Please try again later.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSec) } },
    )
  }

  const parsed = await parseJsonObject(request)
  if (!parsed.ok) return parsed.response
  const data = parsed.data
  const token = typeof data.token === 'string' ? data.token : ''
  const password = typeof data.password === 'string' ? data.password : ''
  if (!/^[0-9a-f]{64}$/.test(token) || password.length < 12 || Buffer.byteLength(password) > 72) {
    return NextResponse.json({ error: 'Use a valid link and a password with at least 12 characters and at most 72 bytes.' }, { status: 400 })
  }
  const where = {
    passwordResetHash: digest(token),
    passwordResetExpiresAt: { gt: new Date() },
    isActive: true,
  }
  if (!(await prisma.user.findFirst({ where, select: { id: true } }))) {
    return NextResponse.json({ error: 'This reset link is invalid or expired.' }, { status: 400 })
  }
  const passwordHash = await bcrypt.hash(password, 10)
  const changed = await prisma.user.updateMany({
    where,
    data: { passwordHash, passwordResetAt: new Date(), passwordResetHash: null, passwordResetExpiresAt: null },
  })
  return changed.count
    ? NextResponse.json({ ok: true })
    : NextResponse.json({ error: 'This reset link is invalid or expired.' }, { status: 400 })
}
