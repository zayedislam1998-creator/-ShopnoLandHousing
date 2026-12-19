'use client'

import OptimizeImages, { canOptimize } from '@/components/media/OptimizeImages'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Badge, Button, Card, CardBody, CardFooter, CardHeader, Col, Form, InputGroup, Modal, Pagination, Row, Spinner } from 'react-bootstrap'
import { toast } from 'react-toastify'
import IconifyIcon from '@admin/components/wrappers/IconifyIcon'
import type { FolderCount, MediaItem } from '@admin/components/media/MediaPickerModal'
import PhotoEditorModal from '@admin/components/media/PhotoEditorModal'
import { formatAspectRatio, formatBytes } from '@/lib/media-types'

const PAGE_LIMIT = 18

type DuplicateGroup = {
  sha256: string
  sizeBytes: number
  items: MediaItem[]
}

function sanitizeLocalFolder(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return cleaned && !['all', 'member-submissions'].includes(cleaned) ? cleaned.slice(0, 64) : ''
}

function formatBdDate(iso: string, compact = false): string {
  try {
    const dt = new Date(iso)
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Dhaka',
      day: '2-digit',
      month: 'short',
      ...(compact ? {} : { year: 'numeric' }),
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(dt)
  } catch {
    return iso.slice(0, 10)
  }
}

