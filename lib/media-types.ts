export const RASTER_MIME_TO_EXT: Record<string, string> = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/webp': '.webp',
  'image/gif': '.gif',
}

export const ALL_IMAGE_MIME_TO_EXT: Record<string, string> = {
  ...RASTER_MIME_TO_EXT,
  'image/svg+xml': '.svg',
}

export function formatBytes(bytes: number): string {
  if (!bytes) return '0 B'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1).replace(/\.0$/, '')} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2).replace(/\.00$/, '')} MB`
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b)
}

export function formatAspectRatio(w: number, h: number): string {
  if (!w || !h) return '—'
  const d = gcd(Math.round(w), Math.round(h))
  const rw = Math.round(w) / d
  const rh = Math.round(h) / d
  if (rw > 30 || rh > 30) {
    return `${(w / h).toFixed(2)}:1`
  }
  return `${rw}:${rh}`
}
