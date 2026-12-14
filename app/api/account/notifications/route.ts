import { NextRequest, NextResponse } from 'next/server'
import { requireAuthUser } from '@/lib/auth'
import { queryNotifications, syncMemberBacklog, updateNotificationReadState } from '@/lib/notifications'

export async function GET(request: NextRequest) {
  let user
  try {
    user = await requireAuthUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const sp = request.nextUrl.searchParams
  const status = sp.get('status') === 'unread' ? 'unread' : sp.get('status') === 'read' ? 'read' : 'all'
  const category = sp.get('category')
  const q = sp.get('q')
  const limit = Number(sp.get('limit') || 30)
  const offset = Number(sp.get('offset') || 0)

  if (sp.get('sync') !== '0') {
    await syncMemberBacklog(user.id)
  }

  const result = await queryNotifications({
    recipientId: user.id,
    status,
    category,
    q,
    limit: Number.isFinite(limit) ? limit : 30,
    offset: Number.isFinite(offset) ? offset : 0,
  })

  return NextResponse.json(result, { headers: { 'Cache-Control': 'private, no-store' } })
}

export async function PATCH(request: NextRequest) {
  let user
  try {
    user = await requireAuthUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await request.json().catch(() => ({}))
  const result = await updateNotificationReadState({
    recipientId: user.id,
    id: typeof body.id === 'string' ? body.id : undefined,
    markAll: Boolean(body.markAll),
    isRead: typeof body.isRead === 'boolean' ? body.isRead : true,
  })

  return NextResponse.json(result, { headers: { 'Cache-Control': 'private, no-store' } })
}
