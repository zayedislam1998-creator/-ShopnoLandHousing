import { revalidatePath } from 'next/cache'
import { Prisma } from '@prisma/client'
import { getCurrentUser, isStaffRole } from './auth'
import { CACHE_TAGS, invalidateTags } from './cache-tags'
import { prisma } from './prisma'
import { sanitizeFolderName, getMediaUsageMap, syncPublicMediaAssets } from './media'
import { MediaError, memberLibrary, saveUploadedImages, siteLibrary, type Library } from './media-upload'
import { optimizeImage } from './media-optimize'

type Action = 'list' | 'upload' | 'edit' | 'delete' | 'bulkDelete' | 'optimize' | 'sync'
type Context = { params: Promise<{ id: string }> }
const json = (data: unknown, status = 200) => Response.json(data, {
  status, headers: { 'Cache-Control': 'private, no-store' },
})

const BD_OFFSET_MS = 6 * 60 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000

function getBdDayStartUtc(now = Date.now()): Date {
  const shifted = new Date(now + BD_OFFSET_MS)
  const dayUtc = Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate())
  return new Date(dayUtc - BD_OFFSET_MS)
}

function parseDateFilter(params: URLSearchParams): Prisma.DateTimeFilter | undefined {
  const exact = params.get('date')?.trim()
  if (exact && /^\d{4}-\d{2}-\d{2}$/.test(exact)) {
    const [y, m, d] = exact.split('-').map(Number)
    const start = new Date(Date.UTC(y, m - 1, d) - BD_OFFSET_MS)
    const end = new Date(start.getTime() + DAY_MS)
    return { gte: start, lt: end }
  }
  const preset = params.get('datePreset')
  if (preset === 'today') return { gte: getBdDayStartUtc() }
  if (preset === 'older') return { lt: getBdDayStartUtc() }
  return undefined
}

function parseOrderBy(sort: string | null): Prisma.MediaAssetOrderByWithRelationInput[] {
  switch (sort) {
    case 'oldest': return [{ createdAt: 'asc' }, { id: 'asc' }]
    case 'largest': return [{ sizeBytes: 'desc' }, { createdAt: 'desc' }]
    case 'smallest': return [{ sizeBytes: 'asc' }, { createdAt: 'desc' }]
    case 'name': return [{ fileName: 'asc' }, { id: 'asc' }]
    default: return [{ createdAt: 'desc' }, { id: 'asc' }]
  }
}

async function listDuplicates(library: Library) {
  const rows = await prisma.mediaAsset.findMany({
    where: { ...library, content: { isNot: null } },
    orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
    include: {
      content: { select: { sha256: true } },
      _count: { select: { properties: true } },
    },
  })
  const byHash = new Map<string, typeof rows>()
  for (const row of rows) {
    const hash = row.content?.sha256
    if (!hash) continue
    const list = byHash.get(hash) ?? []
    list.push(row)
    byHash.set(hash, list)
  }
  const dupEntries = Array.from(byHash.entries()).filter(([, list]) => list.length > 1)
  const urls = new Set(dupEntries.flatMap(([, list]) => list.map((a) => a.url)))
  const usage = library.scope === 'site' && urls.size > 0 ? await getMediaUsageMap(urls) : null
  let totalDuplicates = 0
  let reclaimableBytes = 0
  const groups = dupEntries.map(([sha256, list]) => {
    totalDuplicates += list.length - 1
    reclaimableBytes += list.slice(1).reduce((sum, a) => sum + a.sizeBytes, 0)
    return {
      sha256,
      sizeBytes: list[0]?.sizeBytes ?? 0,
      items: list.map(({ content: _content, _count, ...asset }) => ({
        ...asset,
        usedIn: usage?.get(asset.url) ?? (_count.properties ? [{ module: 'Property', label: 'Linked listing' }] : []),
      })),
    }
  })
  return json({ groups, totalDuplicates, reclaimableBytes })
}

