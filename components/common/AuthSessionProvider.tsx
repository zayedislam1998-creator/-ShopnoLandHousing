'use client'

import { SessionProvider, useSession } from 'next-auth/react'
import { usePathname, useRouter } from 'next/navigation'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'

import type { PropertyDTO } from '@/lib/properties'

type FavoritesContextValue = {
  ready: boolean
  items: PropertyDTO[]
  failed: boolean
  ensureLoaded: () => void
  favoriteIds: Set<string>
  loading: boolean
  isFavorite: (propertyId: string) => boolean
  toggleFavorite: (propertyId: string) => Promise<boolean>
  refreshFavorites: () => Promise<void>
}

const FavoritesContext = createContext<FavoritesContextValue>({
  ready: false, items: [], failed: false, ensureLoaded: () => {},
  favoriteIds: new Set(),
  loading: false,
  isFavorite: () => false,
  toggleFavorite: async () => false,
  refreshFavorites: async () => {},
})

function FavoritesProvider({ children }: { children: React.ReactNode }) {
  const { data, status } = useSession()
  const identity = (data?.user as { id?: string } | undefined)?.id ?? ''
  const router = useRouter()
  const pathname = usePathname()
  const [saved, setSaved] = useState<{ owner: string; ids: string[]; items: PropertyDTO[] }>({ owner: '', ids: [], items: [] })
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)
  const request = useRef<{ owner: string; controller: AbortController } | null>(null)

  useEffect(() => {
    return () => {
      if (request.current?.owner === identity) {
        request.current.controller.abort()
        request.current = null
      }
    }
  }, [identity])

  const refreshFavorites = useCallback(async () => {
    if (!identity) return
    request.current?.controller.abort()
    const controller = new AbortController()
    request.current = { owner: identity, controller }
    setLoading(true)
    setFailed(false)
    try {
      const res = await fetch('/api/account/favorites', { signal: controller.signal })
      if (!res.ok) throw new Error('Favorites unavailable')
      const { ids, items } = await res.json()
      if (!controller.signal.aborted) setSaved({ owner: identity, ids, items })
    } catch {
      if (!controller.signal.aborted) setFailed(true)
    } finally {
      if (!controller.signal.aborted) setLoading(false)
    }
  }, [identity])

  const ensureLoaded = useCallback(() => {
    if (identity && request.current?.owner !== identity) void refreshFavorites()
  }, [identity, refreshFavorites])

  const favoriteIds = useMemo(() => new Set(saved.owner === identity ? saved.ids : []), [saved, identity])
  const items = useMemo(() => saved.items.filter(item => favoriteIds.has(item.id)), [saved, favoriteIds])
  const isFavorite = useCallback((propertyId: string) => favoriteIds.has(propertyId), [favoriteIds])

  const toggleFavorite = useCallback(
    async (propertyId: string): Promise<boolean> => {
      if (status !== 'authenticated') {
        const redirectTarget = pathname || '/properties'
        router.push(`/account/login?redirectTo=${encodeURIComponent(redirectTarget)}`)
        return false
      }

      const wasSaved = favoriteIds.has(propertyId)

      try {
        const res = await fetch('/api/account/favorites', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ propertyId }),
        })
        if (!res.ok) {
          throw new Error('Failed to save favorite')
        }
        const data = await res.json()
        if (Array.isArray(data.ids)) {
          setSaved(prev => {
            if (prev.owner !== identity) return prev
            const nextItems = data.item
              ? [data.item as PropertyDTO, ...prev.items.filter((i) => i.id !== (data.item as PropertyDTO).id)]
              : prev.items
            return { ...prev, ids: data.ids, items: nextItems }
          })
          if (data.saved && !data.item) await refreshFavorites()
        }
        return Boolean(data.saved)
      } catch {
        return wasSaved
      }
    },
    [favoriteIds, pathname, router, status, refreshFavorites, identity],
  )

  const value = useMemo(
    () => ({ ready: !!identity && saved.owner === identity, favoriteIds, items, failed, ensureLoaded, loading, isFavorite, toggleFavorite, refreshFavorites }),
    [identity, saved.owner, favoriteIds, items, failed, ensureLoaded, loading, isFavorite, toggleFavorite, refreshFavorites],
  )

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>
}

export function useAccountFavorites(enabled = true) {
  const value = useContext(FavoritesContext)
  const { ensureLoaded } = value
  useEffect(() => {
    if (enabled) ensureLoaded()
  }, [enabled, ensureLoaded])
  return value
}

export default function AuthSessionProvider({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider refetchOnWindowFocus={false} refetchInterval={0}>
      <FavoritesProvider>{children}</FavoritesProvider>
    </SessionProvider>
  )
}
