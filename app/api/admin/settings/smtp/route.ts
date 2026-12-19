import { NextRequest, NextResponse } from 'next/server'
import { authErrorStatus, requireOperationsAdmin } from '@/lib/auth'
import { parseJsonObject } from '@/lib/api-utils'
import { getSmtpAdminSettings, saveSmtpAdminSettings, sendSystemEmail, SmtpConfigError } from '@/lib/smtp'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const noStore = { 'Cache-Control': 'private, no-store' }

export async function GET() {
  try {
    await requireOperationsAdmin()
  } catch (error) {
    const status = authErrorStatus(error)
    return NextResponse.json({ error: status === 403 ? 'Administrator access required.' : 'Unauthorized' }, { status, headers: noStore })
  }

  const smtp = await getSmtpAdminSettings()
  return NextResponse.json({ smtp }, { headers: noStore })
}

export async function PUT(request: NextRequest) {
  try {
    await requireOperationsAdmin()
  } catch (error) {
    const status = authErrorStatus(error)
    return NextResponse.json({ error: status === 403 ? 'Administrator access required.' : 'Unauthorized' }, { status, headers: noStore })
  }

  const parsed = await parseJsonObject(request)
  if (!parsed.ok) return parsed.response

  try {
    const smtp = await saveSmtpAdminSettings(parsed.data)
    return NextResponse.json({ smtp }, { headers: noStore })
  } catch (error) {
    if (error instanceof SmtpConfigError) {
      return NextResponse.json({ error: error.message }, { status: error.status, headers: noStore })
    }
    console.error('Failed to save SMTP settings:', error)
    return NextResponse.json({ error: 'Could not save SMTP settings.' }, { status: 500, headers: noStore })
  }
}

export async function POST(request: NextRequest) {
  let admin
  try {
    admin = await requireOperationsAdmin()
  } catch (error) {
    const status = authErrorStatus(error)
    return NextResponse.json({ error: status === 403 ? 'Administrator access required.' : 'Unauthorized' }, { status, headers: noStore })
  }

  const body = await request.json().catch(() => null)
  const recipient = typeof body?.to === 'string' && body.to.trim() ? body.to.trim().slice(0, 254) : admin.email
  if (!EMAIL_RE.test(recipient)) {
    return NextResponse.json({ error: 'Enter a valid test recipient email address.' }, { status: 400, headers: noStore })
  }

  try {
    await sendSystemEmail({
      to: recipient,
      subject: 'Shopno Green City Ltd. — SMTP Test Email',
      text: `This test email confirms your Shopno Green City Ltd. SMTP configuration is working (${new Date().toISOString()}).`,
      forceConfiguredCheck: true,
    })
    return NextResponse.json({ ok: true, to: recipient }, { headers: noStore })
  } catch (error) {
    if (error instanceof SmtpConfigError) {
      return NextResponse.json({ error: error.message }, { status: error.status, headers: noStore })
    }
    console.error('SMTP test email failed:', error instanceof Error ? error.message : 'unknown error')
    return NextResponse.json(
      { error: 'SMTP test failed. Verify host, port, SSL/TLS mode, and credentials.' },
      { status: 502, headers: noStore },
    )
  }
}
