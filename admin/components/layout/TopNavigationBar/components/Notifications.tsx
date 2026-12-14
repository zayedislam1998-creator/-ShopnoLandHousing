import { queryNotifications, syncAdminBacklog } from '@/lib/notifications'
import NotificationsDropdown, { type BellNotificationItem } from './NotificationsDropdown'

const Notifications = async ({ userId, canReviewKyc }: { userId: string; canReviewKyc: boolean }) => {
  let initialItems: BellNotificationItem[] = []
  let initialUnreadCount = 0

  try {
    if (canReviewKyc) {
      await syncAdminBacklog(userId)
    }
    const { items, unreadCount } = await queryNotifications({
      recipientId: userId,
      limit: 12,
    })
    initialItems = items.map((i) => ({
      id: i.id,
      category: i.category,
      title: i.title,
      message: i.message,
      href: i.href,
      isRead: i.isRead,
      createdAt: i.createdAt,
    }))
    initialUnreadCount = unreadCount
  } catch {
    // Fallback to empty bell state
  }

  return (
    <NotificationsDropdown
      key={`${initialUnreadCount}:${initialItems[0]?.id ?? 'none'}`}
      initialItems={initialItems}
      initialUnreadCount={initialUnreadCount}
    />
  )
}

export default Notifications
