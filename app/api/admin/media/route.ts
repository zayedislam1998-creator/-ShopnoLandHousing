import { mediaHandler } from '@/lib/media-api'

export const GET = (request: Request) => mediaHandler('site', 'list')(request)
export const POST = (request: Request) =>
  mediaHandler('site', new URL(request.url).searchParams.get('sync') === '1' ? 'sync' : 'upload')(request)
export const DELETE = (request: Request) => mediaHandler('site', 'bulkDelete')(request)
