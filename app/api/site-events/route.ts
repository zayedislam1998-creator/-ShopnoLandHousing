import { NextRequest } from 'next/server'
import { getCurrentUser, isStaffRole } from '@/lib/auth'
import { getLiveVersions, subscribeLiveEvents, type LiveEventPayload } from '@/lib/live-events'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const scope = request.nextUrl.searchParams.get('scope') || 'public'

  let userId: string | null = null
  let staff = false
  if (scope === 'admin' || scope === 'member') {
    const user = await getCurrentUser()
    if (!user) {
      return new Response('Unauthorized', { status: 401 })
    }
    if (scope === 'admin' && !isStaffRole(user.role)) {
      return new Response('Forbidden', { status: 403 })
    }
    userId = user.id
    staff = isStaffRole(user.role)
  }

  const encoder = new TextEncoder()

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let closed = false

      const send = (chunk: string) => {
        if (closed) return
        try {
          controller.enqueue(encoder.encode(chunk))
        } catch {
          cleanup()
        }
      }

      const onEvent = (event: LiveEventPayload) => {
        if (event.type === 'content') {
          if (scope === 'public' || scope === 'member' || scope === 'admin') {
            send(`event: content\ndata: ${JSON.stringify({ at: event.at, tags: event.tags })}\n\n`)
          }
          return
        }

        if (event.type === 'notifications') {
          if (scope === 'admin' && staff) {
            if (event.staffOnly || (userId && event.recipientIds.includes(userId))) {
              send(`event: notifications\ndata: ${JSON.stringify({ at: event.at })}\n\n`)
            }
          } else if (scope === 'member' && userId && event.recipientIds.includes(userId)) {
            send(`event: notifications\ndata: ${JSON.stringify({ at: event.at })}\n\n`)
          }
        }
      }

      const unsubscribe = subscribeLiveEvents(onEvent)
      const keepalive = setInterval(() => {
        send(': keepalive\n\n')
      }, 25000)

      const cleanup = () => {
        if (closed) return
        closed = true
        clearInterval(keepalive)
        unsubscribe()
        try {
          controller.close()
        } catch {
          // Already closed
        }
      }

      request.signal.addEventListener('abort', cleanup, { once: true })

      send(': connected\n\n')
      send(`event: ready\ndata: ${JSON.stringify(getLiveVersions())}\n\n`)
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  })
}