async function list(request: Request, library: Library) {
  const params = new URL(request.url).searchParams
  if (params.get('duplicates') === '1') return listDuplicates(library)
  const folder = params.get('folder')
  const q = params.get('q')?.trim().slice(0, 120)
  const usageFilter = params.get('usage')
  const dateFilter = parseDateFilter(params)
  const orderBy = parseOrderBy(params.get('sort'))
  const page = Math.min(1000000, Math.max(1, parseInt(params.get('page') ?? '') || 1))
  const limit = Math.min(60, Math.max(1, parseInt(params.get('limit') ?? '') || 18))
  const where: Prisma.MediaAssetWhereInput = {
    ...library,
    ...(folder && folder !== 'all' ? { folder } : {}),
    ...(dateFilter ? { createdAt: dateFilter } : {}),
    ...(q ? { OR: ['title', 'fileName', 'altText'].map(field => ({ [field]: { contains: q, mode: 'insensitive' } })) } : {}),
  }

  const [groups, sizes] = await Promise.all([
    prisma.mediaAsset.groupBy({
      by: ['folder'],
      where: library,
      _count: { _all: true },
      _sum: { sizeBytes: true },
      orderBy: { folder: 'asc' },
    }),
    prisma.mediaAsset.aggregate({ where: { ...library, revision: { gt: 0 } }, _sum: { sizeBytes: true } }),
  ])

  const folders = groups.map((g) => ({
    name: g.folder,
    count: g._count._all,
    bytes: g._sum.sizeBytes ?? 0,
  }))

  if (usageFilter === 'used' || usageFilter === 'unused') {
    const allRows = await prisma.mediaAsset.findMany({
      where,
      orderBy,
      include: { _count: { select: { properties: true } } },
    })
    const usageMap = library.scope === 'site' && allRows.length > 0
      ? await getMediaUsageMap(new Set(allRows.map((a) => a.url)))
      : null
    const enriched = allRows.map(({ _count, ...asset }) => ({
      ...asset,
      usedIn: usageMap?.get(asset.url) ?? (_count.properties ? [{ module: 'Property', label: 'Linked listing' }] : []),
    }))
    const filtered = enriched.filter((a) => (usageFilter === 'used' ? a.usedIn.length > 0 : a.usedIn.length === 0))
    const total = filtered.length
    const start = (page - 1) * limit
    return json({
      items: filtered.slice(start, start + limit),
      folders,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      storedBytes: sizes._sum.sizeBytes ?? 0,
    })
  }

  const [total, rows] = await Promise.all([
    prisma.mediaAsset.count({ where }),
    prisma.mediaAsset.findMany({
      where,
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
      include: { _count: { select: { properties: true } } },
    }),
  ])
  const usage = library.scope === 'site' && rows.length > 0
    ? await getMediaUsageMap(new Set(rows.map((asset) => asset.url)))
    : null
  const items = rows.map(({ _count, ...asset }) => ({
    ...asset, usedIn: usage?.get(asset.url) ?? (_count.properties ? [{ module: 'Property', label: 'Linked listing' }] : []),
  }))
  return json({
    items,
    folders,
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    storedBytes: sizes._sum.sizeBytes ?? 0,
  })
}

async function handleBulkDelete(body: Record<string, unknown>, library: Library) {
  const rawIds = Array.isArray(body.ids) ? body.ids : []
  const ids = Array.from(new Set(rawIds.filter((v): v is string => typeof v === 'string' && v.trim().length > 0))).slice(0, 100)
  if (ids.length === 0) throw new MediaError('Select at least one unused file to delete.')
  const assets = await prisma.mediaAsset.findMany({
    where: { id: { in: ids }, ...library },
    include: { _count: { select: { properties: true } } },
  })
  const usage = library.scope === 'site' && assets.length > 0
    ? await getMediaUsageMap(new Set(assets.map((a) => a.url)))
    : null
  const deletedIds: string[] = []
  const skipped: Array<{ id: string; fileName: string; reason: string }> = []
  for (const asset of assets) {
    if (asset.source === 'theme') {
      skipped.push({ id: asset.id, fileName: asset.fileName, reason: 'Built-in theme file' })
      continue
    }
    const usedIn = usage?.get(asset.url) ?? []
    if (usedIn.length > 0 || asset._count.properties > 0) {
      skipped.push({ id: asset.id, fileName: asset.fileName, reason: 'Currently in use' })
      continue
    }
    const removed = await prisma.mediaAsset.deleteMany({
      where: { id: asset.id, ...library, revision: asset.revision, source: { not: 'theme' } },
    })
    if (removed.count > 0) deletedIds.push(asset.id)
    else skipped.push({ id: asset.id, fileName: asset.fileName, reason: 'File changed, retry' })
  }
  return json({ deleted: deletedIds.length, deletedIds, skipped })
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
  if (action === 'bulkDelete') return handleBulkDelete(body as Record<string, unknown>, library)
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

export function mediaHandler(scope: Library['scope'], action: 'list' | 'upload' | 'optimize' | 'sync' | 'bulkDelete'): (request: Request) => Promise<Response>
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
