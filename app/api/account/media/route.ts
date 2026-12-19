import { mediaHandler } from '@/lib/media-api'

export const GET = (request: Request) => mediaHandler('member', 'list')(request)
export const POST = (request: Request) => mediaHandler('member', 'upload')(request)
export const DELETE = (request: Request) => mediaHandler('member', 'bulkDelete')(request)
