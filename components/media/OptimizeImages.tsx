'use client'

import { useEffect, useState } from 'react'
import { Button, Form, Modal, Spinner } from 'react-bootstrap'
import { formatBytes } from '@/lib/media-types'

type ImageItem = { id: string; title: string | null; fileName: string; url: string; mimeType: string; revision?: number }
type Analysis = { before: number; after: number; revision: number; preview: string; width: number; height: number; format: string }
type Row = { item: ImageItem; stats?: Analysis; error?: string; saved?: boolean }

export const canOptimize = (item: ImageItem) =>
  Boolean(item.revision) && ['image/jpeg', 'image/png', 'image/webp'].includes(item.mimeType)

async function processImage(endpoint: string, id: string, action: string, stats?: Analysis, signal?: AbortSignal) {
  const response = await fetch(endpoint + '/optimize', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, signal,
    body: JSON.stringify({ id, action, revision: stats?.revision, preview: stats?.preview }),
  })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(result.error || `Processing failed (${response.status})`)
  return result as Analysis
}

export default function OptimizeImages({ items, endpoint, onClose, onSaved }: {
  items: ImageItem[]; endpoint: string; onClose: () => void; onSaved: () => void
}) {
  const [rows, setRows] = useState<Row[]>([])
  const [replace, setReplace] = useState(true)
  const [saving, setSaving] = useState(false)
  const [savingIndex, setSavingIndex] = useState(0)
  const [done, setDone] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    setRows([])
    setDone(false)
    setSaving(false)
    setSavingIndex(0)
    async function analyze() {
      for (const item of items) {
        if (controller.signal.aborted) break
        try {
          const stats = await processImage(endpoint, item.id, 'analyze', undefined, controller.signal)
          if (!controller.signal.aborted) setRows(prev => [...prev, { item, stats }])
        } catch (err) {
          if (!controller.signal.aborted) setRows(prev => [...prev, { item, error: err instanceof Error ? err.message : 'Unavailable' }])
        }
      }
    }
    void analyze()
    return () => controller.abort()
  }, [items, endpoint])

  const ready = rows.filter(r => r.stats && r.stats.after < r.stats.before)
  const saved = rows.filter(r => r.saved)
  const pending = rows.length < items.length
  const savings = (done ? saved : ready).reduce((sum, { stats }) => sum + (stats ? stats.before - stats.after : 0), 0)

  async function apply() {
    setSaving(true)
    setSavingIndex(0)
    let index = 0
    for (const row of ready) {
      index += 1
      setSavingIndex(index)
      try {
        await processImage(endpoint, row.item.id, replace ? 'replace' : 'copy', row.stats)
        setRows(prev => prev.map(r => r.item.id === row.item.id ? { ...r, saved: true } : r))
      } catch (err) {
        setRows(prev => prev.map(r => r.item.id === row.item.id ? { ...r, error: err instanceof Error ? err.message : 'Save failed' } : r))
      }
    }
    setSaving(false)
    setDone(true)
    onSaved()
  }

  return <Modal show centered size="lg" scrollable onHide={() => { if (!saving) onClose() }}>
    <Modal.Header closeButton={!saving}><Modal.Title>Optimize images</Modal.Title></Modal.Header>
    <Modal.Body>
      <p className="small text-muted">Same format and dimensions. JPEG and WebP may lose fine detail. Metadata may be removed.</p>
      <div role="status" className="mb-3">
        {pending ? <><Spinner size="sm" /> Analyzing {rows.length + 1} of {items.length}</> :
          done ? saved.length + ' saved · ' + formatBytes(savings) + ' smaller than originals' :
          ready.length + ' of ' + items.length + ' can shrink · ' + formatBytes(savings) + ' potential reduction'}
      </div>
      {rows.map(({ item, stats, error, saved }) => <div key={item.id} className="d-flex gap-3 align-items-center border-top py-2">
        <img width={56} height={48} style={{ objectFit: 'contain' }} src={item.url} alt="" />
        <div style={{ minWidth: 0 }} className="flex-grow-1">
          <div className="text-truncate fw-semibold">{item.title || item.fileName}</div>
          {stats && <small>{stats.format.toUpperCase()} · {stats.width} × {stats.height} · {formatBytes(stats.before)} → {formatBytes(stats.after)}</small>}
          {error && <div className="text-danger small">{error}</div>}
        </div>
        {stats && !error && <span className="text-success small">{saved ? 'Saved' : stats.before === stats.after ? 'Skipped' :
          '−' + ((1 - stats.after / stats.before) * 100).toFixed(1) + '%'}</span>}
      </div>)}
      {!done && ready.length > 0 && <div className="border rounded p-3 mt-3">
        <Form.Check id="replace-originals" checked={replace} disabled={saving} onChange={e => setReplace(e.target.checked)}
          label="Replace original heavy file in-place (recommended — no duplicate)" />
        <small className={replace ? 'text-muted' : 'text-warning-emphasis'}>{replace
          ? 'The large original file is replaced directly to save storage while keeping all links working.'
          : 'Creates a duplicate optimized copy and keeps the large original file in storage.'}</small>
      </div>}
    </Modal.Body>
    <Modal.Footer>
      <Button variant="light" disabled={saving} onClick={onClose}>{done || (!pending && !ready.length) ? 'Close' : 'Cancel'}</Button>
      {!done && <Button variant="primary" onClick={apply} disabled={pending || saving || !ready.length}>
        {saving ? `Saving ${savingIndex} of ${ready.length}…` : (replace ? 'Optimize & replace' : 'Save duplicate copies') + ' (' + ready.length + ')'}
      </Button>}
    </Modal.Footer>
  </Modal>
}
