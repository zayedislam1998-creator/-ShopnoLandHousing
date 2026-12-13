import type { Metadata } from 'next'
import { requirePanelUser } from '@/lib/panel-user'
import NotificationsCenterClient from './NotificationsCenterClient'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Activity & Notifications' }

export default async function AdminNotificationsPage() {
  const user = await requirePanelUser()
  return <NotificationsCenterClient isAdmin={user.role === 'ADMIN'} />
}