export default function MediaManagerClient({ personal = false }: { personal?: boolean }) {
  const endpoint = personal ? '/api/account/media' : '/api/admin/media'
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [selected, setSelected] = useState<string[]>([])
  const [batch, setBatch] = useState<MediaItem[]>([])
  const [stored, setStored] = useState(0)
  const [items, setItems] = useState<MediaItem[]>([])
  const [folders, setFolders] = useState<FolderCount[]>([])
  const [customFolders, setCustomFolders] = useState<string[]>([])
  const [activeFolder, setActiveFolder] = useState('all')
  const [uploadFolder, setUploadFolder] = useState(personal ? 'listings' : 'uploads')
  const [creatingFolder, setCreatingFolder] = useState(false)
  const [newFolderName, setNewFolderName] = useState('')

  const [search, setSearch] = useState('')
  const [datePreset, setDatePreset] = useState<'all' | 'today' | 'older' | 'exact'>('all')
  const [exactDate, setExactDate] = useState('')
  const [usageFilter, setUsageFilter] = useState<'all' | 'used' | 'unused'>('all')
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'largest' | 'smallest' | 'name'>('newest')

  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [bulkDeleting, setBulkDeleting] = useState(false)
  const [uploadProgress, setUploadProgress] = useState('')
  const [dragActive, setDragActive] = useState(false)

  const [editingItem, setEditingItem] = useState<MediaItem | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editAlt, setEditAlt] = useState('')
  const [editFolder, setEditFolder] = useState('')
  const [savingEdit, setSavingEdit] = useState(false)
  const [dimsMap, setDimsMap] = useState<Record<string, { w: number; h: number }>>({})
  const [photoEditorItem, setPhotoEditorItem] = useState<MediaItem | null>(null)
  const [previewIndex, setPreviewIndex] = useState<number | null>(null)

  const [showDuplicates, setShowDuplicates] = useState(false)
  const [dupLoading, setDupLoading] = useState(false)
  const [dupGroups, setDupGroups] = useState<DuplicateGroup[]>([])
  const [dupMeta, setDupMeta] = useState({ totalDuplicates: 0, reclaimableBytes: 0 })

  const allFolderOptions = useMemo(() => {
    const names = new Set<string>(folders.map((f) => f.name))
    for (const c of customFolders) names.add(c)
    if (names.size === 0) names.add(personal ? 'listings' : 'uploads')
    return Array.from(names).sort()
  }, [folders, customFolders, personal])

  const mergedFolders = useMemo(() => {
    const map = new Map(folders.map((f) => [f.name, f]))
    for (const name of customFolders) {
      if (!map.has(name)) map.set(name, { name, count: 0, bytes: 0 })
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name))
  }, [folders, customFolders])

  const fetchMedia = useCallback(async (
    opts?: {
      folder?: string
      query?: string
      pageNum?: number
      sync?: boolean
      preset?: 'all' | 'today' | 'older' | 'exact'
      date?: string
      usage?: 'all' | 'used' | 'unused'
      sort?: 'newest' | 'oldest' | 'largest' | 'smallest' | 'name'
    },
  ) => {
    const folder = opts?.folder ?? activeFolder
    const query = opts?.query ?? search
    const pageNum = opts?.pageNum ?? page
    const sync = opts?.sync ?? false
    const preset = opts?.preset ?? datePreset
    const date = opts?.date ?? exactDate
    const usage = opts?.usage ?? usageFilter
    const sort = opts?.sort ?? sortBy

    if (sync) setSyncing(true)
    else setLoading(true)

    try {
      const params = new URLSearchParams()
      if (folder && folder !== 'all') params.set('folder', folder)
      if (query.trim()) params.set('q', query.trim())
      if (preset === 'exact' && date) params.set('date', date)
      else if (preset === 'today' || preset === 'older') params.set('datePreset', preset)
      if (usage !== 'all') params.set('usage', usage)
      if (sort !== 'newest') params.set('sort', sort)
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
  }, [endpoint, activeFolder, search, page, datePreset, exactDate, usageFilter, sortBy])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Load remote media on entry.
    fetchMedia({ folder: 'all', query: '', pageNum: 1 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endpoint])

  const loadDuplicates = useCallback(async () => {
    setDupLoading(true)
    setShowDuplicates(true)
    try {
      const res = await fetch(`${endpoint}?duplicates=1`)
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to scan duplicates')
      setDupGroups(data.groups ?? [])
      setDupMeta({
        totalDuplicates: Number(data.totalDuplicates ?? 0),
        reclaimableBytes: Number(data.reclaimableBytes ?? 0),
      })
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not scan duplicates')
    } finally {
      setDupLoading(false)
    }
  }, [endpoint])

  const handleCreateFolder = (e: React.FormEvent) => {
    e.preventDefault()
    const clean = sanitizeLocalFolder(newFolderName)
    if (!clean) {
      toast.warning('Enter a valid folder name (letters, numbers, dash, underscore)')
      return
    }
    setCustomFolders((prev) => (prev.includes(clean) ? prev : [...prev, clean]))
    setActiveFolder(clean)
    setUploadFolder(clean)
    setNewFolderName('')
    setCreatingFolder(false)
    fetchMedia({ folder: clean, pageNum: 1 })
    toast.success(`Folder "${clean}" ready. Upload images into it anytime.`)
  }

  const handleUploadFiles = async (files: FileList | File[] | null) => {
    if (!files || files.length === 0) return
    const fileArr = Array.from(files)
    const targetFolder = sanitizeLocalFolder(uploadFolder) || (personal ? 'listings' : 'uploads')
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
        toast.success(`Uploaded ${uploaded.length} of ${fileArr.length} file(s) to "${targetFolder}"`)
        const optimizable = uploaded.filter(canOptimize)
        if (optimizable.length > 0) setBatch(optimizable)
        setSearch('')
        const nextFolder = uploaded[0]?.folder || targetFolder
        setActiveFolder(nextFolder)
        setUploadFolder(nextFolder)
        setCustomFolders((prev) => prev.filter((name) => name !== nextFolder))
        await fetchMedia({ folder: nextFolder, query: '', pageNum: 1 })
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
      await fetchMedia({ pageNum: page })
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Update failed')
    } finally {
      setSavingEdit(false)
    }
  }

  const handleDelete = async (item: MediaItem, fromDuplicates = false) => {
    if (!window.confirm(`Permanently remove "${item.title || item.fileName}" from the library?`)) return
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
    await fetchMedia({ pageNum: !fromDuplicates && items.length === 1 ? Math.max(page - 1, 1) : page })
    if (fromDuplicates) await loadDuplicates()
  }

  const handleBulkDelete = async () => {
    const deletable = items.filter((item) => selected.includes(item.id) && item.source !== 'theme' && item.usedIn.length === 0)
    if (deletable.length === 0) {
      toast.warning('No unused files selected. In-use and theme files are protected.')
      return
    }
    if (!window.confirm(`Permanently delete ${deletable.length} unused file(s)? Files in use will be skipped.`)) return
    setBulkDeleting(true)
    try {
      const res = await fetch(endpoint, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: deletable.map((item) => item.id) }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Bulk delete failed')
      if (data.deleted > 0) toast.success(`Deleted ${data.deleted} unused file(s)`)
      if (data.skipped?.length) toast.warning(`Skipped ${data.skipped.length} protected/in-use file(s)`)
      await fetchMedia({ pageNum: 1 })
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Bulk delete failed')
    } finally {
      setBulkDeleting(false)
    }
  }

  const resetFilters = () => {
    setSearch('')
    setDatePreset('all')
    setExactDate('')
    setUsageFilter('all')
    setSortBy('newest')
    fetchMedia({ query: '', preset: 'all', date: '', usage: 'all', sort: 'newest', pageNum: 1 })
  }

  const hasActiveFilters = Boolean(search.trim() || datePreset !== 'all' || exactDate || usageFilter !== 'all' || sortBy !== 'newest')
  const eligible = items.filter(canOptimize)
  const unusedOnPage = items.filter((item) => item.source !== 'theme' && item.usedIn.length === 0)
  const selectedOptimizable = items.filter((item) => selected.includes(item.id) && canOptimize(item))
  const selectedUnused = items.filter((item) => selected.includes(item.id) && item.source !== 'theme' && item.usedIn.length === 0)
  const totalAllCount = folders.reduce((sum, f) => sum + f.count, 0)
  const startIndex = total === 0 ? 0 : (page - 1) * PAGE_LIMIT + 1
  const endIndex = Math.min(total, page * PAGE_LIMIT)

  return (
    <Row
      className="g-3"
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('Files')) {
          e.preventDefault()
          setDragActive(true)
        }
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setDragActive(false)
      }}
      onDrop={(e) => {
        e.preventDefault()
        setDragActive(false)
        if (e.dataTransfer.files?.length) handleUploadFiles(e.dataTransfer.files)
      }}
    >
      <Col lg={3}>
        <Card className="mb-0 shadow-sm border-0">
          <CardHeader className="d-flex justify-content-between align-items-center py-2 px-3 bg-white border-bottom">
            <div className="d-flex align-items-center gap-1">
              <IconifyIcon icon="ri:folder-3-line" className="text-primary" width={16} height={16} />
              <h5 className="card-title mb-0 fs-14">Folders</h5>
            </div>
            <div className="d-flex gap-1">
              <Button
                size="sm"
                variant="success"
                className="py-1 px-2"
                onClick={() => setCreatingFolder((prev) => !prev)}
                title="Create new folder"
              >
                <IconifyIcon icon="ri:folder-add-line" width={14} height={14} />
                <span className="ms-1">New</span>
              </Button>
              {!personal && (
                <Button
                  size="sm"
                  variant="outline-secondary"
                  className="py-1 px-2"
                  disabled={syncing}
                  onClick={() => fetchMedia({ pageNum: 1, sync: true })}
                  title="Scan built-in theme images"
                >
                  {syncing ? <Spinner size="sm" animation="border" /> : <IconifyIcon icon="ri:refresh-line" width={14} height={14} />}
                </Button>
              )}
            </div>
          </CardHeader>

          <CardBody className="p-2" style={{ maxHeight: 'calc(100vh - 220px)', overflowY: 'auto' }}>
            {creatingFolder && (
              <Form onSubmit={handleCreateFolder} className="p-2 mb-2 rounded bg-light border">
                <Form.Label className="fs-11 fw-semibold text-muted mb-1">New folder name</Form.Label>
                <InputGroup size="sm">
                  <Form.Control
                    autoFocus
                    placeholder="e.g. banners, products"
                    value={newFolderName}
                    onChange={(e) => setNewFolderName(e.target.value)}
                  />
                  <Button type="submit" variant="primary">Create</Button>
                  <Button type="button" variant="light" onClick={() => setCreatingFolder(false)}>×</Button>
                </InputGroup>
                <div className="text-muted mt-1" style={{ fontSize: 10 }}>
                  Folder stays active for uploads.
                </div>
              </Form>
            )}

            <div className="list-group list-group-flush">
              <button
                type="button"
                className={`list-group-item list-group-item-action rounded py-2 px-2 mb-1 d-flex justify-content-between align-items-center border-0 ${
                  activeFolder === 'all' ? 'active' : ''
                }`}
                onClick={() => {
                  setActiveFolder('all')
                  fetchMedia({ folder: 'all', pageNum: 1 })
                }}
              >
                <span className="d-flex align-items-center gap-2 fs-13">
                  <IconifyIcon icon="ri:gallery-line" width={15} height={15} />
                  <span>All Media</span>
                </span>
                <Badge bg={activeFolder === 'all' ? 'light' : 'secondary'} text={activeFolder === 'all' ? 'dark' : undefined}>
                  {totalAllCount}
                </Badge>
              </button>

              {mergedFolders.map((folder) => {
                const isActive = activeFolder === folder.name
                return (
                  <button
                    key={folder.name}
                    type="button"
                    className={`list-group-item list-group-item-action rounded py-2 px-2 mb-1 d-flex justify-content-between align-items-center border-0 ${
                      isActive ? 'active' : ''
                    }`}
                    onClick={() => {
                      setActiveFolder(folder.name)
                      setUploadFolder(folder.name)
                      fetchMedia({ folder: folder.name, pageNum: 1 })
                    }}
                  >
                    <span className="d-flex align-items-center gap-2 text-truncate me-2">
                      <IconifyIcon icon={isActive ? 'ri:folder-open-line' : 'ri:folder-line'} width={15} height={15} className="flex-shrink-0" />
                      <span className="text-truncate text-start">
                        <span className="d-block text-capitalize fs-13 fw-medium">{folder.name}</span>
                        <span className={`d-block ${isActive ? 'text-white-50' : 'text-muted'}`} style={{ fontSize: 10 }}>
                          {folder.count === 0 ? 'Empty folder' : formatBytes(folder.bytes ?? 0)}
                        </span>
                      </span>
                    </span>
                    <Badge bg={isActive ? 'light' : 'secondary'} text={isActive ? 'dark' : undefined}>
                      {folder.count}
                    </Badge>
                  </button>
                )
              })}
            </div>
          </CardBody>
        </Card>
      </Col>

      <Col lg={9}>
        <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap mb-2">
          <div>
            <div className="d-flex align-items-center gap-2 flex-wrap">
              <h5 className="mb-0 fw-semibold">{personal ? 'My Files' : 'Site Media Library'}</h5>
              <Badge bg="light" text="dark" className="border fw-normal">
                {formatBytes(stored)} stored
              </Badge>
              <Badge bg="light" text="dark" className="border fw-normal">
                {totalAllCount} total files
              </Badge>
            </div>
            <div className="small text-muted">
              {personal
                ? 'Private until attached to a listing. Published listing photos are public.'
                : 'Drag & drop images anywhere here, filter by date/usage, find duplicates, or optimize in bulk.'}
            </div>
          </div>

          <div className="d-flex gap-2 flex-wrap">
            <Button variant="outline-warning" size="sm" onClick={loadDuplicates} disabled={dupLoading}>
              <IconifyIcon icon="ri:file-copy-2-line" className="me-1" width={14} height={14} />
              Find Duplicates
            </Button>
            <Button variant="outline-secondary" size="sm" disabled={loading} onClick={() => fetchMedia({ pageNum: page })}>
              <IconifyIcon icon="ri:refresh-line" className="me-1" width={14} height={14} />
              Refresh
            </Button>
            <Button variant="success" size="sm" disabled={uploading} onClick={() => fileInputRef.current?.click()}>
              {uploading ? <Spinner size="sm" animation="border" className="me-1" /> : <IconifyIcon icon="ri:upload-cloud-2-line" className="me-1" width={14} height={14} />}
              {uploading ? `Uploading ${uploadProgress}...` : 'Upload Images'}
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept={personal ? 'image/jpeg,image/png,image/webp,image/gif' : 'image/jpeg,image/png,image/webp,image/gif,image/svg+xml'}
              hidden
              disabled={uploading}
              onChange={(e) => {
                handleUploadFiles(e.target.files)
                e.target.value = ''
              }}
            />
          </div>
        </div>

        <Card className="mb-2 border-0 shadow-sm">
          <CardBody className="py-2 px-3">
            <Row className="g-2 align-items-center">
              <Col md={4}>
                <Form
                  onSubmit={(e) => {
                    e.preventDefault()
                    fetchMedia({ query: search, pageNum: 1 })
                  }}
                >
                  <InputGroup size="sm">
                    <Form.Control
                      placeholder="Search name, title, alt..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                    <Button type="submit" variant="primary" title="Search">
                      <IconifyIcon icon="ri:search-line" width={14} height={14} />
                    </Button>
                  </InputGroup>
                </Form>
              </Col>

              <Col sm={6} md={2}>
                <Form.Select
                  size="sm"
                  aria-label="Filter by upload date"
                  value={datePreset}
                  onChange={(e) => {
                    const next = e.target.value as 'all' | 'today' | 'older' | 'exact'
                    setDatePreset(next)
                    if (next !== 'exact') {
                      setExactDate('')
                      fetchMedia({ preset: next, date: '', pageNum: 1 })
                    }
                  }}
                >
                  <option value="all">All dates</option>
                  <option value="today">Today (BD)</option>
                  <option value="older">Older than today</option>
                  <option value="exact">Pick a date...</option>
                </Form.Select>
              </Col>

              {datePreset === 'exact' && (
                <Col sm={6} md={2}>
                  <Form.Control
                    size="sm"
                    type="date"
                    aria-label="Specific upload date"
                    value={exactDate}
                    onChange={(e) => {
                      const val = e.target.value
                      setExactDate(val)
                      if (val) fetchMedia({ preset: 'exact', date: val, pageNum: 1 })
                    }}
                  />
                </Col>
              )}

              <Col sm={6} md={datePreset === 'exact' ? 2 : 2}>
                <Form.Select
                  size="sm"
                  aria-label="Filter by usage"
                  value={usageFilter}
                  onChange={(e) => {
                    const next = e.target.value as 'all' | 'used' | 'unused'
                    setUsageFilter(next)
                    fetchMedia({ usage: next, pageNum: 1 })
                  }}
                >
                  <option value="all">All usage</option>
                  <option value="used">In use only</option>
                  <option value="unused">Unused only</option>
                </Form.Select>
              </Col>

              <Col sm={6} md={2}>
                <Form.Select
                  size="sm"
                  aria-label="Sort files"
                  value={sortBy}
                  onChange={(e) => {
                    const next = e.target.value as 'newest' | 'oldest' | 'largest' | 'smallest' | 'name'
                    setSortBy(next)
                    fetchMedia({ sort: next, pageNum: 1 })
                  }}
                >
                  <option value="newest">Newest first</option>
                  <option value="oldest">Oldest first</option>
                  <option value="largest">Largest size</option>
                  <option value="smallest">Smallest size</option>
                  <option value="name">Name A–Z</option>
                </Form.Select>
              </Col>

              <Col md={datePreset === 'exact' ? 12 : 2}>
                <Form.Select
                  size="sm"
                  aria-label="Upload destination folder"
                  value={allFolderOptions.includes(uploadFolder) ? uploadFolder : allFolderOptions[0]}
                  onChange={(e) => setUploadFolder(e.target.value)}
                  title="Folder where new uploads are saved"
                >
                  {allFolderOptions.map((name) => (
                    <option key={name} value={name}>
                      Upload → {name}
                    </option>
                  ))}
                </Form.Select>
              </Col>
            </Row>
            {hasActiveFilters && (
              <div className="mt-2 pt-2 border-top d-flex align-items-center justify-content-between flex-wrap gap-2">
                <small className="text-muted">Filtered view active — showing {total} matching file(s).</small>
                <Button size="sm" variant="link" className="p-0 text-decoration-none" onClick={resetFilters}>
                  Clear all filters
                </Button>
              </div>
            )}
          </CardBody>
        </Card>

        <Card className={`mb-0 border-0 shadow-sm position-relative ${dragActive ? 'border border-2 border-success' : ''}`}>
          {dragActive && (
            <div
              className="position-absolute top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center rounded"
              style={{ background: 'rgba(16, 185, 129, 0.14)', zIndex: 10, border: '2px dashed #10b981', pointerEvents: 'none' }}
            >
              <div className="bg-white rounded-3 px-4 py-3 shadow-sm fw-semibold text-success">
                Drop images to upload into &ldquo;{uploadFolder}&rdquo;
              </div>
            </div>
          )}

          <CardHeader className="d-flex justify-content-between align-items-center flex-wrap gap-2 py-2 px-3 bg-white border-bottom">
            <div className="d-flex align-items-center gap-2 flex-wrap">
              <h5 className="card-title mb-0 text-capitalize fs-14">
                {activeFolder === 'all' ? 'All Media' : `${activeFolder}`} ({total})
              </h5>
              <span className="text-muted fs-12">
                Showing {startIndex}–{endIndex}
              </span>
            </div>

            <div className="d-flex gap-2 flex-wrap align-items-center">
              <Button
                size="sm"
                variant="outline-primary"
                className="py-1 px-2"
                disabled={!eligible.length || loading}
                onClick={() => setSelected(eligible.map((item) => item.id))}
              >
                Select eligible ({eligible.length})
              </Button>
              <Button
                size="sm"
                variant="outline-danger"
                className="py-1 px-2"
                disabled={!unusedOnPage.length || loading}
                onClick={() => setSelected(unusedOnPage.map((item) => item.id))}
              >
                Select unused ({unusedOnPage.length})
              </Button>
              {selected.length > 0 && (
                <Button size="sm" variant="light" className="py-1 px-2" onClick={() => setSelected([])}>
                  Clear
                </Button>
              )}
              <Button
                size="sm"
                variant="primary"
                disabled={!selectedOptimizable.length || loading}
                onClick={() => setBatch(selectedOptimizable)}
              >
                Analyze &amp; optimize ({selectedOptimizable.length})
              </Button>
              <Button
                size="sm"
                variant="danger"
                disabled={!selectedUnused.length || loading || bulkDeleting}
                onClick={handleBulkDelete}
              >
                {bulkDeleting ? 'Deleting...' : `Delete unused (${selectedUnused.length})`}
              </Button>
            </div>
          </CardHeader>

          <CardBody className="p-2">
            {loading ? (
              <div className="text-center py-5">
                <Spinner animation="border" variant="primary" />
              </div>
            ) : items.length === 0 ? (
              <div className="text-center text-muted py-5">
                <IconifyIcon icon="ri:image-add-line" width={36} height={36} className="mb-2 opacity-50" />
                <div>No media files found in this view.</div>
                <small>Drag &amp; drop images here or click &ldquo;Upload Images&rdquo;.</small>
              </div>
            ) : (
              <Row className="g-2">
                {items.map((item, idx) => {
                  const isChecked = selected.includes(item.id)
                  const isUsed = item.usedIn.length > 0
                  const dims = dimsMap[item.id]
                  return (
                    <Col key={item.id} xs={6} sm={4} md={3} xl={2}>
                      <div
                        className={`border rounded-3 p-1 h-100 d-flex flex-column justify-content-between bg-white ${
                          isChecked ? 'border-primary shadow-sm' : ''
                        }`}
                      >
                        <div>
                          <div
                            role="button"
                            tabIndex={0}
                            onClick={() => setPreviewIndex(idx)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') setPreviewIndex(idx)
                            }}
                            title="Click to view full image"
                            className="rounded-2 overflow-hidden bg-light d-flex align-items-center justify-content-center mb-1 position-relative"
                            style={{ aspectRatio: '1 / 1', cursor: 'pointer' }}
                          >
                            <img
                              src={item.revision ? item.url + '?v=' + item.revision : item.url}
                              alt={item.altText || item.fileName}
                              style={{ width: '100%', height: '100%', objectFit: 'contain' }}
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
                            <div
                              className="position-absolute top-0 start-0 m-1 d-flex align-items-center gap-1"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <input
                                type="checkbox"
                                className="form-check-input m-0 shadow-sm"
                                aria-label={'Select ' + (item.title || item.fileName)}
                                checked={isChecked}
                                onChange={(e) =>
                                  setSelected((prev) =>
                                    e.target.checked ? [...prev, item.id] : prev.filter((id) => id !== item.id),
                                  )
                                }
                              />
                              <Badge
                                bg={item.source === 'upload' ? 'success' : 'secondary'}
                                style={{ fontSize: 9 }}
                              >
                                {item.source === 'upload' ? (item.revision ? 'Stored' : 'Legacy') : item.source === 'theme' ? 'Theme' : 'Link'}
                              </Badge>
                            </div>
                            <Badge
                              bg={isUsed ? 'info' : 'warning'}
                              text={isUsed ? undefined : 'dark'}
                              className="position-absolute top-0 end-0 m-1"
                              style={{ fontSize: 9 }}
                              title={isUsed ? item.usedIn.map((u) => `${u.module}: ${u.label}`).join(', ') : 'Not linked anywhere'}
                            >
                              {isUsed ? `${item.usedIn.length}×` : 'Unused'}
                            </Badge>
                          </div>

                          <div className="fw-semibold fs-12 text-truncate px-1" title={item.fileName}>
                            {item.title || item.fileName}
                          </div>
                          <div className="text-muted px-1 text-truncate" style={{ fontSize: 10 }}>
                            {item.folder} • {formatBytes(item.sizeBytes)}
                          </div>
                          <div className="text-primary fw-medium px-1 text-truncate" style={{ fontSize: 10 }}>
                            {dims ? `${dims.w}×${dims.h}px • ${formatAspectRatio(dims.w, dims.h)}` : 'Loading...'}
                          </div>
                          <div className="text-muted px-1 mb-1 text-truncate" style={{ fontSize: 10 }} title={formatBdDate(item.createdAt)}>
                            <IconifyIcon icon="ri:calendar-line" width={10} height={10} className="me-1" />
                            {formatBdDate(item.createdAt, true)}
                          </div>
                        </div>

                        <div className="d-flex flex-wrap gap-1 pt-1 px-1 border-top">
                          <Button
                            size="sm"
                            variant="light"
                            className="py-0 px-1"
                            onClick={() => setPreviewIndex(idx)}
                            title="Preview"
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
                          {!personal && (
                            <Button
                              size="sm"
                              variant="light"
                              className="py-0 px-1 text-primary"
                              onClick={() => setPhotoEditorItem(item)}
                              title="Crop & Resize (Photo Studio)"
                            >
                              <IconifyIcon icon="ri:crop-line" width={13} height={13} />
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="light"
                            className="py-0 px-1"
                            onClick={() => openEditModal(item)}
                            title="Edit info / Move folder"
                          >
                            <IconifyIcon icon="ri:edit-line" width={13} height={13} />
                          </Button>
                          <Button
                            size="sm"
                            variant="soft-danger"
                            className="ms-auto py-0 px-1"
                            disabled={item.source === 'theme' || isUsed}
                            onClick={() => handleDelete(item)}
                            title={item.source === 'theme' ? 'Built-in theme file' : isUsed ? 'In use — remove reference first' : 'Delete unused file'}
                          >
                            <IconifyIcon icon="ri:delete-bin-line" width={13} height={13} />
                          </Button>
                        </div>
                      </div>
                    </Col>
                  )
                })}
              </Row>
            )}
          </CardBody>

          {totalPages > 1 && (
            <CardFooter className="py-2 d-flex justify-content-between align-items-center flex-wrap gap-2 bg-white">
              <span className="text-muted fs-12">
                Page {page} of {totalPages}
              </span>
              <Pagination size="sm" className="mb-0">
                <Pagination.Prev disabled={page <= 1} onClick={() => fetchMedia({ pageNum: page - 1 })} />
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 2)
                  .map((p, idx, arr) => (
                    <span key={p} className="d-inline-flex">
                      {idx > 0 && p - arr[idx - 1] > 1 && <Pagination.Ellipsis disabled />}
                      <Pagination.Item active={p === page} onClick={() => fetchMedia({ pageNum: p })}>
                        {p}
                      </Pagination.Item>
                    </span>
                  ))}
                <Pagination.Next disabled={page >= totalPages} onClick={() => fetchMedia({ pageNum: page + 1 })} />
              </Pagination>
            </CardFooter>
          )}
        </Card>
      </Col>

      <Modal show={showDuplicates} onHide={() => setShowDuplicates(false)} size="lg" centered scrollable>
        <Modal.Header closeButton>
          <Modal.Title className="fs-16 d-flex align-items-center gap-2">
            <IconifyIcon icon="ri:file-copy-2-line" className="text-warning" />
            <span>Duplicate Finder</span>
            {!dupLoading && (
              <Badge bg={dupMeta.totalDuplicates > 0 ? 'warning' : 'success'} text={dupMeta.totalDuplicates > 0 ? 'dark' : undefined}>
                {dupMeta.totalDuplicates} extra • {formatBytes(dupMeta.reclaimableBytes)}
              </Badge>
            )}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {dupLoading ? (
            <div className="text-center py-4">
              <Spinner animation="border" variant="primary" />
            </div>
          ) : dupGroups.length === 0 ? (
            <div className="text-center py-4 text-success">
              <IconifyIcon icon="ri:checkbox-circle-line" width={36} height={36} className="mb-2" />
              <div className="fw-semibold">No exact duplicate images found!</div>
              <small className="text-muted">Every stored file has a unique SHA-256 fingerprint.</small>
            </div>
          ) : (
            <div className="d-flex flex-column gap-3">
              {dupGroups.map((group) => (
                <div key={group.sha256} className="border rounded-3 p-2 bg-light-subtle">
                  <div className="d-flex justify-content-between align-items-center mb-2 px-1">
                    <small className="fw-semibold">
                      {group.items.length} identical copies • {formatBytes(group.sizeBytes)} each
                    </small>
                    <code className="text-muted" style={{ fontSize: 10 }}>{group.sha256.slice(0, 12)}</code>
                  </div>
                  <Row className="g-2">
                    {group.items.map((dup) => (
                      <Col key={dup.id} sm={6}>
                        <div className="d-flex gap-2 p-2 bg-white border rounded align-items-center">
                          <img
                            src={dup.revision ? `${dup.url}?v=${dup.revision}` : dup.url}
                            alt={dup.fileName}
                            className="rounded border flex-shrink-0"
                            style={{ width: 52, height: 52, objectFit: 'contain' }}
                          />
                          <div className="min-w-0 flex-grow-1">
                            <div className="fs-12 fw-semibold text-truncate" title={dup.fileName}>
                              {dup.title || dup.fileName}
                            </div>
                            <div className="text-muted" style={{ fontSize: 10 }}>
                              {dup.folder} • {formatBdDate(dup.createdAt, true)}
                            </div>
                            <div className="mt-1 d-flex align-items-center gap-1">
                              {dup.usedIn.length > 0 ? (
                                <Badge bg="info" style={{ fontSize: 9 }}>Used {dup.usedIn.length}×</Badge>
                              ) : (
                                <Badge bg="warning" text="dark" style={{ fontSize: 9 }}>Unused</Badge>
                              )}
                            </div>
                          </div>
                          <Button
                            size="sm"
                            variant="soft-danger"
                            disabled={dup.source === 'theme' || dup.usedIn.length > 0}
                            onClick={() => handleDelete(dup, true)}
                            title={dup.usedIn.length > 0 ? 'Keep — currently in use' : 'Delete duplicate'}
                          >
                            <IconifyIcon icon="ri:delete-bin-line" width={14} height={14} />
                          </Button>
                        </div>
                      </Col>
                    ))}
                  </Row>
                </div>
              ))}
            </div>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button size="sm" variant="light" onClick={() => setShowDuplicates(false)}>Close</Button>
        </Modal.Footer>
      </Modal>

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
              <Form.Select value={editFolder} onChange={(e) => setEditFolder(e.target.value)}>
                {Array.from(new Set([...allFolderOptions, editFolder])).filter(Boolean).sort().map((name) => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </Form.Select>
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
            <Button variant="light" onClick={() => setEditingItem(null)}>Cancel</Button>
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
                style={{ maxHeight: '70vh', objectFit: 'contain' }}
              />
              {current.usedIn.length > 0 && (
                <div className="mt-2 bg-white border rounded px-3 py-2 text-start small">
                  <strong>Used in: </strong>
                  {current.usedIn.map((u) => `${u.module}: ${u.label}`).join(' · ')}
                </div>
              )}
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
                  <span className="fs-12 text-muted">{previewIndex + 1} / {items.length}</span>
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
                <span className="mx-2">•</span>
                <span>Uploaded: <strong>{formatBdDate(current.createdAt)}</strong></span>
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

      {batch.length > 0 && (
        <OptimizeImages
          items={batch}
          endpoint={endpoint}
          onClose={() => setBatch([])}
          onSaved={() => fetchMedia({ pageNum: page })}
        />
      )}
      {!personal && (
        <PhotoEditorModal
          show={!!photoEditorItem}
          imageUrl={photoEditorItem?.url || ''}
          initialTitle={photoEditorItem?.title || photoEditorItem?.fileName}
          folder={photoEditorItem?.folder || 'uploads'}
          onHide={() => setPhotoEditorItem(null)}
          onSaved={() => fetchMedia({ pageNum: 1 })}
        />
      )}
    </Row>
  )
}
