import { mediaHandler } from '@/lib/media-api'

export const POST = (request: Request) => mediaHandler('site', 'optimize')(request)
