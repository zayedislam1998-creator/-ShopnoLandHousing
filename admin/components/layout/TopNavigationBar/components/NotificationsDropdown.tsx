'use client'

import { NOTIFICATIONS_CHANNEL, NOTIFICATIONS_STORAGE_KEY } from '@/components/common/ContentUpdateListener'
import IconifyIcon from '@admin/components/wrappers/IconifyIcon'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Col, Dropdown, DropdownMenu, DropdownToggle, Row } from 'react-bootstrap'

export type BellNotificationItem = {
  id: string
  category: string
  title: string
  message: string
  href: string | null
  isRead: boolean
  createdAt: string
}

const CATEGORY_META: Record<string, { icon: string; color: string }> = {
  REGISTRATION: { icon: 'ri:user-add-line', color: 'success' },
  ORDER: { icon: 'ri:shopping-bag-3-line', color: 'warning' },
  INQUIRY: { icon: 'ri:discuss-line', color: 'primary' },
  KYC: { icon: 'ri:shield-user-line', color: 'info' },
  LISTING: { icon: 'ri:home-4-line', color: 'warning' },
  REVIEW: { icon: 'ri:star-line', color: 'secondary' },
  DEAL: { icon: 'ri:hand-coin-line', color: 'success' },
  SYSTEM: { icon: 'ri:notification-3-line', color: 'dark' },
}

