'use client'

import OptimizeImages, { canOptimize } from '@/components/media/OptimizeImages'
import { useCallback, useEffect, useState } from 'react'
import { Badge, Button, Card, CardBody, CardFooter, CardHeader, Col, Form, InputGroup, Modal, Pagination, Row, Spinner } from 'react-bootstrap'
import { toast } from 'react-toastify'
import IconifyIcon from '@admin/components/wrappers/IconifyIcon'
import type { FolderCount, MediaItem } from '@admin/components/media/MediaPickerModal'
import PhotoEditorModal from '@admin/components/media/PhotoEditorModal'
import { formatAspectRatio, formatBytes } from '@/lib/media-types'

const PAGE_LIMIT = 18

export default function MediaManagerClient({ personal = false }: { personal?: boolean }) {
  const endpoint = personal ? '/api/account/media' : '/api/admin/media'
  const [selected, setSelected] = useState<string[]>([])
  const [batch, setBatch] = useState<MediaItem[]>([])
  const [stored, setStored] = useState(0)
  const [items, setItems] = useState<MediaItem[]>([])
  const [folders, setFolders] = useState<FolderCount[]>([])
  const [activeFolder, setActiveFolder] = useState('all')
  const [uploadFolder, setUploadFolder] = useState(personal ? 'listings' : 'uploads')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState('')
  const [editingItem, setEditingItem] = useState<MediaItem | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editAlt, setEditAlt] = useState('')
  const [editFolder, setEditFolder] = useState('')
  const [savingEdit, setSavingEdit] = useState(false)
  const [dimsMap, setDimsMap] = useState<Record<string, { w: number; h: number }>>({})
  const [photoEditorItem, setPhotoEditorItem] = useState<MediaItem | null>(null)
  const [previewIndex, setPreviewIndex] = useState<number | null>(null)

  const fetchMedia = useCallback(async (folder: string, query: string, pageNum: number, sync = false) => {
    if (sync) setSyncing(true)
    else setLoading(true)

    try {
      const params = new URLSearchParams()
      if (folder && folder !== 'all') params.set('folder', folder)
      if (query.trim()) params.set('q', query.trim())
      params.set('page', String(pageNum))
      params.set('limit', String(PAGE_LIMIT))
      if (sync) {
        const synced = await fetch(endpoint + '?sync=1', { method: 'POST' })
        if (!synced.ok) throw new Error('Could not refresh theme images')
      }

      const res = await fetch(`${endpoint}?${params.toString()}`)
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to load media')

      setSelected([])
      setStored(data.storedBytes || 0)
      setItems(data.items ?? [])
      setFolders(data.folders ?? [])
      setTotal(Number(data.total ?? 0))
      setPage(Number(data.page ?? pageNum))
      setTotalPages(Number(data.totalPages ?? 1))
      if (sync) toast.success('Theme library refreshed')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load media')
    } finally {
      setLoading(false)
      setSyncing(false)
    }
  }, [endpoint])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Load remote media on entry.
    fetchMedia('all', '', 1)
  }, [fetchMedia])

  const handleUploadFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return
    const fileArr = Array.from(files)
    const targetFolder = uploadFolder.trim() || 'uploads'
    setUploading(true)
    setUploadProgress(`0 / ${fileArr.length}`)
    const uploaded: MediaItem[] = []
    const failures: string[] = []
    try {
      for (let i = 0; i < fileArr.length; i += 1) {
        const file = fileArr[i]
        setUploadProgress(`${i + 1} / ${fileArr.length}`)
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
        toast.success(`Uploaded ${uploaded.length} of ${fileArr.length} file(s)`)
        const optimizable = uploaded.filter(canOptimize)
        if (optimizable.length > 0) setBatch(optimizable)
        setSearch('')
        const nextFolder = uploaded[0]?.folder || targetFolder
        setActiveFolder(nextFolder)
        await fetchMedia(nextFolder, '', 1)
      }
      if (failures.length > 0) {
        toast.error(failures.slice(0, 2).join(' | '))
      }
    } finally {
      setUploading(false)
      setUploadProgress('')
    }
  }

  const handleCopyUrl = async (url: string) => {
    await navigator.clipboard.writeText(url)
    toast.info('Image URL copied')
  }

  const openEditModal = (item: MediaItem) => {
    setEditingItem(item)
    setEditTitle(item.title ?? '')
    setEditAlt(item.altText ?? '')
    setEditFolder(item.folder)
  }

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingItem) return
    setSavingEdit(true)
    try {
      const res = await fetch(`${endpoint}/${editingItem.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: editTitle,
          altText: editAlt,
          folder: editFolder,
        }),
      })
      if (!res.ok) throw new Error('Update failed')
      toast.success('Media details updated')
      setEditingItem(null)
      await fetchMedia(activeFolder, search, page)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Update failed')
    } finally {
      setSavingEdit(false)
    }
  }

  const handleDelete = async (item: MediaItem) => {
    if (!window.confirm('Permanently remove this file from the library?')) return
    const res = await fetch(`${endpoint}/${item.id}`, { method: 'DELETE' })
    const data = await res.json()
    if (res.status === 409 && data.usedIn?.length) {
      const places = (data.usedIn as Array<{ module: string; label: string }>)
        .map((u) => `${u.module}: ${u.label}`)
        .join(', ')
      toast.warning(`In use (${places}). Remove references before deleting.`)
      return
    }
    if (!res.ok) {
      toast.error(data.error || 'Delete failed')
      return
    }
    toast.success('Media removed from File Manager')
    await fetchMedia(activeFolder, search, items.length === 1 ? Math.max(page - 1, 1) : page)
  }

  const eligible = items.filter(canOptimize)
  const totalAllCount = folders.reduce((sum, f) => sum + f.count, 0)
  const startIndex = total === 0 ? 0 : (page - 1) * PAGE_LIMIT + 1
  const endIndex = Math.min(total, page * PAGE_LIMIT)

  return (
    <Row className="g-3">
      <Col lg={3}>
        <Card className="mb-0">
          <CardHeader className="d-flex justify-content-between align-items-center py-2">
            <h5 className="card-title mb-0">Folders</h5>
            {!personal && <Button
              size="sm"
              variant="outline-primary"
              disabled={syncing}
              onClick={() => fetchMedia(activeFolder, search, 1, true)}
              title="Scan built-in theme images only"
            >
              {syncing ? <Spinner size="sm" animation="border" /> : <IconifyIcon icon="ri:refresh-line" />}
              <span className="ms-1">Sync theme</span>
            </Button>}
          </CardHeader>
          <CardBody className="p-2" style={{ maxHeight: 'calc(100vh - 235px)', overflowY: 'auto' }}>
            <div className="list-group list-group-flush">
              <button
                type="button"
                className={`list-group-item list-group-item-action py-2 px-2 d-flex justify-content-between align-items-center ${
                  activeFolder === 'all' ? 'active' : ''
                }`}
                onClick={() => {
                  setActiveFolder('all')
                  fetchMedia('all', search, 1)
                }}
              >
                <span className="fs-13">All Media</span>
                <Badge bg={activeFolder === 'all' ? 'light' : 'secondary'} text={activeFolder === 'all' ? 'dark' : undefined}>
                  {totalAllCount}
                </Badge>
              </button>
              {folders.map((folder) => (
                <button
                  key={folder.name}
                  type="button"
                  className={`list-group-item list-group-item-action py-2 px-2 d-flex justify-content-between align-items-center ${
                    activeFolder === folder.name ? 'active' : ''
                  }`}
                  onClick={() => {
                    setActiveFolder(folder.name)
                    setUploadFolder(folder.name)
                    fetchMedia(folder.name, search, 1)
                  }}
                >
                  <span className="text-capitalize fs-13 text-truncate me-2">{folder.name}</span>
                  <Badge bg={activeFolder === folder.name ? 'light' : 'secondary'} text={activeFolder === folder.name ? 'dark' : undefined}>
                    {folder.count}
                  </Badge>
                </button>
              ))}
            </div>
          </CardBody>
        </Card>
      </Col>

      <Col lg={9}>
        <div className="d-flex align-items-center gap-2 flex-wrap mb-3">
          <div className="me-auto">
            <strong>{personal ? 'My files' : 'Site library'}</strong>
            <span className="ms-2 text-muted small">{formatBytes(stored)} stored</span>
            <div className="small text-muted">{personal
              ? 'Private until attached to a listing. Staff can review submitted photos. Published photos are public.'
              : 'Site uploads are public by link. Theme and external images are managed separately.'}</div>
          </div>
          <Button variant="outline-secondary" size="sm" disabled={loading} onClick={() => fetchMedia(activeFolder, search, page)}>Refresh</Button>
        </div>
        <Card className="mb-2">
          <CardBody className="py-2">
            <Row className="g-2 align-items-center">
              <Col md={5}>
                <Form
                  onSubmit={(e) => {
                    e.preventDefault()
                    fetchMedia(activeFolder, search, 1)
                  }}
                >
                  <InputGroup size="sm">
                    <Form.Control
                      placeholder="Search images..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                    <Button type="submit" variant="primary">
                      <IconifyIcon icon="ri:search-line" />
                    </Button>
                  </InputGroup>
                </Form>
              </Col>
              <Col md={4}>
                <InputGroup size="sm">
                  <InputGroup.Text>Folder</InputGroup.Text>
                  <Form.Control
                    value={uploadFolder}
                    onChange={(e) => setUploadFolder(e.target.value)}
                    placeholder="uploads"
                  />
                </InputGroup>
              </Col>
              <Col md={3} className="text-md-end">
                <label className="btn btn-sm btn-success w-100 mb-0 d-inline-flex align-items-center justify-content-center gap-1 cursor-pointer">
                  {uploading ? <Spinner size="sm" animation="border" /> : <IconifyIcon icon="ri:upload-cloud-2-line" />}
                  <span>{uploading ? `Uploading ${uploadProgress}...` : 'Upload Images'}</span>
                  <input
                    type="file"
                    multiple
                    accept={personal ? "image/jpeg,image/png,image/webp,image/gif" : "image/jpeg,image/png,image/webp,image/gif,image/svg+xml"}
                    hidden
                    disabled={uploading}
                    onChange={(e) => {
                      handleUploadFiles(e.target.files)
                      e.target.value = ''
                    }}
                  />
                </label>
              </Col>
            </Row>
          </CardBody>
        </Card>

        <Card className="mb-0">
          <CardHeader className="d-flex justify-content-between align-items-center py-2">
            <h5 className="card-title mb-0 text-capitalize fs-14">
              {activeFolder === 'all' ? 'All Media Assets' : `${activeFolder} Folder`} ({total})
            </h5>
            <span className="text-muted fs-12">
              Showing {startIndex}–{endIndex} of {total}
            </span>
          </CardHeader>
          <CardBody className="p-2">
            <div className="d-flex gap-2 flex-wrap align-items-center px-1 mb-2">
              <Form.Check id="select-optimizable" checked={!!eligible.length && selected.length === eligible.length}
                disabled={!eligible.length || loading} label="Select eligible on page"
                onChange={e => setSelected(e.target.checked ? eligible.map(item => item.id) : [])} />
              <Button size="sm" variant="primary" disabled={!selected.length || loading}
                onClick={() => setBatch(items.filter(item => selected.includes(item.id)))}>
                Analyze &amp; optimize ({selected.length})
              </Button>
              <small className="text-muted">Still JPEG, PNG, WebP · {personal ? '5 MB each, up to 6' : '10 MB each, up to 18'} · 30 MB total</small>
            </div>
            {loading ? (
              <div className="text-center py-5">
                <Spinner animation="border" variant="primary" />
              </div>
            ) : items.length === 0 ? (
              <div className="text-center text-muted py-5">No media files found.</div>
            ) : (
              <Row className="g-2">
                {items.map((item, idx) => (
                  <Col key={item.id} xs={6} sm={4} md={3} xl={2}>
                    <div className="border rounded p-1 h-100 d-flex flex-column justify-content-between bg-light-subtle">
                      <div>
                        <div
                          role="button"
                          tabIndex={0}
                          onClick={() => setPreviewIndex(idx)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') setPreviewIndex(idx)
                          }}
                          title="Click to view full image"
                          className="rounded overflow-hidden bg-light d-flex align-items-center justify-content-center mb-1 position-relative cursor-pointer"
                          style={{ height: 82, cursor: 'pointer' }}
                        >
                          <img
                            src={item.revision ? item.url + '?v=' + item.revision : item.url}
                            alt={item.altText || item.fileName}
                            style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'cover' }}
                            onLoad={(e) => {
                              const imgEl = e.currentTarget
                              if (imgEl.naturalWidth && imgEl.naturalHeight) {
                                setDimsMap((prev) =>
                                  prev[item.id]
                                    ? prev
                                    : { ...prev, [item.id]: { w: imgEl.naturalWidth, h: imgEl.naturalHeight } },
                                )
                              }
                            }}
                          />
                          <Badge
                            bg={item.source === 'upload' ? 'success' : 'secondary'}
                            className="position-absolute top-0 start-0 m-1"
                            style={{ fontSize: 9 }}
                          >
                            {item.source === 'upload' ? (item.revision ? 'Stored' : 'Legacy') : item.source === 'theme' ? 'Theme' : 'Link'}
                          </Badge>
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

                        <div className="fw-semibold fs-12 text-truncate px-1" title={item.fileName}>
                          {item.title || item.fileName}
                        </div>
                        <div className="text-muted px-1 text-truncate" style={{ fontSize: 10 }}>
                          {item.folder} • {formatBytes(item.sizeBytes)}
                        </div>
                        <div className="text-primary fw-medium px-1 mb-1 text-truncate" style={{ fontSize: 10 }}>
                          {dimsMap[item.id]
                            ? `${dimsMap[item.id].w}×${dimsMap[item.id].h}px • ${formatAspectRatio(dimsMap[item.id].w, dimsMap[item.id].h)}`
                            : 'Loading size...'}
                        </div>
                      </div>

                      <div className="d-flex flex-wrap gap-1 pt-1 px-1 border-top">
                        {canOptimize(item) && <input type="checkbox" aria-label={'Optimize ' + (item.title || item.fileName)}
                          checked={selected.includes(item.id)}
                          onChange={e => setSelected(e.target.checked ? [...selected, item.id] : selected.filter(id => id !== item.id))} />}
                        <Button
                          size="sm"
                          variant="light"
                          className="py-0 px-1"
                          onClick={() => setPreviewIndex(idx)}
                          title="View Full Image"
                        >
                          <IconifyIcon icon="ri:eye-line" width={13} height={13} />
                        </Button>
                        <Button
                          size="sm"
                          variant="light"
                          className="py-0 px-1"
                          onClick={() => handleCopyUrl(item.url)}
                          title="Copy URL"
                        >
                          <IconifyIcon icon="ri:file-copy-line" width={13} height={13} />
                        </Button>
                        <Button
                          size="sm"
                          variant="light"
                          className="py-0 px-1 text-primary"
                          hidden={personal}
                          onClick={() => setPhotoEditorItem(item)}
                          title="Crop & Resize Photo"
                        >
                          <IconifyIcon icon="ri:crop-line" width={13} height={13} />
                        </Button>
                        <Button
                          size="sm"
                          variant="light"
                          className="py-0 px-1"
                          onClick={() => openEditModal(item)}
                          title="Edit Info"
                        >
                          <IconifyIcon icon="ri:edit-line" width={13} height={13} />
                        </Button>
                        <Button
                          size="sm"
                          variant="soft-danger"
                          className="ms-auto py-0 px-1"
                          disabled={item.source === 'theme' || !!item.usedIn.length}
                          onClick={() => handleDelete(item)}
                          title="Delete"
                        >
                          <IconifyIcon icon="ri:delete-bin-line" width={13} height={13} />
                        </Button>
                      </div>
                    </div>
                  </Col>
                ))}
              </Row>
            )}
          </CardBody>

          {totalPages > 1 && (
            <CardFooter className="py-2 d-flex justify-content-between align-items-center flex-wrap gap-2">
              <span className="text-muted fs-12">
                Page {page} of {totalPages}
              </span>
              <Pagination size="sm" className="mb-0">
                <Pagination.Prev disabled={page <= 1} onClick={() => fetchMedia(activeFolder, search, page - 1)} />
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 2)
                  .map((p, idx, arr) => (
                    <span key={p} className="d-inline-flex">
                      {idx > 0 && p - arr[idx - 1] > 1 && <Pagination.Ellipsis disabled />}
                      <Pagination.Item active={p === page} onClick={() => fetchMedia(activeFolder, search, p)}>
                        {p}
                      </Pagination.Item>
                    </span>
                  ))}
                <Pagination.Next disabled={page >= totalPages} onClick={() => fetchMedia(activeFolder, search, page + 1)} />
              </Pagination>
            </CardFooter>
          )}
        </Card>
      </Col>

      <Modal show={!!editingItem} onHide={() => setEditingItem(null)} centered>
        <Form onSubmit={handleSaveEdit}>
          <Modal.Header closeButton>
            <Modal.Title>Edit Media Details</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <Form.Group className="mb-3">
              <Form.Label>Title</Form.Label>
              <Form.Control value={editTitle} onChange={(e) => setEditTitle(e.target.value)} />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Alt Text (SEO)</Form.Label>
              <Form.Control value={editAlt} onChange={(e) => setEditAlt(e.target.value)} />
            </Form.Group>
            <Form.Group>
              <Form.Label>Folder</Form.Label>
              <Form.Control value={editFolder} onChange={(e) => setEditFolder(e.target.value)} />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            {editingItem && !personal && (
              <Button
                variant="outline-primary"
                className="me-auto"
                onClick={() => {
                  const target = editingItem
                  setEditingItem(null)
                  setPhotoEditorItem(target)
                }}
              >
                <IconifyIcon icon="ri:crop-line" className="me-1" />
                Open Photo Studio
              </Button>
            )}
            <Button variant="light" onClick={() => setEditingItem(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={savingEdit}>
              {savingEdit ? 'Saving...' : 'Save Changes'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      {previewIndex !== null && items[previewIndex] && (() => {
        const current = items[previewIndex]
        const dims = dimsMap[current.id]
        const previewSrc = current.revision ? `${current.url}?v=${current.revision}` : current.url
        return (
          <Modal show centered size="xl" onHide={() => setPreviewIndex(null)}>
            <Modal.Header closeButton className="py-2">
              <Modal.Title className="fs-15 text-truncate">
                {current.title || current.fileName}
              </Modal.Title>
            </Modal.Header>
            <Modal.Body className="bg-dark-subtle p-2 text-center position-relative">
              <img
                src={previewSrc}
                alt={current.altText || current.fileName}
                className="img-fluid rounded"
                style={{ maxHeight: '72vh', objectFit: 'contain' }}
              />
              {items.length > 1 && (
                <div className="d-flex justify-content-between align-items-center mt-2 px-2">
                  <Button
                    size="sm"
                    variant="light"
                    disabled={previewIndex <= 0}
                    onClick={() => setPreviewIndex((prev) => (prev !== null && prev > 0 ? prev - 1 : prev))}
                  >
                    <IconifyIcon icon="ri:arrow-left-s-line" className="me-1" />
                    Prev
                  </Button>
                  <span className="fs-12 text-muted">
                    {previewIndex + 1} / {items.length}
                  </span>
                  <Button
                    size="sm"
                    variant="light"
                    disabled={previewIndex >= items.length - 1}
                    onClick={() => setPreviewIndex((prev) => (prev !== null && prev < items.length - 1 ? prev + 1 : prev))}
                  >
                    Next
                    <IconifyIcon icon="ri:arrow-right-s-line" className="ms-1" />
                  </Button>
                </div>
              )}
            </Modal.Body>
            <Modal.Footer className="py-2 justify-content-between flex-wrap gap-2">
              <div className="fs-12 text-muted">
                <span>Folder: <strong>{current.folder}</strong></span>
                <span className="mx-2">•</span>
                <span>Size: <strong>{formatBytes(current.sizeBytes)}</strong></span>
                {dims && (
                  <>
                    <span className="mx-2">•</span>
                    <span>Resolution: <strong>{dims.w} × {dims.h}px</strong></span>
                  </>
                )}
              </div>
              <div className="d-flex gap-2">
                <Button size="sm" variant="light" onClick={() => handleCopyUrl(current.url)}>
                  <IconifyIcon icon="ri:file-copy-line" className="me-1" />
                  Copy URL
                </Button>
                {!personal && (
                  <Button
                    size="sm"
                    variant="outline-primary"
                    onClick={() => {
                      setPreviewIndex(null)
                      setPhotoEditorItem(current)
                    }}
                  >
                    <IconifyIcon icon="ri:crop-line" className="me-1" />
                    Photo Studio
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => {
                    setPreviewIndex(null)
                    openEditModal(current)
                  }}
                >
                  Edit Info
                </Button>
              </div>
            </Modal.Footer>
          </Modal>
        )
      })()}

      {batch.length > 0 && <OptimizeImages items={batch} endpoint={endpoint}
        onClose={() => setBatch([])} onSaved={() => fetchMedia(activeFolder, search, page)} />}
      {!personal && <PhotoEditorModal
        show={!!photoEditorItem}
        imageUrl={photoEditorItem?.url || ''}
        initialTitle={photoEditorItem?.title || photoEditorItem?.fileName}
        folder={photoEditorItem?.folder || 'uploads'}
        onHide={() => setPhotoEditorItem(null)}
        onSaved={() => {
          fetchMedia(activeFolder, search, 1)
        }}
      />}
    </Row>
  )
}
