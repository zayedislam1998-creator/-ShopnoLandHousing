import { Prisma } from '@prisma/client'
import fs from 'fs/promises'
import path from 'path'
import { prisma } from './prisma'

const PUBLIC_DIR = path.join(process.cwd(), 'public')
const THEME_IMG_DIR = path.join(PUBLIC_DIR, 'assets', 'img')

const ALLOWED_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg'])

const MIME_BY_EXT: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
}

export type MediaUsageRef = {
  module: 'Property' | 'Gadget' | 'SiteSettings' | 'Team' | 'Blog' | 'Testimonial' | 'Building' | 'Profile' | 'Maintenance' | 'Expense'
  label: string
}

export type MediaAssetWithUsage = {
  id: string
  title: string | null
  url: string
  fileName: string
  mimeType: string
  sizeBytes: number
  folder: string
  source: string
  altText: string | null
  createdAt: Date
  usedIn: MediaUsageRef[]
}

async function walkFiles(dir: string): Promise<string[]> {
  try {
    const entries = await fs.readdir(dir, { withFileTypes: true })
    const results: string[] = []
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name)
      if (entry.isDirectory()) {
        results.push(...(await walkFiles(fullPath)))
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase()
        if (ALLOWED_EXTENSIONS.has(ext)) {
          results.push(fullPath)
        }
      }
    }
    return results
  } catch {
    return []
  }
}

function inferFolder(fullPath: string) {
  const parts = path.relative(THEME_IMG_DIR, fullPath).split(path.sep)
  if (parts[0] === 'all-images' && parts.length >= 3) return parts[1].toLowerCase()
  return parts.length >= 2 ? parts[0].toLowerCase() : 'theme'
}

