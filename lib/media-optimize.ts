import { revalidatePath } from 'next/cache'
import { CACHE_TAGS, invalidateTags } from './cache-tags'
import sharp from 'sharp'
import { prisma } from './prisma'
import { digest, imageLimits, MediaError, newMedia, type Library } from './media-upload'

export async function optimizeImage(library: Library, body: Record<string, unknown>) {
  const { id, action, revision, preview } = body
  if (typeof id !== 'string' || !['analyze', 'replace', 'copy'].includes(String(action))) throw new MediaError('Invalid operation.')
  const asset = await prisma.mediaAsset.findFirst({
    where: { id, ...library, source: 'upload' }, include: { content: true },
  })
  if (!asset?.content) throw new MediaError('Stored image not found.', 404)
  if (action !== 'analyze' && revision !== asset.revision) throw new MediaError('Image changed. Analyze again.', 409)
  const bytes = asset.content.bytes
  if (asset.content.sha256 !== digest(bytes)) throw new MediaError('Image verification failed.', 409)
  const image = sharp(bytes, imageLimits)
  const meta = await image.metadata()
  const { format } = meta
  if ((meta.pages ?? 1) > 1 || !['jpeg', 'png', 'webp'].includes(format) ||
      (format === 'png' && Buffer.from(bytes).includes(Buffer.from('acTL')))) {
    throw new MediaError('Only still JPEG, PNG and WebP images can be optimized.')
  }
  // Keep encoded dimensions and orientation, without carrying GPS or camera tags.
  if (meta.orientation && meta.orientation !== 1) {
    image.withExif({ IFD0: { Orientation: String(meta.orientation) } })
  }
  image.keepIccProfile()
  const result = await (format === 'jpeg' ? image.jpeg({ quality: 84, mozjpeg: true })
    : format === 'png' ? image.png({ compressionLevel: 9, adaptiveFiltering: true, palette: false })
    : image.webp({ quality: 84, effort: 5, alphaQuality: 100 })).toBuffer()
  const check = await sharp(result, imageLimits).metadata()
  if (check.format !== format || check.width !== meta.width || check.height !== meta.height ||
      (check.orientation ?? 1) !== (meta.orientation ?? 1) || (meta.hasAlpha && !check.hasAlpha)) {
    throw new MediaError('Could not preserve image properties.')
  }
  const sha256 = digest(result)
  const stats = { id, revision: asset.revision, preview: sha256, before: bytes.length,
    after: Math.min(result.length, bytes.length), format, width: meta.width, height: meta.height }
  if (action === 'analyze') return stats
  if (result.length >= bytes.length || sha256 !== preview) throw new MediaError('No savings or preview changed. Analyze again.', 409)
  if (action === 'copy') {
    const copy = await newMedia({
      ...library, title: (asset.title || 'Image') + ' (optimized)', altText: asset.altText,
      fileName: 'optimized-' + asset.fileName.slice(-128), folder: asset.folder, mimeType: asset.mimeType,
    }, result)
    return { ...stats, savedId: copy.id }
  }
  if (action !== 'replace') throw new MediaError('Invalid operation.')
  await prisma.$transaction(async tx => {
    const locked = await tx.mediaAsset.updateMany({
      where: { id, ...library, revision: asset.revision },
      data: { sizeBytes: result.length, revision: { increment: 1 } },
    })
    if (locked.count !== 1) throw new MediaError('Image changed. Analyze again.', 409)
    await tx.mediaContent.update({ where: { assetId: id }, data: { bytes: new Uint8Array(result), sha256 } })
  })
  invalidateTags(CACHE_TAGS.properties, CACHE_TAGS.gadgets, CACHE_TAGS.siteSettings)
  revalidatePath('/', 'layout')
  return { ...stats, savedId: id }
}
