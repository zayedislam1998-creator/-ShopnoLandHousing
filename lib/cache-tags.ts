import { revalidateTag } from 'next/cache'
export { CACHE_TAGS } from './cache-query'

export function invalidateTags(...tags: string[]) {
  const unique = [...new Set(tags)]
  for (const tag of unique) {
    revalidateTag(tag, { expire: 0 })
  }
}
