'use client'

import { notifyAdminNotificationsUpdated } from '@/components/common/ContentUpdateListener'
import PageTitle from '@admin/components/PageTitle'
import IconifyIcon from '@admin/components/wrappers/IconifyIcon'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Badge, Card, CardBody, CardHeader } from 'react-bootstrap'

type AdminNotifItem = {
  id: string
  category: string
  title: string
  message: string
  href: string | null
  entityType: string | null
  entityId: string | null
  isRead: boolean
  readAt: string | null
  createdAt: string
  actor: { id: string; name: string; email: string; role: string } | null
  recipient: { id: string; name: string; role: string }
}

const CATEGORIES = ['ALL', 'REGISTRATION', 'ORDER', 'INQUIRY', 'KYC', 'LISTING', 'REVIEW', 'DEAL', 'SYSTEM'] as const

const CATEGORY_BADGE: Record<string, string> = {
  REGISTRATION: 'success',
  ORDER: 'warning',
  INQUIRY: 'primary',
  KYC: 'info',
  LISTING: 'warning',
  REVIEW: 'secondary',
  DEAL: 'success',
  SYSTEM: 'dark',
}

export default function NotificationsCenterClient({ isAdmin }: { isAdmin: boolean }) {
  const [scope, setScope] = useState<'mine' | 'all'>(isAdmin ? 'mine' : 'mine')
  const [status, setStatus] = useState<'all' | 'unread' | 'read'>('all')
  const [category, setCategory] = useState<string>('ALL')
  const [q, setQ] = useState('')
  const [searchInput, setSearchInput] = useState('')

  const [items, setItems] = useState<AdminNotifItem[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [reload, setReload] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    const load = async () => {
      try {
        const params = new URLSearchParams({
          scope,
          status,
          category,
          limit: '60',
        })
        if (q.trim()) params.set('q', q.trim())
        const res = await fetch(`/api/admin/notifications?${params.toString()}`, {
          signal: controller.signal,
          cache: 'no-store',
        })
        if (!res.ok) throw new Error('Failed to load')
        const data = await res.json()
        if (!controller.signal.aborted) {
          setItems(data.items ?? [])
          setTotalCount(data.totalCount ?? 0)
          setUnreadCount(data.unreadCount ?? 0)
        }
      } catch {
        // Keep current view on abort/error
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    void load()
    return () => controller.abort()
  }, [scope, status, category, q, reload])

  useEffect(() => {
    const onLiveSync = () => setReload((v) => v + 1)
    window.addEventListener('shopnoland:admin-notifications-sync', onLiveSync)
    return () => window.removeEventListener('shopnoland:admin-notifications-sync', onLiveSync)
  }, [])

  const toggleRead = async (item: AdminNotifItem) => {
    const nextRead = !item.isRead
    setItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, isRead: nextRead } : x)))
    setUnreadCount((c) => Math.max(0, c + (nextRead ? -1 : 1)))

    const res = await fetch('/api/admin/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: item.id, isRead: nextRead, allRecipients: scope === 'all' }),
    })
    if (res.ok) {
      const data = await res.json()
      if (typeof data.unreadCount === 'number' && scope === 'mine') {
        setUnreadCount(data.unreadCount)
      }
      notifyAdminNotificationsUpdated()
    }
  }

  const markAllRead = async () => {
    setItems((prev) => prev.map((x) => ({ ...x, isRead: true })))
    setUnreadCount(0)
    await fetch('/api/admin/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ markAll: true, isRead: true, allRecipients: scope === 'all' }),
    })
    notifyAdminNotificationsUpdated()
    setReload((v) => v + 1)
  }

  return (
    <>
      <PageTitle title="Activity & Notifications" subName="Administration" />

      <Card className="mb-3">
        <CardBody>
          <div className="row g-3 align-items-end">
            {isAdmin ? (
              <div className="col-md-3">
                <label className="form-label small fw-semibold mb-1">Visibility Scope</label>
                <div className="btn-group w-100" role="group">
                  <button
                    type="button"
                    className={`btn btn-sm ${scope === 'mine' ? 'btn-dark' : 'btn-outline-secondary'}`}
                    onClick={() => {
                      setLoading(true)
                      setScope('mine')
                    }}
                  >
                    My Alerts
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${scope === 'all' ? 'btn-dark' : 'btn-outline-secondary'}`}
                    onClick={() => {
                      setLoading(true)
                      setScope('all')
                    }}
                  >
                    All Platform Activity
                  </button>
                </div>
              </div>
            ) : null}

            <div className="col-md-2">
              <label className="form-label small fw-semibold mb-1">Read Status</label>
              <select
                className="form-select form-select-sm"
                value={status}
                onChange={(e) => {
                  setLoading(true)
                  setStatus(e.target.value as 'all' | 'unread' | 'read')
                }}
              >
                <option value="all">All ({totalCount})</option>
                <option value="unread">Unread</option>
                <option value="read">Seen / Read</option>
              </select>
            </div>

            <div className="col-md-3">
              <label className="form-label small fw-semibold mb-1">Category</label>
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
                    {cat === 'ALL' ? 'All Categories' : cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-md-4">
              <label className="form-label small fw-semibold mb-1">Search User / Event</label>
              <form
                className="d-flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault()
                  setLoading(true)
                  setQ(searchInput)
                }}
              >
                <input
                  type="search"
                  className="form-control form-control-sm"
                  placeholder="Name, email, title..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                />
                <button type="submit" className="btn btn-sm btn-primary">
                  Filter
                </button>
              </form>
            </div>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader className="d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div>
            <h5 className="card-title mb-0">
              {scope === 'all' ? 'All Members & Admin Activity History' : 'Notification Inbox & History'}
            </h5>
            <small className="text-muted">
              Showing {items.length} of {totalCount} records · Unread: {unreadCount} (Seen items remain stored for auditing)
            </small>
          </div>
          <div className="d-flex gap-2">
            {unreadCount > 0 ? (
              <button type="button" className="btn btn-sm btn-outline-success" onClick={markAllRead}>
                Mark All Seen
              </button>
            ) : null}
            <button
              type="button"
              className="btn btn-sm btn-light border"
              onClick={() => {
                setLoading(true)
                setReload((v) => v + 1)
              }}
            >
              Refresh
            </button>
          </div>
        </CardHeader>

        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th>Status</th>
                <th>Category</th>
                <th>Event / Details</th>
                <th>User / Actor</th>
                {scope === 'all' ? <th>Recipient</th> : null}
                <th>Time</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={scope === 'all' ? 7 : 6} className="text-center py-4 text-muted">
                    Loading notifications &amp; activity...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={scope === 'all' ? 7 : 6} className="text-center py-4 text-muted">
                    No activity matches the selected filters.
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id} className={item.isRead ? '' : 'table-warning'}>
                    <td>
                      <Badge bg={item.isRead ? 'secondary' : 'danger'}>
                        {item.isRead ? 'Seen' : 'Unread'}
                      </Badge>
                    </td>
                    <td>
                      <Badge bg={CATEGORY_BADGE[item.category] ?? 'dark'}>{item.category}</Badge>
                    </td>
                    <td>
                      <div className="fw-semibold text-dark">{item.title}</div>
                      <div className="small text-muted">{item.message}</div>
                    </td>
                    <td>
                      {item.actor ? (
                        <div>
                          <div className="small fw-semibold">{item.actor.name}</div>
                          <div className="fs-11 text-muted">
                            {item.actor.email} ({item.actor.role})
                          </div>
                        </div>
                      ) : (
                        <span className="small text-muted">System / Guest</span>
                      )}
                    </td>
                    {scope === 'all' ? (
                      <td>
                        <div className="small">{item.recipient.name}</div>
                        <div className="fs-11 text-muted">{item.recipient.role}</div>
                      </td>
                    ) : null}
                    <td className="small text-muted text-nowrap">
                      {new Date(item.createdAt).toLocaleString('en-BD', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </td>
                    <td className="text-end text-nowrap">
                      <div className="d-inline-flex gap-1">
                        <button
                          type="button"
                          className="btn btn-xs btn-outline-secondary"
                          onClick={() => void toggleRead(item)}
                          title={item.isRead ? 'Mark as unread' : 'Mark as seen'}
                        >
                          <IconifyIcon icon={item.isRead ? 'ri:eye-off-line' : 'ri:check-line'} />
                        </button>
                        {item.href ? (
                          <Link
                            href={item.href}
                            prefetch={false}
                            onClick={() => {
                              if (!item.isRead) void toggleRead(item)
                            }}
                            className="btn btn-xs btn-primary"
                          >
                            Open
                          </Link>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  )
}
