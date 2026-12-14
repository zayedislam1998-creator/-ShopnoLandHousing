const ALLOWED_PROTOCOLS = new Set(['http:', 'https:', 'mailto:', 'tel:'])

/**
 * Sanitizes navigation, CTA, and social hrefs to prevent javascript:/data: XSS schemes.
 */
export function sanitizeSafeHref(value: unknown, fallback = '#'): string {
  if (typeof value !== 'string') return fallback
  const trimmed = value.trim()
  if (!trimmed || trimmed.length > 2048 || /[\x00-\x1f\x7f]/.test(trimmed)) return fallback
  if (trimmed === '#' || (trimmed.startsWith('#') && !/[\s<>"'`]/.test(trimmed))) return trimmed
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed

  try {
    const parsed = new URL(trimmed)
    if (ALLOWED_PROTOCOLS.has(parsed.protocol.toLowerCase())) {
      return trimmed
    }
  } catch {
    // Reject relative/malformed schemes that aren't explicit /paths or #anchors
  }
  return fallback
}
