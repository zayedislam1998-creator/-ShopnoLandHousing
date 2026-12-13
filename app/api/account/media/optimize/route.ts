import { mediaHandler } from '@/lib/media-api'

export const POST = (request: Request) => mediaHandler('member', 'optimize')(request)
