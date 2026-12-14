'use client'

import { Bell, Check, CheckCheck, ExternalLink, Search } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'

export type MemberNotifItem = {
  id: string
  category: string
  title: string
  message: string
  href: string | null
  isRead: boolean
  readAt: string | null
  createdAt: string
}

const CATEGORIES = ['ALL', 'REGISTRATION', 'ORDER', 'INQUIRY', 'KYC', 'LISTING', 'DEAL'] as const

const CAT_BADGE: Record<string, string> = {
  REGISTRATION: 'bg-success-subtle text-success border-success-subtle',
  ORDER: 'bg-warning-subtle text-dark border-warning-subtle',
  INQUIRY: 'bg-primary-subtle text-primary border-primary-subtle',
  KYC: 'bg-info-subtle text-dark border-info-subtle',
  LISTING: 'bg-warning-subtle text-dark border-warning-subtle',
  DEAL: 'bg-success-subtle text-success border-success-subtle',
  SYSTEM: 'bg-light text-dark border',
}

export default function MemberNotificationsTab({
  onUnreadCountChange,
  onNavigateTab,
}: {
  onUnreadCountChange: (count: number) => void
  onNavigateTab?: (tab: string) => void
}) {
  const [status, setStatus] = useState<'all' | 'unread' | 'read'>('all')
  const [category, setCategory] = useState<string>('ALL')
  const [searchInput, setSearchInput] = useState('')
  const [q, setQ] = useState('')
  const [items, setItems] = useState<MemberNotifItem[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [reload, setReload] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    const load = async () => {
      try {
        const params = new URLSearchParams({ status, category, limit: '50' })
        if (q.trim()) params.set('q', q.trim())
        const res = await fetch(`/api/account/notifications?${params.toString()}`, {
          signal: controller.signal,
          cache: 'no-store',
        })
        if (!res.ok) throw new Error('Failed')
        const data = await res.json()
        if (!controller.signal.aborted) {
          setItems(data.items ?? [])
          setTotalCount(data.totalCount ?? 0)
          const nextUnread = data.unreadCount ?? 0
          setUnreadCount(nextUnread)
          onUnreadCountChange(nextUnread)
        }
      } catch {
        // Ignore abort/transient failures
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    void load()
    return () => controller.abort()
  }, [status, category, q, reload, onUnreadCountChange])

  useEffect(() => {
    if (typeof EventSource === 'undefined') return
    const sse = new EventSource('/api/site-events?scope=member')
    sse.addEventListener('notifications', () => setReload((v) => v + 1))
    return () => sse.close()
  }, [])

  const toggleRead = async (item: MemberNotifItem) => {
    const nextRead = !item.isRead
    setItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, isRead: nextRead } : x)))
    const optimisticUnread = Math.max(0, unreadCount + (nextRead ? -1 : 1))
    setUnreadCount(optimisticUnread)
    onUnreadCountChange(optimisticUnread)

    const res = await fetch('/api/account/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: item.id, isRead: nextRead }),
    })
    if (res.ok) {
      const data = await res.json()
      if (typeof data.unreadCount === 'number') {
        setUnreadCount(data.unreadCount)
        onUnreadCountChange(data.unreadCount)
      }
    }
  }

  const markAllRead = async () => {
    if (unreadCount === 0) return
    setItems((prev) => prev.map((x) => ({ ...x, isRead: true })))
    setUnreadCount(0)
    onUnreadCountChange(0)
    await fetch('/api/account/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ markAll: true, isRead: true }),
    })
  }

  const handleOpen = (item: MemberNotifItem) => {
    if (!item.isRead) void toggleRead(item)
    if (item.href?.startsWith('/account?tab=') && onNavigateTab) {
      const targetTab = item.href.split('tab=')[1]?.split('&')[0]
      if (targetTab) onNavigateTab(targetTab)
    }
  }

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h2 className="h5 fw-bold mb-0 d-flex align-items-center gap-2">
            <Bell size={18} />
            Notifications &amp; My Activity History
          </h2>
          <p className="text-muted small mb-0">
            Seen alerts stay saved here for your records ({totalCount} total · {unreadCount} unread).
          </p>
        </div>
        {unreadCount > 0 ? (
          <button
            type="button"
            className="btn btn-sm btn-outline-success d-inline-flex align-items-center gap-1"
            onClick={markAllRead}
          >
            <CheckCheck size={15} />
            <span>Mark All Seen</span>
          </button>
        ) : null}
      </div>

      <div className="p-3 rounded-3 bg-light border mb-3">
        <div className="row g-2 align-items-center">
          <div className="col-md-4 d-flex gap-1 flex-wrap">
            {(['all', 'unread', 'read'] as const).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setLoading(true)
                  setStatus(key)
                }}
                className={`btn btn-sm ${status === key ? 'btn-dark' : 'btn-white bg-white border'}`}
              >
                {key === 'all' ? 'All' : key === 'unread' ? `Unread (${unreadCount})` : 'Seen'}
              </button>
            ))}
          </div>
          <div className="col-md-3">
            <select
              className="form-select form-select-sm"
              value={category}
              onChange={(e) => {
                setLoading(true)
                setCategory(e.target.value)
              }}
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'ALL' ? 'All Types' : cat}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-5">
            <form
              className="d-flex gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                setLoading(true)
                setQ(searchInput)
              }}
            >
              <div className="input-group input-group-sm">
                <span className="input-group-text bg-white">
                  <Search size={13} />
                </span>
                <input
                  type="search"
                  className="form-control"
                  placeholder="Search notifications..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                />
              </div>
              <button type="submit" className="btn btn-sm btn-primary">
                Filter
              </button>
            </form>
          </div>
        </div>
      </div>

      {loading ? (
        <p className="text-muted small py-3">Loading your activity history...</p>
      ) : items.length === 0 ? (
        <div className="text-center py-5 border rounded-3 bg-light-subtle">
          <Bell size={30} className="text-muted mb-2" />
          <p className="fw-semibold mb-1">No notifications found</p>
          <p className="text-muted small mb-0">Try changing your filter or explore our catalog.</p>
        </div>
      ) : (
        <div className="d-flex flex-column gap-2">
          {items.map((item) => (
            <div
              key={item.id}
              className={`border rounded-3 p-3 d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-2 ${
                item.isRead ? 'bg-white' : 'bg-warning-subtle border-warning'
              }`}
            >
              <div className="min-w-0">
                <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                  {!item.isRead ? (
                    <span className="badge text-bg-danger rounded-pill" style={{ fontSize: 10 }}>
                      NEW
                    </span>
                  ) : (
                    <span className="badge text-bg-light border text-muted rounded-pill" style={{ fontSize: 10 }}>
                      Seen
                    </span>
                  )}
                  <span className={`badge border ${CAT_BADGE[item.category] ?? CAT_BADGE.SYSTEM}`} style={{ fontSize: 10.5 }}>
                    {item.category}
                  </span>
                  <span className="small text-muted">
                    {new Date(item.createdAt).toLocaleString('en-BD', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })}
                  </span>
                </div>
                <div className="fw-bold text-dark small">{item.title}</div>
                <div className="small text-muted">{item.message}</div>
              </div>

              <div className="d-flex align-items-center gap-2 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => void toggleRead(item)}
                  className="btn btn-sm btn-light border d-inline-flex align-items-center gap-1"
                >
                  <Check size={14} />
                  <span>{item.isRead ? 'Mark Unread' : 'Mark Seen'}</span>
                </button>
                {item.href ? (
                  item.href.startsWith('/account?tab=') && onNavigateTab ? (
                    <button
                      type="button"
                      onClick={() => handleOpen(item)}
                      className="btn btn-sm btn-outline-primary d-inline-flex align-items-center gap-1"
                    >
                      <span>Open</span>
                      <ExternalLink size={13} />
                    </button>
                  ) : (
                    <Link
                      href={item.href}
                      onClick={() => {
                        if (!item.isRead) void toggleRead(item)
                      }}
                      className="btn btn-sm btn-outline-primary d-inline-flex align-items-center gap-1"
                    >
                      <span>Open</span>
                      <ExternalLink size={13} />
                    </Link>
                  )
                ) : null}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
