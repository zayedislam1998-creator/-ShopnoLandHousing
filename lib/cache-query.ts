import { unstable_cache } from 'next/cache'

export const CACHE_TAGS = {
  siteSettings: 'site-settings',
  gadgets: 'gadgets',
  properties: 'properties',
  posts: 'posts',
  team: 'team',
  testimonials: 'testimonials',
  reviews: 'reviews',
} as const

// Scope Next.js Data Cache keys by PostgreSQL schema so isolated test schemas never collide.
const cacheScope = (() => {
  try {
    return new URL(process.env.DATABASE_URL ?? '').searchParams.get('schema') || 'public'
  } catch {
    return 'public'
  }
})()

export function cachedQuery<Args extends unknown[], Result>(
  fn: (...args: Args) => Promise<Result>,
  keyParts: string[],
  tags: string[],
  revalidate: number | false = 3600,
) {
  return unstable_cache(fn, [cacheScope, ...keyParts], { tags, revalidate })
}
