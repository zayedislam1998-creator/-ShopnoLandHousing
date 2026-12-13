import { mediaHandler } from '@/lib/media-api'

export const PATCH = mediaHandler('site', 'edit')
export const DELETE = mediaHandler('site', 'delete')
