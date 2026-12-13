import { mediaHandler } from '@/lib/media-api'

export const PATCH = mediaHandler('member', 'edit')
export const DELETE = mediaHandler('member', 'delete')
