'use client'

import { ArrowRight, Search, X } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useId, useRef, useState } from 'react'
import styles from './Search.module.css'

type Match = { title: string; nameBn: string | null; slug: string }

export default function CatalogSearch({ mobile = false }: { mobile?: boolean }) {
  const router = useRouter()
  const id = useId()
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [active, setActive] = useState(-1)
  const [result, setResult] = useState<{ query: string; items: Match[]; failed?: boolean }>()
  const query = input.trim()
  const ready = Array.from(query).length >= 2
  const current = result?.query === query ? result : undefined
  const items = current?.items ?? []
  const catalog = '/properties?q=' + encodeURIComponent(query)
  const detail = (item: Match) => '/properties/' + encodeURIComponent(item.slug)

  useEffect(() => {
    if (!open) return
    const outside = (event: Event) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
    }
  }, [open])

  useEffect(() => {
    if (!open || !ready) return
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const response = await fetch('/api/properties?suggest=1&q=' + encodeURIComponent(query), { signal: controller.signal })
        if (!response.ok) throw new Error()
        const data = await response.json()
        if (!controller.signal.aborted) setResult({ query, items: data.items })
      } catch {
        if (!controller.signal.aborted) setResult({ query, items: [], failed: true })
      }
    }, 150)
    return () => { clearTimeout(timer); controller.abort() }
  }, [open, query, ready])

  function dismiss() {
    setOpen(false)
    trigger.current?.focus()
  }

  return (
    <div className={mobile ? styles.mobile : styles.root} ref={root}
      onKeyDown={e => { if (e.key === 'Escape') { e.preventDefault(); dismiss() } }}>
      <button ref={trigger} type="button" className={mobile ? 'mobile-app-icon-btn' : styles.trigger}
        aria-label="Search catalog" aria-expanded={open} aria-controls={open ? id : undefined}
        onClick={() => { setActive(-1); setOpen(!open) }}>
        <Search size={mobile ? 18 : 21} />
      </button>
      {open && (
        <form id={id} role="search" className={styles.panel} onSubmit={e => {
          e.preventDefault()
          if (!ready) return
          setOpen(false)
          router.push(items[active] ? detail(items[active]) : catalog)
        }}>
          <div className={styles.field}>
            <Search size={18} />
            <input autoFocus type="text" inputMode="search" enterKeyHint="search" autoComplete="off"
              role="combobox" aria-label="Search products and properties" aria-autocomplete="list"
              aria-controls={id + '-list'} aria-expanded={items.length > 0}
              aria-activedescendant={items[active] ? id + active : undefined}
              placeholder="Search products, properties…" maxLength={120} value={input}
              onChange={e => { setInput(e.target.value); setActive(-1) }}
              onKeyDown={e => {
                if (!items.length || !['ArrowDown', 'ArrowUp'].includes(e.key)) return
                e.preventDefault()
                const next = e.key === 'ArrowDown' ? (active + 1) % items.length : active <= 0 ? items.length - 1 : active - 1
                setActive(next)
                document.getElementById(id + next)?.scrollIntoView({ block: 'nearest' })
              }} />
            <button type="button" aria-label="Close search" onClick={dismiss}><X size={18} /></button>
          </div>
          <div role="status" className={styles.status}>
            {!ready ? 'Type at least 2 characters' : !current ? 'Searching…' : current.failed ? 'Suggestions unavailable' : !items.length ? 'No matches found' : ''}
          </div>
          <div role="listbox" aria-label="Suggestions" id={id + '-list'}>
            {items.map((item, index) => (
              <Link key={item.slug} href={detail(item)} prefetch={false} role="option" id={id + index}
                aria-selected={index === active} onClick={() => setOpen(false)}>
                <span>{/[\u0980-\u09ff]/.test(query) && item.nameBn ? item.nameBn : item.title}</span>
                <ArrowRight size={15} />
              </Link>
            ))}
          </div>
          {ready && <Link href={catalog} prefetch={false} className={styles.all} onClick={() => setOpen(false)}>
            View all results <ArrowRight size={16} />
          </Link>}
        </form>
      )}
    </div>
  )
}
