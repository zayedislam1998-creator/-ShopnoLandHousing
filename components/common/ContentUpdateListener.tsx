'use client'

import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef } from 'react'

const CONTENT_CHANNEL = 'shopnoland:content-updated'
const CONTENT_STORAGE_KEY = 'shopnoland:content-updated-at'

export const NOTIFICATIONS_CHANNEL = 'shopnoland:notifications-updated'
export const NOTIFICATIONS_STORAGE_KEY = 'shopnoland:notifications-updated-at'

function broadcastSignal(channelName: string, storageKey: string) {
  if (typeof window === 'undefined') return
  const now = String(Date.now())
  try {
    window.localStorage.setItem(storageKey, now)
  } catch {
    // Ignore storage quota/private-mode restrictions
  }
  if (typeof BroadcastChannel !== 'undefined') {
    const channel = new BroadcastChannel(channelName)
    channel.postMessage({ type: 'refresh', at: Number(now) })
    channel.close()
  }
}

export function notifySiteContentUpdated() {
  broadcastSignal(CONTENT_CHANNEL, CONTENT_STORAGE_KEY)
}

export function notifyAdminNotificationsUpdated() {
  broadcastSignal(NOTIFICATIONS_CHANNEL, NOTIFICATIONS_STORAGE_KEY)
}

function readTimestamp(key: string): number {
  if (typeof window === 'undefined') return 0
  try {
    return Number(window.localStorage.getItem(key) || 0) || 0
  } catch {
    return 0
  }
}

export default function ContentUpdateListener() {
  const router = useRouter()
  const pathname = usePathname()
  const lastSeenAt = useRef<number>(0)
  const knownContentVersion = useRef<number | null>(null)
  const mountedPath = useRef<string | null>(null)
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    lastSeenAt.current = Date.now()

    const scheduleRefresh = () => {
      if (refreshTimer.current) clearTimeout(refreshTimer.current)
      refreshTimer.current = setTimeout(() => {
        refreshTimer.current = null
        lastSeenAt.current = Date.now()
        router.refresh()
      }, 150)
    }

    const onStorage = (event: StorageEvent) => {
      if (event.key === CONTENT_STORAGE_KEY) {
        scheduleRefresh()
      }
    }

    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted || readTimestamp(CONTENT_STORAGE_KEY) > lastSeenAt.current) {
        scheduleRefresh()
      }
    }

    window.addEventListener('storage', onStorage)
    window.addEventListener('pageshow', onPageShow)

    let channel: BroadcastChannel | null = null
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel(CONTENT_CHANNEL)
      channel.onmessage = () => {
        scheduleRefresh()
      }
    }

    let sse: EventSource | null = null
    if (typeof EventSource !== 'undefined') {
      sse = new EventSource('/api/site-events?scope=public')
      sse.addEventListener('ready', (event) => {
        try {
          const data = JSON.parse((event as MessageEvent).data) as { contentVersion?: number }
          if (typeof data.contentVersion === 'number') {
            if (knownContentVersion.current !== null && data.contentVersion > knownContentVersion.current) {
              scheduleRefresh()
            }
            knownContentVersion.current = data.contentVersion
          }
        } catch {
          // Ignore malformed ready payload
        }
      })
      sse.addEventListener('content', (event) => {
        try {
          const data = JSON.parse((event as MessageEvent).data) as { at?: number }
          if (typeof data.at === 'number') {
            knownContentVersion.current = Math.max(knownContentVersion.current ?? 0, data.at)
          }
        } catch {
          // Ignore malformed payload
        }
        scheduleRefresh()
      })
    }

    return () => {
      if (refreshTimer.current) clearTimeout(refreshTimer.current)
      window.removeEventListener('storage', onStorage)
      window.removeEventListener('pageshow', onPageShow)
      channel?.close()
      sse?.close()
    }
  }, [router])

  useEffect(() => {
    if (mountedPath.current === null) {
      mountedPath.current = pathname
      return
    }
    if (mountedPath.current === pathname) return
    mountedPath.current = pathname
    if (readTimestamp(CONTENT_STORAGE_KEY) > lastSeenAt.current) {
      lastSeenAt.current = Date.now()
      router.refresh()
    }
  }, [pathname, router])

  return null
}
