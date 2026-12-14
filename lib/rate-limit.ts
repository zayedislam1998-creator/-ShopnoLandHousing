type Bucket = {
  count: number
  resetAt: number
}

const globalForRateLimit = globalThis as unknown as {
  __shopnolandRateBuckets?: Map<string, Bucket>
}

function getStore(): Map<string, Bucket> {
  if (!globalForRateLimit.__shopnolandRateBuckets) {
    globalForRateLimit.__shopnolandRateBuckets = new Map()
  }
  return globalForRateLimit.__shopnolandRateBuckets
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
  const realIp = request.headers.get('x-real-ip')?.trim()
  return forwarded || realIp || 'unknown'
}

/**
 * Simple in-memory fixed-window rate limiter for public endpoints.
 * Bounds bucket growth automatically to avoid unbounded memory usage.
 */
export function checkRateLimit(
  namespace: string,
  key: string,
  maxRequests: number,
  windowMs: number,
): { allowed: boolean; retryAfterSec: number } {
  const store = getStore()
  const now = Date.now()
  const fullKey = `${namespace}:${key}`

  if (store.size > 5000) {
    for (const [k, v] of store) {
      if (v.resetAt <= now) store.delete(k)
    }
  }

  const current = store.get(fullKey)
  if (!current || current.resetAt <= now) {
    store.set(fullKey, { count: 1, resetAt: now + windowMs })
    return { allowed: true, retryAfterSec: 0 }
  }

  if (current.count >= maxRequests) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
    }
  }

  current.count += 1
  return { allowed: true, retryAfterSec: 0 }
}
