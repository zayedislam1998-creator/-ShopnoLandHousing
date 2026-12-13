import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'
import { Prisma } from '@prisma/client'
import { prisma } from './prisma'
import { KYC_IMAGE_LIMIT, type KycSummary } from './kyc-shared'

const MAX_REQUEST_SIZE = 2 * KYC_IMAGE_LIMIT + 32 * 1024
const noStore = 'private, no-store'

export class KycInputError extends Error {
  constructor(message: string, readonly status = 400) { super(message) }
}

export const kycSummarySelect = {
  status: true,
  revision: true,
  submittedAt: true,
  reviews: {
    orderBy: { revision: 'desc' },
    take: 1,
    select: { reviewedAt: true, reason: true },
  },
} satisfies Prisma.KycApplicationSelect

export function kycSummary(row: Prisma.KycApplicationGetPayload<{ select: typeof kycSummarySelect }> | null): KycSummary | null {
  if (!row) return null
  const review = row.status === 'PENDING' ? undefined : row.reviews[0]
  return { status: row.status, revision: row.revision, submittedAt: row.submittedAt.toISOString(), reviewedAt: review?.reviewedAt.toISOString() ?? null, reason: review?.reason ?? null }
}

export function kycJson(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { 'Cache-Control': noStore } })
}

export function getKycEncryptionKey() {
  const value = process.env.KYC_ENCRYPTION_KEY?.trim()
  if (!value || !/^[0-9a-f]{64}$/i.test(value)) return null
  return Buffer.from(value, 'hex')
}

export function requireKycRequest(request: Request) {
  // A multipart form on another origin cannot set this header without a CORS preflight.
  if (request.headers.get('X-KYC-Request') !== '1') throw new KycInputError('Invalid verification request.', 403)
}

export function sealKycData(value: Uint8Array, key: Buffer, context: string) {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key, iv)
  cipher.setAAD(Buffer.from(context))
  const encrypted = Buffer.concat([cipher.update(value), cipher.final()])
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted])
}

export function openKycData(value: Uint8Array, key: Buffer, context: string) {
  const decipher = createDecipheriv('aes-256-gcm', key, value.subarray(0, 12))
  decipher.setAAD(Buffer.from(context))
  decipher.setAuthTag(value.subarray(12, 28))
  return Buffer.concat([decipher.update(value.subarray(28)), decipher.final()])
}

export type KycIdentity = {
  legalName: string
  dateOfBirth: string
  nidNumber: string
  division?: string
  district: string
  thana?: string
  presentAddress: string
  permanentAddress: string
  businessName?: string
  businessType?: string
  tradeLicenseNo?: string
  tinBin?: string
  businessPhone?: string
  businessAddress?: string
}

function field(form: FormData, name: string, label: string, max: number, min = 2) {
  const value = form.get(name)
  const input = typeof value === 'string' ? value.trim() : ''
  if (input.length < min || input.length > max) throw new KycInputError(`Enter a valid ${label}.`)
  return input
}

function optionalField(form: FormData, name: string, label: string, max: number) {
  const value = form.get(name)
  const input = typeof value === 'string' ? value.trim() : ''
  if (!input) return undefined
  if (input.length > max) throw new KycInputError(`${label} must be at most ${max} characters.`)
  return input
}

async function readBoundedForm(request: Request) {
  const contentType = request.headers.get('content-type') ?? ''
  if (!contentType.toLowerCase().startsWith('multipart/form-data;') || !request.body) {
    throw new KycInputError('Select both NID images and submit the form again.')
  }
  const sizeError = 'The verification upload is too large. Use images up to 3 MB each.'
  if (Number(request.headers.get('content-length')) > MAX_REQUEST_SIZE) throw new KycInputError(sizeError, 413)
  const reader = request.body.getReader()
  const chunks: Uint8Array<ArrayBuffer>[] = []
  let total = 0
  try {
    for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
      total += chunk.value.byteLength
      if (total > MAX_REQUEST_SIZE) {
        await reader.cancel().catch(() => undefined)
        throw new KycInputError(sizeError, 413)
      }
      chunks.push(chunk.value)
    }
    return await new Response(new Blob(chunks), { headers: { 'Content-Type': contentType } }).formData()
  } catch (error) {
    if (error instanceof KycInputError) throw error
    throw new KycInputError('The verification form could not be read. Please try again.')
  } finally {
    reader.releaseLock()
  }
}

const pngHeader = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])

