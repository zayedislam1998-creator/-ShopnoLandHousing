import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes } from 'node:crypto'
import { Prisma } from '@prisma/client'
import { prisma } from './prisma'

const DEFAULT_ID = 'default'
const HEX_64_RE = /^[0-9a-f]{64}$/i

type CachedSecrets = {
  authSecret?: string
  kycKeyHex?: string
}

const globalForSecrets = globalThis as unknown as {
  __shopnolandServerSecrets?: CachedSecrets
}

function getSecretCache(): CachedSecrets {
  if (!globalForSecrets.__shopnolandServerSecrets) {
    globalForSecrets.__shopnolandServerSecrets = {}
  }
  return globalForSecrets.__shopnolandServerSecrets
}

function isMissingServerConfigTable(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2021'
}

function fallbackSecretFromDbUrl(purpose: string): string | undefined {
  const dbUrl = process.env.DATABASE_URL?.trim()
  if (!dbUrl) return undefined
  try {
    const parsed = new URL(dbUrl)
    if (!parsed.password) return undefined
    return createHmac('sha256', purpose).update(dbUrl).digest('hex')
  } catch {
    return undefined
  }
}

async function ensureConfigRow() {
  const existing = await prisma.serverConfig.findUnique({ where: { id: DEFAULT_ID } })
  if (existing) return existing
  try {
    return await prisma.serverConfig.create({ data: { id: DEFAULT_ID } })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      const retry = await prisma.serverConfig.findUnique({ where: { id: DEFAULT_ID } })
      if (retry) return retry
    }
    throw error
  }
}

/**
 * Resolves the NextAuth signing secret from env override or PostgreSQL ServerConfig.
 * Auto-generates and atomically persists a 256-bit secret on first boot so only DATABASE_URL is required in .env.
 */
export async function getOrCreateAuthSecret(): Promise<string | undefined> {
  const explicit = process.env.NEXTAUTH_SECRET?.trim()
  if (explicit) return explicit

  const cache = getSecretCache()
  if (cache.authSecret) return cache.authSecret

  try {
    const row = await ensureConfigRow()
    if (row.authSecret?.trim()) {
      cache.authSecret = row.authSecret.trim()
      return cache.authSecret
    }

    const candidate = randomBytes(32).toString('hex')
    await prisma.serverConfig.updateMany({
      where: { id: DEFAULT_ID, authSecret: null },
      data: { authSecret: candidate },
    })
    const refreshed = await prisma.serverConfig.findUnique({
      where: { id: DEFAULT_ID },
      select: { authSecret: true },
    })
    const resolved = refreshed?.authSecret?.trim() || candidate
    cache.authSecret = resolved
    return resolved
  } catch (error) {
    if (isMissingServerConfigTable(error)) {
      return fallbackSecretFromDbUrl('shopnoland-nextauth-session-v1')
    }
    if (process.env.NODE_ENV !== 'production') {
      return 'shopnoland-local-dev-secret'
    }
    return fallbackSecretFromDbUrl('shopnoland-nextauth-session-v1')
  }
}

/**
 * Resolves the 32-byte AES-256-GCM key used for KYC documents and sealed SMTP credentials.
 * Uses KYC_ENCRYPTION_KEY env if explicitly provided, otherwise persists a generated key in PostgreSQL.
 */
export async function getOrCreateKycEncryptionKey(): Promise<Buffer | null> {
  const explicit = process.env.KYC_ENCRYPTION_KEY?.trim()
  if (explicit && HEX_64_RE.test(explicit)) {
    return Buffer.from(explicit, 'hex')
  }

  const cache = getSecretCache()
  if (cache.kycKeyHex && HEX_64_RE.test(cache.kycKeyHex)) {
    return Buffer.from(cache.kycKeyHex, 'hex')
  }

  try {
    const row = await ensureConfigRow()
    if (row.kycEncryptionKey && HEX_64_RE.test(row.kycEncryptionKey.trim())) {
      cache.kycKeyHex = row.kycEncryptionKey.trim()
      return Buffer.from(cache.kycKeyHex, 'hex')
    }

    const candidate = randomBytes(32).toString('hex')
    await prisma.serverConfig.updateMany({
      where: { id: DEFAULT_ID, kycEncryptionKey: null },
      data: { kycEncryptionKey: candidate },
    })
    const refreshed = await prisma.serverConfig.findUnique({
      where: { id: DEFAULT_ID },
      select: { kycEncryptionKey: true },
    })
    const resolved = refreshed?.kycEncryptionKey?.trim()
    if (resolved && HEX_64_RE.test(resolved)) {
      cache.kycKeyHex = resolved
      return Buffer.from(resolved, 'hex')
    }
    return null
  } catch (error) {
    if (isMissingServerConfigTable(error)) {
      const fallback = fallbackSecretFromDbUrl('shopnoland-kyc-encryption-v1')
      return fallback && HEX_64_RE.test(fallback) ? Buffer.from(fallback, 'hex') : null
    }
    return null
  }
}

async function getSmtpSealKey(): Promise<Buffer | null> {
  const kycKey = await getOrCreateKycEncryptionKey()
  if (kycKey) return createHash('sha256').update(Buffer.concat([Buffer.from('smtp:'), kycKey])).digest()
  const authSecret = await getOrCreateAuthSecret()
  if (authSecret) return createHash('sha256').update(`smtp:${authSecret}`).digest()
  return null
}

export async function sealSecretString(value: string): Promise<Uint8Array<ArrayBuffer> | null> {
  const key = await getSmtpSealKey()
  if (!key) return null
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key, iv)
  cipher.setAAD(Buffer.from('server-config:smtp-password'))
  const encrypted = Buffer.concat([cipher.update(Buffer.from(value, 'utf8')), cipher.final()])
  const combined = Buffer.concat([iv, cipher.getAuthTag(), encrypted])
  return new Uint8Array(combined)
}

export async function openSecretString(sealed: Uint8Array | null | undefined): Promise<string | null> {
  if (!sealed || sealed.length <= 28) return null
  const key = await getSmtpSealKey()
  if (!key) return null
  try {
    const buf = Buffer.from(sealed)
    const decipher = createDecipheriv('aes-256-gcm', key, buf.subarray(0, 12))
    decipher.setAAD(Buffer.from('server-config:smtp-password'))
    decipher.setAuthTag(buf.subarray(12, 28))
    return Buffer.concat([decipher.update(buf.subarray(28)), decipher.final()]).toString('utf8')
  } catch {
    return null
  }
}

export async function getServerConfigRow() {
  try {
    return await prisma.serverConfig.findUnique({ where: { id: DEFAULT_ID } })
  } catch (error) {
    if (isMissingServerConfigTable(error)) return null
    throw error
  }
}
