'use client'

import { useCallback, useEffect, useState } from 'react'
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
      setItems(data.items ?? [])
      setFolders(data.folders ?? [])
      setPage(Number(data.page ?? pageNum))
      setTotalPages(Number(data.totalPages ?? 1))
    } catch {
      toast.error('Could not load File Manager items')
    } finally {
      setLoading(false)
    }
  }, [endpoint])

  useEffect(() => {
    if (!show) return
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Reset draft selection when the picker is opened for another folder.
    setActiveFolder(initialFolder)
    setPicked(new Map())
    loadMedia(initialFolder, '', 1)
  }, [show, initialFolder, loadMedia])

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    loadMedia(activeFolder, search, 1)
  }

  const handleFolderChange = (folderName: string) => {
    setActiveFolder(folderName)
    loadMedia(folderName, search, 1)
  }

  const handleQuickUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files
    if (!fileList || fileList.length === 0) return

    const files = Array.from(fileList)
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
        const optimizable = uploaded.filter(canOptimize)
        if (optimizable.length > 0) setBatch(optimizable)
        await loadMedia(activeFolder, search, 1)
      }
      if (failures.length > 0) {
        toast.error(failures.slice(0, 2).join(' | '))
      }
    } finally {
      setUploading(false)
      setUploadProgress('')
      e.target.value = ''
    }
  }

  const togglePick = (item: MediaItem) => {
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
    <Modal show={show && !batch.length} onHide={onHide} size="xl" centered>
      <Modal.Header closeButton className="py-2">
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

          <label className="btn btn-sm btn-success mb-0 d-inline-flex align-items-center gap-1 cursor-pointer">
            {uploading ? <Spinner size="sm" animation="border" /> : <IconifyIcon icon="ri:upload-cloud-2-line" />}
            <span>{uploading ? `Uploading ${uploadProgress}...` : 'Upload New'}</span>
            <input type="file" multiple accept={personal ? "image/png,image/jpeg,image/webp,image/gif" : "image/png,image/jpeg,image/webp,image/gif,image/svg+xml"} hidden onChange={handleQuickUpload} disabled={uploading} />
          </label>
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
              const baseItemUrl = item.url.split('?')[0]
              const isSelected =
                picked.has(item.id) || selectedUrls.some((u) => u.split('?')[0] === baseItemUrl)
              return (
                <Col key={item.id} xs={6} sm={4} md={3} lg={2}>
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => togglePick(item)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') togglePick(item)
                    }}
                    className={`border rounded p-1 h-100 d-flex flex-column justify-content-between ${
                      isSelected ? 'border-primary border-2 bg-primary-subtle' : 'bg-light-subtle'
                    }`}
                    style={{ cursor: 'pointer' }}
                  >
                    <div
                      className="rounded overflow-hidden bg-light d-flex align-items-center justify-content-center mb-1 position-relative"
                      style={{ height: 74 }}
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
                        title="Preview Full Image"
                        className="btn btn-light btn-sm position-absolute top-0 start-0 m-1 p-0 d-flex align-items-center justify-content-center"
                        style={{ width: 22, height: 22, opacity: 0.9 }}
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
          <Button size="sm" variant="light" onClick={onHide}>
            Cancel
          </Button>
          {multiple && (
            <Button size="sm" variant="primary" disabled={picked.size === 0} onClick={handleConfirmMultiple}>
              Insert Selected ({picked.size})
            </Button>
          )}
        </div>
      </Modal.Footer>
    </Modal>

    <Modal show={!!previewItem} onHide={() => setPreviewItem(null)} centered size="lg">
      <Modal.Header closeButton className="py-2">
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
            style={{ maxHeight: '70vh', objectFit: 'contain' }}
          />
        )}
      </Modal.Body>
      <Modal.Footer className="py-2 justify-content-between">
        <span className="fs-12 text-muted">
          {previewItem ? `${previewItem.folder} • ${formatBytes(previewItem.sizeBytes)}` : ''}
        </span>
        <div className="d-flex gap-2">
          <Button size="sm" variant="light" onClick={() => setPreviewItem(null)}>
            Close
          </Button>
          {previewItem && (
            <Button
              size="sm"
              variant="primary"
              onClick={() => {
                const target = previewItem
                setPreviewItem(null)
                togglePick(target)
              }}
            >
              {multiple ? 'Toggle Select' : 'Select Photo'}
            </Button>
          )}
        </div>
      </Modal.Footer>
    </Modal>
    </>
  )
}
