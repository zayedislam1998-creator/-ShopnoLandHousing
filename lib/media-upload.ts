import { createHash, randomUUID } from 'node:crypto'
import path from 'node:path'
import sharp from 'sharp'
import { ALL_IMAGE_MIME_TO_EXT } from './media-types'
import { sanitizeFolderName } from './media'
import { prisma } from './prisma'

export type Library = { scope: 'site'; ownerId: null } | { scope: 'member'; ownerId: string }
export const siteLibrary = { scope: 'site', ownerId: null } as const
export const memberLibrary = (ownerId: string) => ({ scope: 'member', ownerId } as const)
export const imageLimits = { limitInputPixels: 40_000_000, failOn: 'error' as const }
export const digest = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex')
const MB = 1024 * 1024

export class MediaError extends Error {
  constructor(message: string, readonly status = 400) { super(message) }
}

export async function inspectImage(bytes: Buffer, allowSvg: boolean) {
  try {
    const image = sharp(bytes, imageLimits)
    const meta = await image.metadata()
    if (!['jpeg', 'png', 'webp', 'gif'].includes(meta.format) && !(allowSvg && meta.format === 'svg')) throw Error()
    if (meta.width * meta.height * (meta.pages ?? 1) > imageLimits.limitInputPixels) throw Error()
    if (meta.format !== 'svg') await image.resize(1, 1).toBuffer()
    return meta.format === 'svg' ? 'image/svg+xml' : 'image/' + meta.format
  } catch {
    throw new MediaError('Unsupported, corrupt or oversized image. Use JPEG, PNG, WebP or GIF (up to 40 MP).')
  }
}

export function newMedia(data: Library & {
  title: string | null; altText: string | null; folder: string; mimeType: string; fileName: string
}, bytes: Buffer) {
  const fileName = randomUUID() + '-' + data.fileName
  const directory = data.scope === 'site' ? data.folder : 'member-submissions'
  return prisma.mediaAsset.create({ data: {
    ...data, fileName, url: '/uploads/' + directory + '/' + fileName,
    sizeBytes: bytes.length, source: 'upload', revision: 1,
    content: { create: { bytes: new Uint8Array(bytes), sha256: digest(bytes) } },
  } })
}

const MAX_MULTIPART_BYTES = 32 * MB

async function readBoundedMultipartForm(request: Request) {
  const contentType = request.headers.get('content-type') ?? ''
  if (!contentType.toLowerCase().startsWith('multipart/form-data;') || !request.body) {
    throw new MediaError('Expected a multipart upload.')
  }
  const rawLength = request.headers.get('content-length')
  if (rawLength !== null && Number(rawLength) > MAX_MULTIPART_BYTES) {
    throw new MediaError('Upload up to 30 MB at a time.', 413)
  }
  const reader = request.body.getReader()
  const chunks: Uint8Array<ArrayBuffer>[] = []
  let total = 0
  try {
    for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
      total += chunk.value.byteLength
      if (total > MAX_MULTIPART_BYTES) {
        await reader.cancel().catch(() => undefined)
        throw new MediaError('Upload up to 30 MB at a time.', 413)
      }
      chunks.push(chunk.value)
    }
    if (total === 0) throw new MediaError('Expected a multipart upload.')
    return await new Response(new Blob(chunks), { headers: { 'Content-Type': contentType } }).formData()
  } catch (error) {
    if (error instanceof MediaError) throw error
    throw new MediaError('Expected a multipart upload.')
  } finally {
    reader.releaseLock()
  }
}

export async function saveUploadedImages(request: Request, library: Library) {
  const staff = library.scope === 'site'
  const maxSize = staff ? 10 : 5
  const maxFiles = staff ? 18 : 6
  const form = await readBoundedMultipartForm(request)
  const files = [...form.getAll('files'), ...form.getAll('file')].filter((f): f is File => f instanceof File)
  if (!files.length || files.length > maxFiles || files.reduce((sum, f) => sum + f.size, 0) > 30 * MB) {
    throw new MediaError('Choose 1–' + maxFiles + ' images, up to 30 MB total.')
  }
  const folder = sanitizeFolderName(String(form.get('folder') || (staff ? 'uploads' : 'listings')))
  const inserts = []
  for (const file of files) {
    if (!file.size || file.size > maxSize * MB) throw new MediaError('Each image must be 1 byte to ' + maxSize + ' MB.', 413)
    const buffer = Buffer.from(await file.arrayBuffer())
    const mimeType = await inspectImage(buffer, staff)
    const ext = ALL_IMAGE_MIME_TO_EXT[mimeType]
    const suffix = path.extname(file.name)
    if ((file.type && file.type.replace(/^image\/jpg$/, 'image/jpeg') !== mimeType) ||
        (suffix && suffix.toLowerCase().replace(/^\.jpeg$/, '.jpg') !== ext)) {
      throw new MediaError('File extension or type does not match the image.')
    }
    const title = path.basename(file.name, suffix).trim().slice(0, 120) || 'Image'
    const base = title.toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '') || 'image'
    inserts.push(newMedia({ ...library, folder, title, altText: title, mimeType, fileName: base + ext }, buffer))
  }
  return prisma.$transaction(inserts)
}