function formatTitleFromFileName(fileName: string): string {
  return path
    .basename(fileName, path.extname(fileName))
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

export async function syncPublicMediaAssets(): Promise<{ synced: number }> {
  const allEntries = await walkFiles(THEME_IMG_DIR)
  const source = 'theme'
  let synced = 0
  const existingRows = await prisma.mediaAsset.findMany({
    where: { source: 'theme' }, select: { url: true, sizeBytes: true },
  })
  const existingMap = new Map(existingRows.map((r) => [r.url, r.sizeBytes]))

  const toCreate: Array<{
    title: string
    url: string
    fileName: string
    mimeType: string
    sizeBytes: number
    folder: string
    source: string
    altText: string
  }> = []

  for (const fullPath of allEntries) {
    const relFromPublic = '/' + path.relative(PUBLIC_DIR, fullPath).replace(/\\/g, '/')
    const stat = await fs.stat(fullPath)
    const ext = path.extname(fullPath).toLowerCase()
    const fileName = path.basename(fullPath)
    const folder = inferFolder(fullPath)
    if (folder === 'icons') continue

    const existingSize = existingMap.get(relFromPublic)
    if (existingSize === undefined) {
      const title = formatTitleFromFileName(fileName)
      toCreate.push({
        title,
        url: relFromPublic,
        fileName,
        mimeType: MIME_BY_EXT[ext] ?? 'application/octet-stream',
        sizeBytes: stat.size,
        folder,
        source,
        altText: title,
      })
    } else if (existingSize === 0 && stat.size > 0) {
      await prisma.mediaAsset.update({
        where: { url: relFromPublic },
        data: { sizeBytes: stat.size, source },
      })
      synced++
    }
  }

  if (toCreate.length > 0) {
    const res = await prisma.mediaAsset.createMany({
      data: toCreate,
      skipDuplicates: true,
    })
    synced += res.count
  }

  return { synced }
}

function collectImageUrlsFromJson(value: unknown, found: Set<string>) {
  if (typeof value === 'string') {
    for (const url of value.match(/\/(?:assets|uploads)\/[a-z0-9_./-]+/gi) ?? []) found.add(url)
    return
  }
  if (Array.isArray(value)) {
    for (const item of value) collectImageUrlsFromJson(item, found)
    return
  }
  if (value && typeof value === 'object') {
    for (const val of Object.values(value)) collectImageUrlsFromJson(val, found)
  }
}

export async function getMediaUsageMap(targetUrls?: Set<string>): Promise<Map<string, MediaUsageRef[]>> {
  const usage = new Map<string, MediaUsageRef[]>()
  if (targetUrls && targetUrls.size === 0) return usage
  const addUsage = (url: string | null | undefined, ref: MediaUsageRef) => {
    if (!url || (targetUrls && !targetUrls.has(url))) return
    const list = usage.get(url) ?? []
    if (!list.some((item) => item.module === ref.module && item.label === ref.label)) {
      list.push(ref)
      usage.set(url, list)
    }
  }

  const [propertyMedia, siteSettings, gadgets, teamMembers, blogPosts, testimonials, buildings, profiles, jobs, expenses, listings] = await Promise.all([
    prisma.propertyMedia.findMany({
      ...(targetUrls ? { where: { media: { url: { in: [...targetUrls] } } } } : {}),
      include: {
        media: { select: { url: true } },
        property: { select: { title: true } },
      },
    }),
    prisma.siteSettings.findUnique({ where: { id: 'default' } }),
    prisma.pageGadget.findMany({ select: { title: true, gadgetKey: true, content: true } }),
    prisma.teamMember.findMany({
      ...(targetUrls ? { where: { photoUrl: { in: [...targetUrls] } } } : {}),
      select: { name: true, photoUrl: true },
    }),
    prisma.blogPost.findMany({ select: { title: true, coverImageUrl: true, content: true } }),
    prisma.testimonial.findMany({
      ...(targetUrls ? { where: { avatarUrl: { in: [...targetUrls] } } } : {}),
      select: { avatarUrl: true },
    }),
    prisma.building.findMany({
      ...(targetUrls ? { where: { coverImage: { in: [...targetUrls] } } } : {}),
      select: { coverImage: true },
    }),
    prisma.user.findMany({
      where: targetUrls ? { avatarUrl: { in: [...targetUrls] } } : { avatarUrl: { not: null } },
      select: { avatarUrl: true },
    }),
    prisma.maintenanceRequest.findMany({ where: { photos: { isEmpty: false } }, select: { photos: true } }),
    prisma.expense.findMany({
      where: targetUrls ? { receiptUrl: { in: [...targetUrls] } } : { receiptUrl: { not: null } },
      select: { receiptUrl: true },
    }),
    prisma.property.findMany({
      where: { OR: [{ description: { contains: '/uploads/' } }, { seoMeta: { not: Prisma.DbNull } }, { dynamicSpecs: { not: Prisma.DbNull } }] },
      select: { title: true, description: true, seoMeta: true, dynamicSpecs: true },
    }),
  ])

  for (const pm of propertyMedia) {
    addUsage(pm.media.url, { module: 'Property', label: pm.property.title })
  }

  if (siteSettings) {
    const urls = new Set<string>()
    collectImageUrlsFromJson([siteSettings.contactConfig, siteSettings.aboutConfig, siteSettings.seoMeta, siteSettings.footerText], urls)
    for (const url of urls) addUsage(url, { module: 'SiteSettings', label: 'Site configuration' })
    addUsage(siteSettings.logoUrl, { module: 'SiteSettings', label: 'Primary Logo' })
    addUsage(siteSettings.logoLightUrl, { module: 'SiteSettings', label: 'Light Logo' })
    addUsage(siteSettings.faviconUrl, { module: 'SiteSettings', label: 'Favicon' })
  }

  for (const gadget of gadgets) {
    const urls = new Set<string>()
    collectImageUrlsFromJson(gadget.content, urls)
    for (const url of urls) {
      addUsage(url, { module: 'Gadget', label: gadget.title || gadget.gadgetKey })
    }
  }

  for (const member of teamMembers) {
    addUsage(member.photoUrl, { module: 'Team', label: member.name })
  }

  for (const post of blogPosts) {
    const urls = new Set<string>()
    collectImageUrlsFromJson(post.content, urls)
    for (const url of urls) addUsage(url, { module: 'Blog', label: post.title })
    addUsage(post.coverImageUrl, { module: 'Blog', label: post.title })
  }

  for (const listing of listings) {
    const urls = new Set<string>()
    collectImageUrlsFromJson([listing.description, listing.seoMeta, listing.dynamicSpecs], urls)
    for (const url of urls) addUsage(url, { module: 'Property', label: listing.title })
  }

  for (const t of testimonials) addUsage(t.avatarUrl, { module: 'Testimonial', label: 'Avatar' })
  for (const b of buildings) addUsage(b.coverImage, { module: 'Building', label: 'Cover' })
  for (const p of profiles) addUsage(p.avatarUrl, { module: 'Profile', label: 'Avatar' })
  for (const j of jobs) for (const url of j.photos) addUsage(url, { module: 'Maintenance', label: 'Photo' })
  for (const e of expenses) addUsage(e.receiptUrl, { module: 'Expense', label: 'Receipt' })
  return usage
}

export function sanitizeFolderName(folder?: string | null): string {
  const cleaned = (folder ?? 'uploads')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return cleaned && !['all', 'member-submissions'].includes(cleaned) ? cleaned.slice(0, 64) : 'uploads'
}
