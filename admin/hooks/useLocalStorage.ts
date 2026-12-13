'use client'
import { useEffect, useState } from 'react'

export default function useLocalStorage<T>(key: string, initialValue: T, override: boolean = false) {
  const [storedValue, setStoredValue] = useState<T>(initialValue)

  const defaults = JSON.stringify(initialValue)
  useEffect(() => {
    if (override || typeof window === 'undefined' || !key) return
    const read = (raw: string | null) => {
      try {
        const next = JSON.parse(raw ?? defaults)
        const fallback = JSON.parse(defaults)
        if (next == null || typeof next !== typeof fallback || (fallback?.menu && !next.menu)) return
        setStoredValue(previous => JSON.stringify(previous) === JSON.stringify(next) ? previous : next)
      } catch {
        // Ignore malformed preferences.
      }
    }
    try { read(window.localStorage.getItem(key)) } catch { /* preferences are optional */ }
    const handleStorage = (event: StorageEvent) => {
      if (event.storageArea !== window.localStorage || (event.key !== key && event.key !== null)) return
      read(event.newValue)
    }
    window.addEventListener('storage', handleStorage, false)
    return () => window.removeEventListener('storage', handleStorage)
  }, [defaults, key, override])

  const setValue = (value: T | ((val: T) => T)) => {
    try {
      const valueToStore = value instanceof Function ? value(storedValue) : value
      setStoredValue(valueToStore)
      if (!override && key && typeof window !== 'undefined') {
        window.localStorage.setItem(key, JSON.stringify(valueToStore))
      }
    } catch {
      // ignore storage errors
    }
  }

  return [storedValue, setValue] as const
}
