'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

const CHANNEL_NAME = 'shopnoland:content-updated'

export function notifySiteContentUpdated() {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') return
  const channel = new BroadcastChannel(CHANNEL_NAME)
  channel.postMessage({ type: 'refresh', at: Date.now() })
  channel.close()
}

export default function ContentUpdateListener() {
  const router = useRouter()

  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return
    const channel = new BroadcastChannel(CHANNEL_NAME)
    channel.onmessage = () => {
      router.refresh()
    }
    return () => channel.close()
  }, [router])

  return null
}