async function readImage(form: FormData, name: string, label: string) {
  const image = form.get(name)
  if (!(image instanceof File) || image.size === 0 || image.size > KYC_IMAGE_LIMIT) {
    throw new KycInputError(`Upload the ${label} of your NID as a JPEG or PNG image up to 3 MB.`)
  }
  const bytes = Buffer.from(await image.arrayBuffer())
  const png = bytes.length >= 33 && bytes.subarray(0, 8).equals(pngHeader) && bytes.subarray(12, 16).toString() === 'IHDR'
  const jpeg = bytes.length >= 16 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
    && bytes.at(-2) === 255 && bytes.at(-1) === 217
  const mime = png ? 'image/png' : jpeg ? 'image/jpeg' : null
  if (!mime || (image.type && image.type !== mime)) throw new KycInputError(`Use a valid JPEG or PNG for the ${label} of your NID.`)
  return { bytes, mime }
}

export async function readKycSubmission(request: Request) {
  const form = await readBoundedForm(request)
  const dateOfBirth = field(form, 'dateOfBirth', 'date of birth', 10, 10)
  const date = new Date(`${dateOfBirth}T00:00:00Z`)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth) || !Number.isFinite(date.valueOf())
      || date.toISOString().slice(0, 10) !== dateOfBirth || dateOfBirth < '1900-01-01'
      || dateOfBirth >= new Date().toISOString().slice(0, 10)) {
    throw new KycInputError('Enter a valid date of birth.')
  }
  const nidNumber = field(form, 'nidNumber', 'NID number', 30).replace(/[০-৯]/g, (digit) => String(digit.charCodeAt(0) - 0x09e6))
    .replace(/[\s-]/g, '')
  if (!/^(?:\d{10}|\d{13}|\d{17})$/.test(nidNumber)) throw new KycInputError('Enter the 10-, 13-, or 17-digit NID number shown on your card.')
  const presentAddress = field(form, 'presentAddress', 'present address', 400, 5)
  const divisionId = optionalField(form, 'divisionId', 'division', 64)
  const districtId = optionalField(form, 'districtId', 'district', 64)
  const thanaId = optionalField(form, 'thanaId', 'thana', 64)

  let division: string | undefined
  let district: string
  let thana: string | undefined

  if (divisionId || districtId || thanaId) {
    if (!divisionId || !districtId || !thanaId) {
      throw new KycInputError('Select your division, district, and thana.')
    }
    const loc = await prisma.registrationThana.findFirst({
      where: { id: thanaId, districtId, district: { divisionId } },
      select: {
        name: true,
        nameBn: true,
        district: {
          select: {
            name: true,
            nameBn: true,
            division: { select: { name: true, nameBn: true } },
          },
        },
      },
    })
    if (!loc) {
      throw new KycInputError('Select a valid thana within the chosen district and division.')
    }
    division = `${loc.district.division.name} (${loc.district.division.nameBn})`
    district = `${loc.district.name} (${loc.district.nameBn})`
    thana = `${loc.name} (${loc.nameBn})`
  } else {
    division = optionalField(form, 'division', 'division', 80)
    district = field(form, 'district', 'current district', 80)
    thana = optionalField(form, 'thana', 'thana', 80)
  }

  const identity: KycIdentity = {
    legalName: field(form, 'legalName', 'full name as shown on your NID', 120),
    dateOfBirth,
    nidNumber,
    presentAddress,
    division,
    district,
    thana,
    permanentAddress: form.get('sameAddress') === 'on' ? presentAddress : field(form, 'permanentAddress', 'permanent address', 400, 5),
    businessName: optionalField(form, 'businessName', 'business name', 140),
    businessType: optionalField(form, 'businessType', 'business type', 80),
    tradeLicenseNo: optionalField(form, 'tradeLicenseNo', 'trade license number', 80),
    tinBin: optionalField(form, 'tinBin', 'TIN / BIN number', 60),
    businessPhone: optionalField(form, 'businessPhone', 'business phone', 30),
    businessAddress: optionalField(form, 'businessAddress', 'business address', 300),
  }
  if (form.get('disclosure') !== 'on') throw new KycInputError('Confirm the verification declaration before submitting.')
  const revisionValue = form.get('revision')
  const revision = typeof revisionValue === 'string' && /^\d{1,9}$/.test(revisionValue) ? Number(revisionValue) : NaN
  if (!Number.isSafeInteger(revision)) throw new KycInputError('Reload the verification form and try again.')
  const [front, back] = await Promise.all([readImage(form, 'nidFront', 'front'), readImage(form, 'nidBack', 'back')])
  if (front.bytes.equals(back.bytes)) throw new KycInputError('Use a different photo for each side of your NID.')
  return { identity, front, back, revision }
}