export default function NotificationsDropdown({
  initialItems,
  initialUnreadCount,
}: {
  initialItems: BellNotificationItem[]
  initialUnreadCount: number
}) {
  const pathname = usePathname()
  const mountedPath = useRef<string | null>(null)
  const knownNotificationVersion = useRef<number | null>(null)
  const [items, setItems] = useState<BellNotificationItem[]>(initialItems)
  const [unreadCount, setUnreadCount] = useState<number>(initialUnreadCount)
  const [filter, setFilter] = useState<'all' | 'unread' | 'read'>('all')
  const [busy, setBusy] = useState(false)

  const refreshNotifications = useCallback(async (sync = true) => {
    try {
      const res = await fetch(`/api/admin/notifications?limit=12${sync ? '' : '&sync=0'}`, {
        cache: 'no-store',
      })
      if (!res.ok) return
      const data = await res.json()
      if (Array.isArray(data.items)) {
        setItems(data.items)
      }
      if (typeof data.unreadCount === 'number') {
        setUnreadCount(data.unreadCount)
      }
    } catch {
      // Keep current bell state on transient error
    }
  }, [])

  useEffect(() => {
    if (mountedPath.current === null) {
      mountedPath.current = pathname
      return
    }
    if (mountedPath.current === pathname) return
    mountedPath.current = pathname
    void refreshNotifications(false)
  }, [pathname, refreshNotifications])

  useEffect(() => {
    const syncAll = () => {
      void refreshNotifications(true)
      window.dispatchEvent(new CustomEvent('shopnoland:admin-notifications-sync'))
    }

    const onStorage = (event: StorageEvent) => {
      if (event.key === NOTIFICATIONS_STORAGE_KEY) {
        syncAll()
      }
    }
    window.addEventListener('storage', onStorage)

    let channel: BroadcastChannel | null = null
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel(NOTIFICATIONS_CHANNEL)
      channel.onmessage = () => {
        syncAll()
      }
    }

    let sse: EventSource | null = null
    if (typeof EventSource !== 'undefined') {
      sse = new EventSource('/api/site-events?scope=admin')
      sse.addEventListener('ready', (event) => {
        try {
          const data = JSON.parse((event as MessageEvent).data) as { notificationVersion?: number }
          if (typeof data.notificationVersion === 'number') {
            if (
              knownNotificationVersion.current !== null &&
              data.notificationVersion > knownNotificationVersion.current
            ) {
              syncAll()
            }
            knownNotificationVersion.current = data.notificationVersion
          }
        } catch {
          // Ignore malformed ready payload
        }
      })
      sse.addEventListener('notifications', (event) => {
        try {
          const data = JSON.parse((event as MessageEvent).data) as { at?: number }
          if (typeof data.at === 'number') {
            knownNotificationVersion.current = Math.max(knownNotificationVersion.current ?? 0, data.at)
          }
        } catch {
          // Ignore malformed payload
        }
        syncAll()
      })
    }

    return () => {
      window.removeEventListener('storage', onStorage)
      channel?.close()
      sse?.close()
    }
  }, [refreshNotifications])

  const markRead = async (id: string) => {
    const target = items.find((i) => i.id === id)
    if (!target || target.isRead) return

    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, isRead: true } : item)))
    setUnreadCount((c) => Math.max(0, c - 1))

    try {
      const res = await fetch('/api/admin/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, isRead: true }),
      })
      if (res.ok) {
        const data = await res.json()
        if (typeof data.unreadCount === 'number') setUnreadCount(data.unreadCount)
      }
    } catch {
      // Optimistic state already updated
    }
  }

  const markAllRead = async () => {
    if (busy || unreadCount === 0) return
    setBusy(true)
    setItems((prev) => prev.map((item) => ({ ...item, isRead: true })))
    setUnreadCount(0)
    try {
      await fetch('/api/admin/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ markAll: true, isRead: true }),
      })
    } finally {
      setBusy(false)
    }
  }

  const visibleItems = items.filter((item) => {
    if (filter === 'unread') return !item.isRead
    if (filter === 'read') return item.isRead
    return true
  })

  return (
    <Dropdown
      className="topbar-item"
      onToggle={(isOpen) => {
        if (isOpen) {
          void refreshNotifications(true)
        }
      }}
    >
      <DropdownToggle
        as="a"
        type="button"
        className="topbar-button position-relative content-none"
        id="page-header-notifications-dropdown"
        data-bs-toggle="dropdown"
        aria-haspopup="true"
        aria-expanded="false"
      >
        <IconifyIcon icon="ri:notification-3-line" className="fs-24 align-middle" />
        {unreadCount > 0 ? (
          <span className="position-absolute topbar-badge fs-10 translate-middle badge bg-danger rounded-pill">
            {unreadCount}
            <span className="visually-hidden">unread notifications</span>
          </span>
        ) : null}
      </DropdownToggle>

      <DropdownMenu className="py-0 dropdown-lg dropdown-menu-end" aria-labelledby="page-header-notifications-dropdown">
        <div className="p-3 border-bottom">
          <Row className="align-items-center mb-2">
            <Col>
              <h6 className="m-0 fs-15 fw-semibold">
                Notifications {unreadCount > 0 ? `(${unreadCount} unread)` : ''}
              </h6>
            </Col>
            <Col xs="auto">
              {unreadCount > 0 ? (
                <button
                  type="button"
                  className="btn btn-link btn-sm p-0 text-decoration-underline fs-12"
                  onClick={markAllRead}
                  disabled={busy}
                >
                  Mark all read
                </button>
              ) : (
                <span className="badge bg-success-subtle text-success fs-11">All caught up</span>
              )}
            </Col>
          </Row>
          <div className="d-flex gap-1">
            {(['all', 'unread', 'read'] as const).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`btn btn-xs px-2 py-0 fs-11 rounded-pill ${
                  filter === key ? 'btn-dark' : 'btn-light border text-muted'
                }`}
              >
                {key === 'all' ? 'All' : key === 'unread' ? 'Unread' : 'Seen'}
              </button>
            ))}
          </div>
        </div>

        <div style={{ maxHeight: 310, overflowY: 'auto' }}>
          {visibleItems.length === 0 ? (
            <div className="text-center py-4 px-3 text-muted fs-13">
              {filter === 'unread'
                ? 'No unread alerts. Switch to All or Seen to view history.'
                : 'No notifications recorded yet.'}
            </div>
          ) : (
            visibleItems.map((item) => {
              const meta = CATEGORY_META[item.category] ?? CATEGORY_META.SYSTEM
              const dateLabel = new Date(item.createdAt).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
              })
              return (
                <Link
                  key={item.id}
                  href={item.href || '/admin/notifications'}
                  prefetch={false}
                  onClick={() => void markRead(item.id)}
                  className={`dropdown-item py-2 px-3 border-bottom text-wrap ${
                    item.isRead ? 'opacity-75' : 'bg-light'
                  }`}
                >
                  <div className="d-flex align-items-start gap-2">
                    <div
                      className={`avatar-sm rounded-circle bg-${meta.color}-subtle text-${meta.color} d-flex align-items-center justify-content-center flex-shrink-0`}
                    >
                      <IconifyIcon icon={meta.icon} className="fs-18" />
                    </div>
                    <div className="flex-grow-1 min-w-0">
                      <div className="d-flex justify-content-between align-items-center gap-2">
                        <p className="mb-0 fw-semibold text-dark fs-13 text-truncate">
                          {!item.isRead ? (
                            <span
                              className="d-inline-block rounded-circle bg-danger me-1"
                              style={{ width: 7, height: 7, verticalAlign: 'middle' }}
                            />
                          ) : null}
                          {item.title}
                        </p>
                        <span className="text-muted fs-11 flex-shrink-0">{dateLabel}</span>
                      </div>
                      <p className="mb-0 text-muted fs-12 text-wrap">{item.message}</p>
                    </div>
                  </div>
                </Link>
              )
            })
          )}
        </div>

        <div className="text-center py-2 border-top d-flex justify-content-center gap-2 px-2">
          <Link href="/admin/notifications" prefetch={false} className="btn btn-primary btn-sm w-100">
            View All Activity &amp; Filters
          </Link>
        </div>
      </DropdownMenu>
    </Dropdown>
  )
}
