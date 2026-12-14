import { randomUUID } from 'node:crypto'
import { revalidatePath, revalidateTag } from 'next/cache'
import { Client } from 'pg'
import { prisma } from './prisma'

export type LiveEventPayload =
  | {
      type: 'content'
      tags: string[]
      at: number
      origin: string
    }
  | {
      type: 'notifications'
      recipientIds: string[]
      staffOnly?: boolean
      at: number
      origin: string
    }

type Listener = (event: LiveEventPayload) => void

const CHANNEL = 'shopnoland_events'

type LiveHubState = {
  instanceId: string
  listeners: Set<Listener>
  contentVersion: number
  notificationVersion: number
  pgClient: Client | null
  connecting: boolean
  reconnectTimer: ReturnType<typeof setTimeout> | null
  reconnectAttempt: number
}

const globalForLive = globalThis as unknown as {
  __shopnolandLiveHub?: LiveHubState
}

function getHub(): LiveHubState {
  if (!globalForLive.__shopnolandLiveHub) {
    const now = Date.now()
    globalForLive.__shopnolandLiveHub = {
      instanceId: randomUUID(),
      listeners: new Set(),
      contentVersion: now,
      notificationVersion: now,
      pgClient: null,
      connecting: false,
      reconnectTimer: null,
      reconnectAttempt: 0,
    }
  }
  return globalForLive.__shopnolandLiveHub
}

function buildPgConnectionConfig() {
  const rawUrl = process.env.DATABASE_URL?.trim()
  if (!rawUrl) return null
  try {
    const parsed = new URL(rawUrl)
    const sslMode = parsed.searchParams.get('sslmode') ?? ''
    const ssl = ['require', 'verify-ca', 'verify-full'].includes(sslMode)
      ? { rejectUnauthorized: false }
      : undefined
    parsed.searchParams.delete('sslmode')
    parsed.searchParams.delete('schema')
    return { connectionString: parsed.toString(), ssl }
  } catch {
    return null
  }
}

function applyIncomingContentInvalidation(tags: string[]) {
  try {
    for (const tag of new Set(tags)) {
      revalidateTag(tag, { expire: 0 })
    }
    revalidatePath('/', 'layout')
  } catch {
    // Ignore outside Next.js request context
  }
}

function dispatchToLocalListeners(event: LiveEventPayload) {
  const hub = getHub()
  if (event.type === 'content') {
    hub.contentVersion = Math.max(hub.contentVersion + 1, event.at)
  } else {
    hub.notificationVersion = Math.max(hub.notificationVersion + 1, event.at)
  }
  for (const listener of hub.listeners) {
    try {
      listener(event)
    } catch {
      // Ignore individual closed listener
    }
  }
}

function scheduleReconnect() {
  const hub = getHub()
  if (hub.listeners.size === 0 || hub.reconnectTimer) return
  const delay = Math.min(30000, 1000 * Math.pow(2, Math.min(hub.reconnectAttempt, 4)))
  hub.reconnectAttempt += 1
  hub.reconnectTimer = setTimeout(() => {
    hub.reconnectTimer = null
    void ensurePgListener()
  }, delay)
}

async function ensurePgListener() {
  const hub = getHub()
  if (hub.listeners.size === 0 || hub.pgClient || hub.connecting) return
  const config = buildPgConnectionConfig()
  if (!config) return

  hub.connecting = true
  const client = new Client({
    ...config,
    keepAlive: true,
    keepAliveInitialDelayMillis: 15000,
  })

  try {
    client.on('notification', (msg) => {
      if (msg.channel !== CHANNEL || !msg.payload) return
      try {
        const event = JSON.parse(msg.payload) as LiveEventPayload
        if (!event || typeof event.type !== 'string') return
        if (event.origin === hub.instanceId) return
        if (event.type === 'content' && Array.isArray(event.tags)) {
          applyIncomingContentInvalidation(event.tags)
        }
        dispatchToLocalListeners(event)
      } catch {
        // Ignore malformed payload
      }
    })

    const cleanup = () => {
      if (hub.pgClient === client) {
        hub.pgClient = null
      }
      client.removeAllListeners()
      void client.end().catch(() => {})
      scheduleReconnect()
    }

    client.on('error', cleanup)
    client.on('end', cleanup)

    await client.connect()
    await client.query(`LISTEN ${CHANNEL}`)
    hub.pgClient = client
    hub.reconnectAttempt = 0
  } catch {
    client.removeAllListeners()
    void client.end().catch(() => {})
    scheduleReconnect()
  } finally {
    hub.connecting = false
  }
}

export function getLiveVersions() {
  const hub = getHub()
  return {
    contentVersion: hub.contentVersion,
    notificationVersion: hub.notificationVersion,
  }
}

export function subscribeLiveEvents(listener: Listener): () => void {
  const hub = getHub()
  hub.listeners.add(listener)
  void ensurePgListener()

  return () => {
    hub.listeners.delete(listener)
    if (hub.listeners.size === 0) {
      if (hub.reconnectTimer) {
        clearTimeout(hub.reconnectTimer)
        hub.reconnectTimer = null
      }
      if (hub.pgClient) {
        const client = hub.pgClient
        hub.pgClient = null
        client.removeAllListeners()
        void client.end().catch(() => {})
      }
    }
  }
}

export async function publishLiveEvent(
  event:
    | { type: 'content'; tags: string[] }
    | { type: 'notifications'; recipientIds: string[]; staffOnly?: boolean },
) {
  const hub = getHub()
  const payload: LiveEventPayload =
    event.type === 'content'
      ? { type: 'content', tags: [...new Set(event.tags)], at: Date.now(), origin: hub.instanceId }
      : {
          type: 'notifications',
          recipientIds: [...new Set(event.recipientIds.filter(Boolean))],
          staffOnly: event.staffOnly,
          at: Date.now(),
          origin: hub.instanceId,
        }

  dispatchToLocalListeners(payload)

  try {
    const serialized = JSON.stringify(payload)
    if (serialized.length < 7500) {
      await prisma.$executeRaw`SELECT pg_notify(${CHANNEL}, ${serialized})`
    }
  } catch {
    // Local delivery already succeeded; cross-process notify is best-effort
  }
}
