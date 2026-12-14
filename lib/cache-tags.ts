import { revalidateTag } from 'next/cache'
import { publishLiveEvent } from './live-events'
export { CACHE_TAGS } from './cache-query'

export function invalidateTags(...tags: string[]) {
  const unique = [...new Set(tags)]
  for (const tag of unique) {
    revalidateTag(tag, { expire: 0 })
  }
  void publishLiveEvent({ type: 'content', tags: unique })
}
