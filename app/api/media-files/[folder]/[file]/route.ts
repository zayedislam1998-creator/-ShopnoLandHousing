import { getCurrentUser, isStaffRole } from '@/lib/auth'
import { readLegacyImage } from '@/lib/media-disk'
import { ALL_IMAGE_MIME_TO_EXT } from '@/lib/media-types'
import { prisma } from '@/lib/prisma'

function missing() {
  return new Response(null, { status: 404, headers: { 'Cache-Control': 'private, no-store' } })
}

export async function GET(request: Request, { params }: { params: Promise<{ folder: string; file: string }> }) {
  const { folder, file } = await params
  if (!/^[a-z0-9_-]+$/i.test(folder) || !/^[a-z0-9_.-]+$/i.test(file)) return missing()
  const url = '/uploads/' + folder + '/' + file
  const asset = await prisma.mediaAsset.findUnique({ where: { url }, select: {
    id: true, source: true, scope: true, ownerId: true, mimeType: true, revision: true,
  } })
  if (!asset || asset.source !== 'upload' || !Object.hasOwn(ALL_IMAGE_MIME_TO_EXT, asset.mimeType)) return missing()

  const site = asset.scope === 'site'
  if (!site) {
    const user = await getCurrentUser()
    const current = user && await prisma.user.findUnique({ where: { id: user.id }, select: { role: true, isActive: true } })
    if (!current?.isActive || user?.id !== asset.ownerId) {
      const review = current?.isActive && isStaffRole(current.role)
      const allowed = await prisma.propertyMedia.findFirst({
        where: { mediaId: asset.id, ...(review ? {} : { property: { isPublished: true } }) }, select: { id: true },
      })
      if (!allowed) return missing()
    }
  }
  const versionParam = new URL(request.url).searchParams.get('v')
  const isVersionedSiteAsset = Boolean(site && asset.revision && versionParam === String(asset.revision))
  const headers = new Headers({
    'Content-Type': asset.mimeType, 'X-Content-Type-Options': 'nosniff',
    'Cache-Control': isVersionedSiteAsset
      ? 'public, max-age=31536000, immutable'
      : site
        ? 'public, no-cache'
        : 'private, no-store',
  })
  if (!site) headers.set('Vary', 'Cookie')
  if (asset.mimeType === 'image/svg+xml') headers.set('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; sandbox")
  const etag = '"' + asset.id + '-' + asset.revision + '"'
  if (site && asset.revision) {
    headers.set('ETag', etag)
    const ifNoneMatch = request.headers.get('if-none-match')
    if (ifNoneMatch) {
      const candidates = ifNoneMatch.split(',').map((tag) => tag.trim().replace(/^W\//i, ''))
      if (candidates.includes(etag) || candidates.includes('*')) {
        return new Response(null, { status: 304, headers })
      }
    }
  }
  const bytes = asset.revision
    ? (await prisma.mediaContent.findUnique({ where: { assetId: asset.id }, select: { bytes: true } }))?.bytes
    : await readLegacyImage(url).catch(() => null)
  if (!bytes) return missing()
  headers.set('Content-Length', String(bytes.length))
  return new Response(new Uint8Array(bytes), { headers })
}
