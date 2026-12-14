import { NextRequest, NextResponse } from 'next/server'
import { parseJsonObject, parsePositiveInt } from '@/lib/api-utils'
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
  const limit = parsePositiveInt(sp.get('limit'), 1, 100) ?? 30
  const offset = parsePositiveInt(sp.get('offset'), 0, 100000) ?? 0

  if (sp.get('sync') !== '0') {
    await syncMemberBacklog(user.id)
  }

  const result = await queryNotifications({
    recipientId: user.id,
    status,
    category,
    q,
    limit,
    offset,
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

  const parsed = await parseJsonObject(request)
  if (!parsed.ok) return parsed.response
  const body = parsed.data
  const result = await updateNotificationReadState({
    recipientId: user.id,
    id: typeof body.id === 'string' ? body.id : undefined,
    markAll: Boolean(body.markAll),
    isRead: typeof body.isRead === 'boolean' ? body.isRead : true,
  })

  return NextResponse.json(result, { headers: { 'Cache-Control': 'private, no-store' } })
}
