import { revalidateTag } from 'next/cache'
export { CACHE_TAGS } from './cache-query'

export function invalidateTags(...tags: string[]) {
  for (const tag of new Set(tags)) {
    revalidateTag(tag, { expire: 0 })
  }
}
