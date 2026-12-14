import fs from 'fs/promises'
import { authErrorStatus, requireOperationsAdmin } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import os from 'os'
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

async function getUploadSize() {
  const totals = await prisma.mediaAsset.aggregate({ where: { source: 'upload', revision: { gt: 0 } }, _sum: { sizeBytes: true } })
  return totals._sum.sizeBytes ?? 0
}

export async function GET() {
  try {
    await requireOperationsAdmin()
  } catch (error) {
    const status = authErrorStatus(error)
    return NextResponse.json({ error: status === 403 ? 'Forbidden' : 'Unauthorized' }, { status })
  }

  const mem = process.memoryUsage()
  const totalRam = os.totalmem()
  const freeRam = os.freemem()
  const usedRam = Math.max(0, totalRam - freeRam)
  const cpus = os.cpus()
  const loadAvg = os.loadavg()

  const dbStart = Date.now()
  let dbLatencyMs = 0
  let dbSizeBytes = 0
  let counts = { properties: 0, users: 0, inquiries: 0, media: 0 }

  try {
    const [sizeRows, propCount, userCount, inqCount, mediaCount] = await Promise.all([
      prisma.$queryRaw<Array<{ size: bigint | number }>>`SELECT pg_database_size(current_database()) AS size`,
      prisma.property.count(),
      prisma.user.count(),
      prisma.inquiry.count(),
      prisma.mediaAsset.count(),
    ])
    dbLatencyMs = Date.now() - dbStart
    dbSizeBytes = Number(sizeRows?.[0]?.size ?? 0)
    counts = { properties: propCount, users: userCount, inquiries: inqCount, media: mediaCount }
  } catch {
    dbLatencyMs = -1
  }

  let diskTotalBytes = 0
  let diskFreeBytes = 0
  try {
    const stat = await fs.statfs(process.cwd())
    diskTotalBytes = Number(stat.blocks) * Number(stat.bsize)
    diskFreeBytes = Number(stat.bfree) * Number(stat.bsize)
  } catch {
    // fallback if statfs unsupported
  }

  const uploadsBytes = await getUploadSize().catch(() => 0)

  return NextResponse.json({
    checkedAt: new Date().toISOString(),
    node: {
      version: process.version,
      platform: `${os.platform()} (${os.arch()})`,
      uptimeSeconds: Math.floor(process.uptime()),
      rssBytes: mem.rss,
      heapUsedBytes: mem.heapUsed,
      heapTotalBytes: mem.heapTotal,
      externalBytes: mem.external,
    },
    server: {
      hostname: os.hostname(),
      osUptimeSeconds: Math.floor(os.uptime()),
      cpuCores: cpus.length,
      cpuModel: cpus[0]?.model || 'Server CPU',
      load1m: Number(loadAvg[0]?.toFixed(2) ?? 0),
      load5m: Number(loadAvg[1]?.toFixed(2) ?? 0),
      load15m: Number(loadAvg[2]?.toFixed(2) ?? 0),
      totalRamBytes: totalRam,
      usedRamBytes: usedRam,
      freeRamBytes: freeRam,
    },
    storage: {
      diskTotalBytes,
      diskFreeBytes,
      diskUsedBytes: Math.max(0, diskTotalBytes - diskFreeBytes),
      uploadsBytes,
    },
    database: {
      latencyMs: dbLatencyMs,
      sizeBytes: dbSizeBytes,
      counts,
    },
  })
}
