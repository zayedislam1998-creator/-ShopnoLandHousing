import { prisma } from '../lib/prisma'
import { readLegacyImage } from '../lib/media-disk'
import { digest, inspectImage } from '../lib/media-upload'

async function main() {
  const apply = process.argv.includes('--apply')
  const rows = await prisma.mediaAsset.findMany({
    where: { source: 'upload', revision: 0, url: { startsWith: '/uploads/' }, content: null },
    select: { id: true, url: true, sizeBytes: true, scope: true },
  })
  let verified = 0
  for (const row of rows) {
    try {
      const bytes = await readLegacyImage(row.url)
      if (row.sizeBytes && row.sizeBytes !== bytes.length) throw Error('Size mismatch')
      const mimeType = await inspectImage(bytes, row.scope === 'site')
      if (apply) {
        await prisma.$transaction(async tx => {
          const saved = await tx.mediaAsset.update({
            where: { id: row.id, revision: 0 },
            data: { revision: 1, sizeBytes: bytes.length, mimeType, content: {
              create: { bytes: new Uint8Array(bytes), sha256: digest(bytes) },
            } },
            select: { content: { select: { bytes: true } } },
          })
          if (!saved.content || !bytes.equals(saved.content.bytes)) throw Error('Verification failed')
        })
      }
      verified++
    } catch (error) {
      console.error('Skipped', row.id, error instanceof Error ? error.message : 'Read failed')
      process.exitCode = 1
    }
  }
  console.log(apply ? 'Imported and verified' : 'Dry run, eligible', verified, 'of', rows.length)
}
main().finally(() => prisma.$disconnect())
