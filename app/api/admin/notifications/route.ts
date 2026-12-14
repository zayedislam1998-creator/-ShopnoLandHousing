import { NextRequest, NextResponse } from 'next/server'
import { requireAdminUser } from '@/lib/auth'
import { queryNotifications, syncAdminBacklog, updateNotificationReadState } from '@/lib/notifications'

export async function GET(request: NextRequest) {
  let user
  try {
    user = await requireAdminUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const sp = request.nextUrl.searchParams
  const isAllScope = sp.get('scope') === 'all' && user.role === 'ADMIN'
  const status = sp.get('status') === 'unread' ? 'unread' : sp.get('status') === 'read' ? 'read' : 'all'
  const category = sp.get('category')
  const actorId = sp.get('actorId')
  const q = sp.get('q')
  const limit = Number(sp.get('limit') || 40)
  const offset = Number(sp.get('offset') || 0)

  if (sp.get('sync') !== '0' && user.role === 'ADMIN') {
    await syncAdminBacklog(user.id)
  }

  const result = await queryNotifications({
    recipientId: isAllScope ? undefined : user.id,
    status,
    category,
    actorId,
    q,
    limit: Number.isFinite(limit) ? limit : 40,
    offset: Number.isFinite(offset) ? offset : 0,
  })

  return NextResponse.json(result, { headers: { 'Cache-Control': 'private, no-store' } })
}

export async function PATCH(request: NextRequest) {
  let user
  try {
    user = await requireAdminUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await request.json().catch(() => ({}))
  const allowAllOverride = Boolean(body.allRecipients) && user.role === 'ADMIN'

  const result = await updateNotificationReadState({
    recipientId: user.id,
    isAdminOverride: allowAllOverride,
    id: typeof body.id === 'string' ? body.id : undefined,
    markAll: Boolean(body.markAll),
    isRead: typeof body.isRead === 'boolean' ? body.isRead : true,
  })

  return NextResponse.json(result, { headers: { 'Cache-Control': 'private, no-store' } })
}
