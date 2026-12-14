import { revalidatePath } from 'next/cache'
import { Prisma } from '@prisma/client'
import { getCurrentUser, isStaffRole } from './auth'
import { CACHE_TAGS, invalidateTags } from './cache-tags'
import { prisma } from './prisma'
import { sanitizeFolderName, getMediaUsageMap, syncPublicMediaAssets } from './media'
import { MediaError, memberLibrary, saveUploadedImages, siteLibrary, type Library } from './media-upload'
import { optimizeImage } from './media-optimize'

type Action = 'list' | 'upload' | 'edit' | 'delete' | 'optimize' | 'sync'
type Context = { params: Promise<{ id: string }> }
const json = (data: unknown, status = 200) => Response.json(data, {
  status, headers: { 'Cache-Control': 'private, no-store' },
})

async function list(request: Request, library: Library) {
  const params = new URL(request.url).searchParams
  const folder = params.get('folder')
  const q = params.get('q')?.trim().slice(0, 120)
  const page = Math.min(1000000, Math.max(1, parseInt(params.get('page') ?? '') || 1))
  const limit = Math.min(60, Math.max(1, parseInt(params.get('limit') ?? '') || 18))
  const where: Prisma.MediaAssetWhereInput = {
    ...library,
    ...(folder && folder !== 'all' ? { folder } : {}),
    ...(q ? { OR: ['title', 'fileName', 'altText'].map(field => ({ [field]: { contains: q, mode: 'insensitive' } })) } : {}),
  }
  const [total, rows, groups, sizes] = await Promise.all([
    prisma.mediaAsset.count({ where }),
    prisma.mediaAsset.findMany({
      where, orderBy: [{ createdAt: 'desc' }, { id: 'asc' }], skip: (page - 1) * limit, take: limit,
      include: { _count: { select: { properties: true } } },
    }),
    prisma.mediaAsset.groupBy({ by: ['folder'], where: library, _count: { _all: true }, orderBy: { folder: 'asc' } }),
    prisma.mediaAsset.aggregate({ where: { ...library, revision: { gt: 0 } }, _sum: { sizeBytes: true } }),
  ])
  const usage = library.scope === 'site' && rows.length > 0
    ? await getMediaUsageMap(new Set(rows.map((asset) => asset.url)))
    : null
  const items = rows.map(({ _count, ...asset }) => ({
    ...asset, usedIn: usage?.get(asset.url) ?? (_count.properties ? [{ module: 'Property', label: 'Linked listing' }] : []),
  }))
  return json({ items, folders: groups.map(g => ({ name: g.folder, count: g._count._all })),
    total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)), storedBytes: sizes._sum.sizeBytes ?? 0 })
}

async function handle(request: Request, scope: Library['scope'], action: Action, context?: Context) {
  const user = await getCurrentUser()
  if (!user) throw new MediaError('Please sign in.', 401)
  const current = await prisma.user.findUnique({ where: { id: user.id }, select: { role: true, isActive: true } })
  if (!current?.isActive || (scope === 'site' && !isStaffRole(current.role))) throw new MediaError('Access denied.', 403)
  const library = scope === 'site' ? siteLibrary : memberLibrary(user.id)
  if (request.headers.get('sec-fetch-site') === 'cross-site') throw new MediaError('Access denied.', 403)
  if (action === 'sync' && scope === 'site') return json(await syncPublicMediaAssets())
  if (action === 'list') return list(request, library)
  if (action === 'upload') {
    const items = await saveUploadedImages(request, library)
    return json({ items: items.map(item => ({ ...item, usedIn: [] })) }, 201)
  }
  const body = action === 'delete' ? {} : await request.json().catch(() => null)
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new MediaError('Invalid request.')
  if (action === 'optimize') return json(await optimizeImage(library, body))
  if (!context) throw new MediaError('Missing id.')
  const { id } = await context.params
  const where = { id, ...library }
  const asset = await prisma.mediaAsset.findFirst({ where, include: { _count: { select: { properties: true } } } })
  if (!asset) throw new MediaError('File not found.', 404)
  if (action === 'edit') {
    const item = await prisma.mediaAsset.update({ where, data: {
      ...(typeof body.title === 'string' ? { title: body.title.trim().slice(0, 160) } : {}),
      ...(typeof body.altText === 'string' ? { altText: body.altText.trim().slice(0, 500) } : {}),
      ...(typeof body.folder === 'string' ? { folder: sanitizeFolderName(body.folder) } : {}),
    } })
    if (scope === 'site') {
      invalidateTags(CACHE_TAGS.properties, CACHE_TAGS.gadgets, CACHE_TAGS.siteSettings)
      revalidatePath('/', 'layout')
    }
    return json({ item })
  }
  if (asset.source === 'theme') throw new MediaError('Built-in theme files are protected.', 409)
  const usedIn = scope === 'site' ? (await getMediaUsageMap(new Set([asset.url]))).get(asset.url) ?? [] : []
  if (usedIn.length || asset._count.properties) return json({ error: 'Remove this image from its linked content first.', usedIn }, 409)
  await prisma.mediaAsset.delete({ where: { ...where, revision: asset.revision } })
  return json({ deleted: true })
}

export function mediaHandler(scope: Library['scope'], action: 'list' | 'upload' | 'optimize' | 'sync'): (request: Request) => Promise<Response>
export function mediaHandler(scope: Library['scope'], action: 'edit' | 'delete'): (request: Request, context: Context) => Promise<Response>
export function mediaHandler(scope: Library['scope'], action: Action) {
  return async (request: Request, context?: Context) => {
    try {
      return await handle(request, scope, action, context)
    } catch (error) {
      if (error instanceof MediaError) return json({ error: error.message }, error.status)
      if (error instanceof Prisma.PrismaClientKnownRequestError && ['P2003', 'P2025'].includes(error.code)) {
        return json({ error: 'File is in use or has changed. Refresh and retry.' }, 409)
      }
      console.error('File Manager', action, error instanceof Error ? error.name : 'error')
      return json({ error: 'Could not complete the file operation.' }, 500)
    }
  }
}
