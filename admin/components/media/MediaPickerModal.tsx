'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Badge, Button, Col, Form, InputGroup, Modal, Pagination, Row, Spinner } from 'react-bootstrap'
import OptimizeImages, { canOptimize } from '@/components/media/OptimizeImages'
import { formatAspectRatio, formatBytes } from '@/lib/media-types'
import { toast } from 'react-toastify'
import IconifyIcon from '@admin/components/wrappers/IconifyIcon'

export type MediaUsageItem = {
  module: string
  label: string
}

export type MediaItem = {
  revision?: number
  id: string
  title: string | null
  url: string
  fileName: string
  mimeType: string
  sizeBytes: number
  folder: string
  source: string
  altText: string | null
  createdAt: string
  usedIn: MediaUsageItem[]
}

export type FolderCount = {
  name: string
  count: number
  bytes?: number
}

type MediaPickerModalProps = {
  show: boolean
  onHide: () => void
  personal?: boolean
  maxSelection?: number
  multiple?: boolean
  initialFolder?: string
  selectedUrls?: string[]
  title?: string
  onSelect: (items: MediaItem[]) => void
}

const MODAL_LIMIT = 18

export default function MediaPickerModal({
  show,
  onHide,
  personal = false,
  maxSelection,
  multiple = false,
  initialFolder = 'all',
  selectedUrls = [],
  title = 'Select Media From File Manager',
  onSelect,
}: MediaPickerModalProps) {
  const endpoint = personal ? '/api/account/media' : '/api/admin/media'
  const fileInput = useRef<HTMLInputElement>(null)
  const requestId = useRef(0)
  const [problem, setProblem] = useState('')
  const [busy, setBusy] = useState(false)
  const [optimizable, setOptimizable] = useState<MediaItem[]>([])
  const [batch, setBatch] = useState<MediaItem[]>([])
  const [items, setItems] = useState<MediaItem[]>([])
  const [folders, setFolders] = useState<FolderCount[]>([])
  const [activeFolder, setActiveFolder] = useState(initialFolder)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState('')
  const [picked, setPicked] = useState<Map<string, MediaItem>>(new Map())
  const [dimsMap, setDimsMap] = useState<Record<string, { w: number; h: number }>>({})
  const [previewItem, setPreviewItem] = useState<MediaItem | null>(null)

  const loadMedia = useCallback(async (folder: string, query: string, pageNum: number) => {
    const id = ++requestId.current
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (folder && folder !== 'all') params.set('folder', folder)
      if (query.trim()) params.set('q', query.trim())
      params.set('page', String(pageNum))
      params.set('limit', String(MODAL_LIMIT))

      const res = await fetch(`${endpoint}?${params.toString()}`)
      if (!res.ok) throw new Error('Failed to load media')
      const data = await res.json()
      if (id !== requestId.current) return
      setItems(data.items ?? [])
      setPicked(prev => {
        const next = new Map(prev)
        for (const item of data.items ?? []) if (next.has(item.id)) next.set(item.id, item)
        return next
      })
      setFolders(data.folders ?? [])
      setPage(Number(data.page ?? pageNum))
      setTotalPages(Number(data.totalPages ?? 1))
    } catch {
      toast.error('Could not load File Manager items')
    } finally {
      if (id === requestId.current) setLoading(false)
    }
  }, [endpoint])

  useEffect(() => {
    if (!show) return
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Reset draft selection when the picker is opened for another folder.
    setProblem('')
    setSearch('')
    setOptimizable([])
    setActiveFolder(initialFolder)
    setPicked(new Map())
    loadMedia(initialFolder, '', 1)
  }, [show, initialFolder, loadMedia])

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    e.stopPropagation()
    loadMedia(activeFolder, search, 1)
  }

  const handleFolderChange = (folderName: string) => {
    setActiveFolder(folderName)
    loadMedia(folderName, search, 1)
  }

  const handleQuickUpload = async (files: File[]) => {
    if (!files.length || uploading) return
    if (multiple && maxSelection && picked.size + files.length > maxSelection) {
      setProblem('You can add up to ' + Math.max(0, maxSelection - picked.size) + ' more images.')
      return
    }
    setProblem('')
    const targetFolder = activeFolder === 'all' ? 'uploads' : activeFolder
    setUploading(true)
    setUploadProgress(`0 / ${files.length}`)
    const uploaded: MediaItem[] = []
    const failures: string[] = []
    try {
      for (let i = 0; i < files.length; i += 1) {
        const file = files[i]
        setUploadProgress(`${i + 1} / ${files.length}`)
        try {
          const formData = new FormData()
          formData.set('folder', targetFolder)
          formData.append('files', file)
          const res = await fetch(endpoint, { method: 'POST', body: formData })
          const data = await res.json().catch(() => null)
          if (!res.ok) {
            failures.push(`${file.name}: ${data?.error || `HTTP ${res.status}`}`)
            continue
          }
          if (Array.isArray(data?.items)) {
            uploaded.push(...(data.items as MediaItem[]))
          }
        } catch (err) {
          failures.push(`${file.name}: ${err instanceof Error ? err.message : 'Upload failed'}`)
        }
      }

      if (uploaded.length > 0) {
        toast.success(`Uploaded ${uploaded.length} of ${files.length} file(s)`)
        setOptimizable(uploaded.filter(canOptimize))
        if (multiple) {
          setPicked(prev => {
            const next = new Map(prev)
            for (const file of uploaded) {
              if (maxSelection && next.size >= maxSelection) break
              next.set(file.id, file)
            }
            return next
          })
        }
        setSearch('')
        await loadMedia(activeFolder, '', 1)
        if (!multiple && uploaded.length === 1) setPreviewItem(uploaded[0])
      }
      if (failures.length > 0) {
        setProblem(failures.join(' · '))
      }
    } finally {
      setUploading(false)
      setUploadProgress('')
    }
  }

  const attached = (item: MediaItem) => selectedUrls.some(url => url.split('?')[0] === item.url.split('?')[0])

  async function updateFile(item: MediaItem, remove = false) {
    if (busy || (remove && !window.confirm('Permanently delete ' + item.fileName + ' from File Manager?'))) return
    setBusy(true)
    setProblem('')
    try {
      const res = await fetch(endpoint + '/' + encodeURIComponent(item.id), {
        method: remove ? 'DELETE' : 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: remove ? undefined : JSON.stringify({ title: item.title, altText: item.altText }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Could not update file')
      if (remove) {
        setPreviewItem(null)
        setPicked(prev => { const next = new Map(prev); next.delete(item.id); return next })
        setOptimizable(prev => prev.filter(file => file.id !== item.id))
      } else {
        setPreviewItem({ ...item, ...data.item })
      }
      toast.success(remove ? 'File deleted' : 'File details saved')
      await loadMedia(activeFolder, search, remove && items.length === 1 ? Math.max(1, page-1) : page)
    } catch (err) {
      setProblem(err instanceof Error ? err.message : 'File operation failed')
    } finally { setBusy(false) }
  }

  const togglePick = (item: MediaItem) => {
    if (uploading || attached(item)) return
    if (!multiple) {
      onSelect([item])
      onHide()
      return
    }
    if (maxSelection && !picked.has(item.id) && picked.size >= maxSelection) {
      toast.warning('Select up to ' + maxSelection + ' more images.')
      return
    }
    setPicked((prev) => {
      const next = new Map(prev)
      if (next.has(item.id)) next.delete(item.id)
      else next.set(item.id, item)
      return next
    })
  }

  const handleConfirmMultiple = () => {
    onSelect(Array.from(picked.values()))
    onHide()
  }

  return (
    <>
    {batch.length > 0 && <OptimizeImages items={batch} endpoint={endpoint}
      onClose={() => setBatch([])} onSaved={() => loadMedia(activeFolder, search, 1)} />}
    <Modal show={show && !batch.length && !previewItem} onHide={() => { if (!uploading) onHide() }} size="xl" centered scrollable fullscreen="sm-down">
      <Modal.Header closeButton={!uploading} className="py-2">
        <Modal.Title className="d-flex align-items-center gap-2 fs-16">
          <IconifyIcon icon="ri:folder-image-line" width={20} height={20} />
          <span>{title}</span>
        </Modal.Title>
      </Modal.Header>

      <Modal.Body className="py-2">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
          <Form onSubmit={handleSearchSubmit} className="flex-grow-1" style={{ maxWidth: 320 }}>
            <InputGroup size="sm">
              <Form.Control
                placeholder="Search file name or title..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <Button variant="primary" type="submit">
                <IconifyIcon icon="ri:search-line" />
              </Button>
            </InputGroup>
          </Form>

          <div className="d-flex gap-2 flex-wrap">
          {optimizable.length > 0 && <Button type="button" size="sm" variant="outline-secondary" onClick={() => setBatch(optimizable)}>Optimize uploads</Button>}
          <Button type="button" size="sm" variant="success" disabled={uploading} onClick={() => fileInput.current?.click()}>
            {uploading ? <Spinner size="sm" animation="border" /> : <IconifyIcon icon="ri:upload-cloud-2-line" />}
            <span>{uploading ? `Uploading ${uploadProgress}...` : 'Upload from device'}</span>
          </Button>
            <input ref={fileInput} type="file" multiple={multiple} accept={personal ? "image/png,image/jpeg,image/webp,image/gif" : "image/png,image/jpeg,image/webp,image/gif,image/svg+xml"} hidden onChange={e => { void handleQuickUpload(Array.from(e.target.files ?? [])); e.target.value = '' }} disabled={uploading} />
          </div>
        </div>
        {problem && <div role="alert" className="alert alert-danger text-break">{problem}</div>}
        <div className="rounded border bg-light-subtle py-2 px-3 mb-2 small text-muted" onDragOver={e => e.preventDefault()}
          onDrop={e => { e.preventDefault(); void handleQuickUpload(Array.from(e.dataTransfer.files).slice(0, multiple ? undefined : 1)) }}>
          Drop images here or upload from your device · {personal ? 5 : 10} MB per image
        </div>

        <div className="d-flex gap-1 mb-2 pb-2 border-bottom overflow-x-auto flex-nowrap">
          <Button
            size="sm"
            className="flex-shrink-0"
            variant={activeFolder === 'all' ? 'primary' : 'light'}
            onClick={() => handleFolderChange('all')}
          >
            All
          </Button>
          {folders.map((f) => (
            <Button
              key={f.name}
              size="sm"
              className="flex-shrink-0"
              variant={activeFolder === f.name ? 'primary' : 'light'}
              onClick={() => handleFolderChange(f.name)}
            >
              {f.name} <Badge bg="secondary" className="ms-1">{f.count}</Badge>
            </Button>
          ))}
        </div>

        {loading ? (
          <div className="text-center py-5">
            <Spinner animation="border" variant="primary" />
          </div>
        ) : items.length === 0 ? (
          <div className="text-center text-muted py-5">No media files found in this folder.</div>
        ) : (
          <Row className="g-2">
            {items.map((item) => {
              const isSelected = picked.has(item.id) || attached(item)
              return (
                <Col key={item.id} xs={6} sm={4} md={3} lg={2}>
                  <div
                    role="button" aria-pressed={isSelected}
                    tabIndex={0}
                    onClick={() => togglePick(item)}
                    onKeyDown={(e) => {
                      if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); togglePick(item) }
                    }}
                    className={`border rounded p-1 h-100 d-flex flex-column justify-content-between ${
                      isSelected ? 'border-primary border-2 bg-primary-subtle' : 'bg-light-subtle'
                    }`}
                    style={{ cursor: 'pointer' }}
                  >
                    <div
                      className="rounded overflow-hidden bg-light d-flex align-items-center justify-content-center mb-1 position-relative"
                      style={{ height: 118 }}
                    >
                      <img
                        src={item.revision ? item.url + '?v=' + item.revision : item.url}
                        alt={item.altText || item.fileName}
                        style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'cover' }}
                        onLoad={(e) => {
                          const imgEl = e.currentTarget
                          if (imgEl.naturalWidth && imgEl.naturalHeight) {
                            setDimsMap((prev) =>
                              prev[item.id] &&
                              prev[item.id].w === imgEl.naturalWidth &&
                              prev[item.id].h === imgEl.naturalHeight
                                ? prev
                                : { ...prev, [item.id]: { w: imgEl.naturalWidth, h: imgEl.naturalHeight } },
                            )
                          }
                        }}
                      />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          setPreviewItem(item)
                        }}
                        aria-label="Preview Full Image" title="Preview Full Image"
                        className="btn btn-light btn-sm position-absolute top-0 start-0 m-1 p-0 d-flex align-items-center justify-content-center"
                        style={{ width: 32, height: 32, opacity: 0.9 }}
                      >
                        <IconifyIcon icon="ri:eye-line" width={12} height={12} />
                      </button>
                      {item.usedIn.length > 0 && (
                        <Badge
                          bg="info"
                          className="position-absolute top-0 end-0 m-1"
                          style={{ fontSize: 9 }}
                          title={item.usedIn.map((u) => `${u.module}: ${u.label}`).join(', ')}
                        >
                          {item.usedIn.length}x
                        </Badge>
                      )}
                    </div>
                    <div className="px-1">
                      <div className="text-truncate fw-medium fs-11" title={item.fileName}>
                        {item.title || item.fileName}
                      </div>
                      <div className="text-muted text-truncate" style={{ fontSize: 10 }}>
                        {item.folder} • {formatBytes(item.sizeBytes)}
                      </div>
                      <div className="text-primary fw-medium text-truncate" style={{ fontSize: 10 }}>
                        {dimsMap[item.id]
                          ? `${dimsMap[item.id].w}×${dimsMap[item.id].h}px • ${formatAspectRatio(dimsMap[item.id].w, dimsMap[item.id].h)}`
                          : 'Loading size...'}
                      </div>
                    </div>
                    <button type="button" className="btn btn-sm btn-light w-100 mt-2" onClick={e => {
                      e.stopPropagation()
                      setProblem('')
                      setPreviewItem(item)
                    }}>{attached(item) ? 'Attached · Details' : picked.has(item.id) ? 'Selected · Details' : 'Details / Delete'}</button>
                  </div>
                </Col>
              )
            })}
          </Row>
        )}
      </Modal.Body>

      <Modal.Footer className="justify-content-between py-2">
        <div className="d-flex align-items-center gap-2">
          {totalPages > 1 && (
            <Pagination size="sm" className="mb-0">
              <Pagination.Prev disabled={page <= 1} onClick={() => loadMedia(activeFolder, search, page - 1)} />
              <Pagination.Item active>{page} / {totalPages}</Pagination.Item>
              <Pagination.Next disabled={page >= totalPages} onClick={() => loadMedia(activeFolder, search, page + 1)} />
            </Pagination>
          )}
          <span className="text-muted fs-12">
            {multiple ? `${picked.size} selected` : 'Click any image to select'}
          </span>
        </div>
        <div className="d-flex gap-2">
          <Button size="sm" variant="light" disabled={uploading} onClick={onHide}>
            Cancel
          </Button>
          {multiple && (
            <Button size="sm" variant="primary" disabled={uploading || picked.size === 0} onClick={handleConfirmMultiple}>
              Insert Selected ({picked.size})
            </Button>
          )}
        </div>
      </Modal.Footer>
    </Modal>

    <Modal onKeyDown={(e: React.KeyboardEvent) => { if (e.key === 'Enter' && e.target instanceof HTMLInputElement) e.preventDefault() }} show={show && !!previewItem} scrollable fullscreen="sm-down" onHide={() => { if (!busy) setPreviewItem(null) }} centered size="lg">
      <Modal.Header closeButton={!busy} className="py-2">
        <Modal.Title className="fs-15 text-truncate">
          {previewItem?.title || previewItem?.fileName}
        </Modal.Title>
      </Modal.Header>
      <Modal.Body className="bg-dark-subtle p-2 text-center">
        {previewItem && (
          <img
            src={previewItem.revision ? `${previewItem.url}?v=${previewItem.revision}` : previewItem.url}
            alt={previewItem.altText || previewItem.fileName}
            className="img-fluid rounded"
            style={{ maxHeight: '43dvh', objectFit: 'contain' }}
          />
        )}
        {previewItem && <div className="text-start bg-body rounded p-3 mt-2 text-break">
          <strong>{previewItem.fileName}</strong>
          <div className="small text-muted mb-2">{previewItem.mimeType} · {formatBytes(previewItem.sizeBytes)} · {new Date(previewItem.createdAt).toLocaleDateString()}
            {dimsMap[previewItem.id] && ' · ' + dimsMap[previewItem.id].w + ' × ' + dimsMap[previewItem.id].h + ' px'}</div>
          <label className="w-100 mb-2">Title
            <Form.Control maxLength={160} value={previewItem.title ?? ''} onChange={e => setPreviewItem({...previewItem,title:e.target.value})} />
          </label>
          <label className="w-100 mb-2">Alt text
            <Form.Control maxLength={500} value={previewItem.altText ?? ''} onChange={e => setPreviewItem({...previewItem,altText:e.target.value})} />
          </label>
          {previewItem.usedIn.map((use,i) => <div className="small" key={i}>{use.module} · {use.label}</div>)}
          {problem && <div role="alert" className="alert alert-danger">{problem}</div>}
          <div className="d-flex gap-2 mt-2 flex-wrap">
            <Button type="button" size="sm" disabled={busy} onClick={() => updateFile(previewItem)}>Save details</Button>
            <Button type="button" size="sm" variant="outline-danger" disabled={busy || previewItem.source === 'theme' || !!previewItem.usedIn.length || attached(previewItem)}
              onClick={() => updateFile(previewItem,true)}>Delete file</Button>
          </div>
          {(attached(previewItem) || !!previewItem.usedIn.length) && <small>Remove this photo from linked content and save before deleting it.</small>}
        </div>}
      </Modal.Body>
      <Modal.Footer className="py-2 justify-content-between">
        <span className="fs-12 text-muted">
          {previewItem ? `${previewItem.folder} • ${formatBytes(previewItem.sizeBytes)}` : ''}
        </span>
        <div className="d-flex gap-2">
          <Button size="sm" variant="light" disabled={busy} onClick={() => setPreviewItem(null)}>
            Close
          </Button>
          {previewItem && (
            <Button
              size="sm"
              variant="primary" disabled={busy || attached(previewItem)}
              onClick={() => {
                const target = previewItem
                setPreviewItem(null)
                togglePick(target)
              }}
            >
              {attached(previewItem) ? 'Attached' : multiple ? (picked.has(previewItem.id) ? 'Deselect' : 'Select') : 'Select Photo'}
            </Button>
          )}
        </div>
      </Modal.Footer>
    </Modal>
    </>
  )
}
