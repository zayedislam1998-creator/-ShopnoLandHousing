import nodemailer from 'nodemailer'
import { Prisma } from '@prisma/client'
import { prisma } from './prisma'
import { getServerConfigRow, openSecretString, sealSecretString } from './server-config'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export type SmtpAdminSettings = {
  enabled: boolean
  host: string
  port: number
  secure: boolean
  user: string
  hasPassword: boolean
  fromEmail: string
  fromName: string
}

export class SmtpConfigError extends Error {
  constructor(message: string, readonly status = 400) {
    super(message)
  }
}

export async function getSmtpAdminSettings(): Promise<SmtpAdminSettings> {
  const row = await getServerConfigRow()
  return {
    enabled: Boolean(row?.smtpEnabled),
    host: row?.smtpHost ?? '',
    port: row?.smtpPort ?? 587,
    secure: Boolean(row?.smtpSecure),
    user: row?.smtpUser ?? '',
    hasPassword: Boolean(row?.smtpPasswordSealed && row.smtpPasswordSealed.length > 0),
    fromEmail: row?.smtpFromEmail ?? '',
    fromName: row?.smtpFromName ?? 'Shopno Green City Ltd.',
  }
}

export async function saveSmtpAdminSettings(input: Record<string, unknown>): Promise<SmtpAdminSettings> {
  const enabled = Boolean(input.enabled)
  const host = typeof input.host === 'string' ? input.host.trim().slice(0, 255) : ''
  const rawPort = Number(input.port ?? 587)
  const port = Number.isInteger(rawPort) && rawPort >= 1 && rawPort <= 65535 ? rawPort : 587
  const secure = Boolean(input.secure)
  const user = typeof input.user === 'string' ? input.user.trim().slice(0, 255) : ''
  const fromEmail = typeof input.fromEmail === 'string' ? input.fromEmail.trim().slice(0, 254) : ''
  const fromName = typeof input.fromName === 'string' ? input.fromName.trim().slice(0, 120) : 'Shopno Green City Ltd.'
  const newPassword = typeof input.password === 'string' ? input.password : ''
  const clearPassword = input.clearPassword === true

  if (host && /[\s/\\]/.test(host)) {
    throw new SmtpConfigError('Enter a valid SMTP host name (for example smtp.gmail.com).')
  }
  if (host) {
    const h = host.toLowerCase()
    const isBlockedLocal =
      h === 'localhost' ||
      h === '::1' ||
      h.startsWith('127.') ||
      h.startsWith('169.254.') ||
      h.startsWith('10.') ||
      h.startsWith('192.168.') ||
      /^172\.(?:1[6-9]|2\d|3[0-1])\./.test(h)
    if (isBlockedLocal && process.env.NODE_ENV === 'production') {
      throw new SmtpConfigError('Private or loopback SMTP hosts are not allowed in production.')
    }
  }
  if (fromEmail && !EMAIL_RE.test(fromEmail)) {
    throw new SmtpConfigError('Enter a valid sender email address.')
  }
  if (enabled && (!host || !fromEmail)) {
    throw new SmtpConfigError('SMTP host and sender email are required when email delivery is enabled.')
  }

  let passwordData: { smtpPasswordSealed?: Uint8Array<ArrayBuffer> | null } = {}
  if (clearPassword) {
    passwordData = { smtpPasswordSealed: null }
  } else if (newPassword.length > 0) {
    const sealed = await sealSecretString(newPassword)
    if (!sealed) {
      throw new SmtpConfigError('Could not encrypt SMTP password.', 500)
    }
    passwordData = { smtpPasswordSealed: sealed }
  }

  try {
    await prisma.serverConfig.upsert({
      where: { id: 'default' },
      create: {
        id: 'default',
        smtpEnabled: enabled,
        smtpHost: host || null,
        smtpPort: port,
        smtpSecure: secure,
        smtpUser: user || null,
        smtpFromEmail: fromEmail || null,
        smtpFromName: fromName || null,
        ...passwordData,
      },
      update: {
        smtpEnabled: enabled,
        smtpHost: host || null,
        smtpPort: port,
        smtpSecure: secure,
        smtpUser: user || null,
        smtpFromEmail: fromEmail || null,
        smtpFromName: fromName || null,
        ...passwordData,
      },
    })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2021') {
      throw new SmtpConfigError('Database migration for ServerConfig is pending. Run prisma migrate deploy.', 503)
    }
    throw error
  }

  return getSmtpAdminSettings()
}

export async function isEmailDeliveryConfigured(): Promise<boolean> {
  const row = await getServerConfigRow()
  if (row?.smtpEnabled && row.smtpHost?.trim() && row.smtpFromEmail?.trim()) {
    return true
  }
  return Boolean(process.env.RESEND_API_KEY?.trim() && process.env.PASSWORD_RESET_FROM?.trim())
}

export async function sendSystemEmail(params: {
  to: string
  subject: string
  text: string
  forceConfiguredCheck?: boolean
}): Promise<void> {
  const row = await getServerConfigRow()
  const useSmtp = Boolean(
    (params.forceConfiguredCheck ? true : row?.smtpEnabled) &&
      row?.smtpHost?.trim() &&
      row?.smtpFromEmail?.trim(),
  )

  if (useSmtp && row?.smtpHost && row?.smtpFromEmail) {
    const password = await openSecretString(row.smtpPasswordSealed)
    const transporter = nodemailer.createTransport({
      host: row.smtpHost.trim(),
      port: row.smtpPort || 587,
      secure: Boolean(row.smtpSecure),
      ...(row.smtpUser?.trim()
        ? {
            auth: {
              user: row.smtpUser.trim(),
              pass: password ?? '',
            },
          }
        : {}),
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 10000,
    })

    const fromName = row.smtpFromName?.trim()
    const from = fromName ? `"${fromName.replaceAll('"', '')}" <${row.smtpFromEmail.trim()}>` : row.smtpFromEmail.trim()

    await transporter.sendMail({
      from,
      to: params.to,
      subject: params.subject,
      text: params.text,
    })
    return
  }

  const apiKey = process.env.RESEND_API_KEY?.trim()
  const sender = process.env.PASSWORD_RESET_FROM?.trim()
  if (apiKey && sender) {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: sender,
        to: [params.to],
        subject: params.subject,
        text: params.text,
      }),
      signal: AbortSignal.timeout(8000),
    })
    if (!response.ok) {
      throw new Error(`Email provider returned HTTP ${response.status}`)
    }
    return
  }

  throw new SmtpConfigError('Email delivery is not configured yet. Configure SMTP in Admin Settings.', 503)
}
