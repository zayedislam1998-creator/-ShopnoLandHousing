'use client'

import { useEffect, useId, useRef } from 'react'

interface BaseVectorMapProps {
  width?: string
  height?: string
  options?: Record<string, unknown>
  type: string
}

export default function BaseVectorMap({ width, height, options, type }: BaseVectorMapProps) {
  const id = "map-" + useId().replace(/[^a-zA-Z0-9_-]/g, "")
  const container = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const element = container.current
    if (!element) return
    const { jsVectorMap } = window as typeof window & {
      jsVectorMap: new (options: Record<string, unknown>) => { destroy(): void }
    }
    const map = new jsVectorMap({ ...options, selector: "#" + id, map: type })
    return () => {
      map.destroy()
      element.replaceChildren()
    }
  }, [id, type, options])

  return <div id={id} ref={container} style={{ width, height }} />
}
