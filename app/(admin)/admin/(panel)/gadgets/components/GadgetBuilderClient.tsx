'use client'

import { useCallback, useEffect, useState } from 'react'
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  Col,
  Form,
  Modal,
  Row,
  Spinner,
} from 'react-bootstrap'
import { toast } from 'react-toastify'
import MediaPickerModal from '@admin/components/media/MediaPickerModal'
import IconifyIcon from '@admin/components/wrappers/IconifyIcon'
import {
  GADGET_META,
  baseGadgetKey,
  type GadgetContent,
  type GadgetItemContent,
  type PageGadgetRecord,
} from '@/components/gadgets/types'
import { SITE_PAGES, getRouteForPageSlug } from '@/lib/pages-meta'
import { HERO_ASPECT_OPTIONS } from '@/components/sections/hero-images'
import { defaultHeaderLogo, logoFields, normalizeHeaderLogo } from '@/lib/header-logo'
import { BRAND_LOGO_URL } from '@/lib/brand-media'
import MenuBuilderClient from '../../menus/components/MenuBuilderClient'

type PickerTarget =
  | { gadgetId: string; field: 'backgroundImage' }
  | { gadgetId: string; field: 'images'; index: number }
  | { gadgetId: string; field: 'appendImages' }
  | { gadgetId: string; field: 'itemImage'; itemIndex: number }
  | null

export default function GadgetBuilderClient() {
  const [selectedPage, setSelectedPage] = useState<string>('home')
  const [gadgets, setGadgets] = useState<PageGadgetRecord[]>([])
  const [headerStyle, setHeaderStyle] = useState(4)
  const [headerLogo, setHeaderLogo] = useState(defaultHeaderLogo)
  const [logoUrl, setLogoUrl] = useState(BRAND_LOGO_URL)
  const [logoChanged, setLogoChanged] = useState(false)
  const [footerStyle, setFooterStyle] = useState(4)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [pickerTarget, setPickerTarget] = useState<PickerTarget>(null)
  const [showMobilePreview, setShowMobilePreview] = useState(false)
  const [previewKey, setPreviewKey] = useState(0)
  const [builderTab, setBuilderTab] = useState<'sections' | 'menus'>('sections')

  // Drag-and-drop section reordering
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null)

  // Insert Section Modal
  const [insertAtIndex, setInsertAtIndex] = useState<number | null>(null)
  const [newSectionType, setNewSectionType] = useState<string>('cta')
  const [newSectionVariant, setNewSectionVariant] = useState<number>(4)
  const [newSectionTitle, setNewSectionTitle] = useState<string>('')
  const [inserting, setInserting] = useState(false)

  const loadGadgets = useCallback(async (pageSlug: string) => {
    setLoading(true)
    setExpandedId(null)
    try {
      const res = await fetch(`/api/admin/gadgets?pageSlug=${encodeURIComponent(pageSlug)}`)
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to load sections')
      setGadgets(
        (data.gadgets ?? []).map((g: PageGadgetRecord) => ({
          ...g,
          content: (g.content as GadgetContent) ?? {},
        })),
      )
      setHeaderLogo(normalizeHeaderLogo(data.headerLogo))
      setLogoUrl(data.settings?.logoUrl || data.settings?.logoLightUrl || BRAND_LOGO_URL)
      setLogoChanged(false)
      if (data.settings) {
        setHeaderStyle(Number(data.settings.headerStyle ?? 4))
        setFooterStyle(Number(data.settings.footerStyle ?? 4))
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not load sections')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Show loading while fetching the selected page gadgets.
    loadGadgets(selectedPage)
  }, [loadGadgets, selectedPage])

  const updateGadgetLocal = (id: string, patch: Partial<PageGadgetRecord>) => {
    setGadgets((prev) => prev.map((g) => (g.id === id ? { ...g, ...patch } : g)))
  }

  const persistImmediate = async (body: Record<string, unknown>, message: string) => {
    try {
      const res = await fetch('/api/admin/gadgets', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pageSlug: selectedPage, ...body }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to save')
      setPreviewKey((k) => k + 1)
      toast.success(message, { toastId: 'gadget-autosave', autoClose: 1800 })
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Update failed')
      await loadGadgets(selectedPage)
    }
  }

  const updateContentLocal = (id: string, contentPatch: Partial<GadgetContent>) => {
    setGadgets((prev) =>
      prev.map((g) => (g.id === id ? { ...g, content: { ...g.content, ...contentPatch } } : g)),
    )
  }

  const updateAndPersistContent = (
    gadget: PageGadgetRecord,
    contentPatch: Partial<GadgetContent>,
    message: string,
  ) => {
    const nextContent = { ...gadget.content, ...contentPatch }
    updateContentLocal(gadget.id, contentPatch)
    void persistImmediate({ id: gadget.id, content: nextContent }, message)
  }

  const updateItemLocal = (gadgetId: string, itemIdx: number, patch: Partial<GadgetItemContent>) => {
    setGadgets((prev) =>
      prev.map((g) => {
        if (g.id !== gadgetId) return g
        const list = [...(g.content.items ?? [])]
        list[itemIdx] = { ...(list[itemIdx] ?? {}), ...patch }
        return { ...g, content: { ...g.content, items: list } }
      }),
    )
  }

  const addItemLocal = (gadgetId: string) => {
    setGadgets((prev) =>
      prev.map((g) => {
        if (g.id !== gadgetId) return g
        const list = [...(g.content.items ?? []), { title: 'New Item', subtitle: '', href: '/properties', image: '' }]
        return { ...g, content: { ...g.content, items: list } }
      }),
    )
  }

  const removeItemLocal = (gadgetId: string, itemIdx: number) => {
    setGadgets((prev) =>
      prev.map((g) => {
        if (g.id !== gadgetId) return g
        const list = (g.content.items ?? []).filter((_, idx) => idx !== itemIdx)
        return { ...g, content: { ...g.content, items: list } }
      }),
    )
  }

  const loadCategoriesIntoGadget = async (gadgetId: string) => {
    try {
      const res = await fetch('/api/admin/categories?withCover=1')
      const data = await res.json().catch(() => null)
      if (!res.ok || !Array.isArray(data?.items)) {
        toast.error('Could not load categories')
        return
      }
      const mapped = (data.items as Array<{ name: string; slug: string; productCount: number; coverImage?: string }>).map((cat) => ({
        title: cat.name,
        subtitle: `${cat.productCount} Items`,
        href: `/properties?category=${encodeURIComponent(cat.slug)}`,
        image: cat.coverImage || '',
      }))
      setGadgets((prev) =>
        prev.map((g) => (g.id === gadgetId ? { ...g, content: { ...g.content, items: mapped } } : g)),
      )
      toast.success(`Loaded ${mapped.length} categories with their product images`)
    } catch {
      toast.error('Could not load categories')
    }
  }

  const moveGadget = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction
    if (targetIndex < 0 || targetIndex >= gadgets.length) return
    const next = [...gadgets]
    const [moved] = next.splice(index, 1)
    next.splice(targetIndex, 0, moved)
    setGadgets(next.map((g, i) => ({ ...g, sortOrder: i + 1 })))
  }

  const handleDropSection = (targetIndex: number) => {
    if (dragIndex === null || dragIndex === targetIndex) {
      setDragIndex(null)
      setDragOverIndex(null)
      return
    }
    const next = [...gadgets]
    const [moved] = next.splice(dragIndex, 1)
    next.splice(targetIndex, 0, moved)
    setGadgets(next.map((g, i) => ({ ...g, sortOrder: i + 1 })))
    setDragIndex(null)
    setDragOverIndex(null)
  }

  const handleSaveAll = async () => {
    setSaving(true)
    try {
      const payload = {
        pageSlug: selectedPage,
        headerStyle,
        ...(logoChanged ? { headerLogo } : {}),
        footerStyle,
        gadgets: gadgets.map((g, idx) => ({
          id: g.id,
          title: g.title,
          variant: g.variant,
          isActive: g.isActive,
          sortOrder: idx + 1,
          content: g.content,
        })),
      }

      const res = await fetch('/api/admin/gadgets', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to save')

      setGadgets(data.gadgets ?? gadgets)
      setLogoChanged(false)
      setPreviewKey((k) => k + 1)
      toast.success('Section layout saved & live site updated!')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  const openInsertModal = (index: number) => {
    setInsertAtIndex(index)
    setNewSectionType('cta')
    setNewSectionVariant(GADGET_META.cta.maxVariant)
    setNewSectionTitle('')
  }

  const handleInsertSection = async () => {
    if (insertAtIndex === null) return
    setInserting(true)
    try {
      const res = await fetch('/api/admin/gadgets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pageSlug: selectedPage,
          gadgetType: newSectionType,
          variant: newSectionVariant,
          title: newSectionTitle.trim() || undefined,
          insertIndex: insertAtIndex,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to insert section')

      setGadgets(data.gadgets ?? [])
      if (data.createdId) setExpandedId(data.createdId)
      setInsertAtIndex(null)
      setPreviewKey((k) => k + 1)
      toast.success('New section inserted!')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Insert failed')
    } finally {
      setInserting(false)
    }
  }

  const handleDeleteSection = async (gadget: PageGadgetRecord) => {
    if (gadgets.length <= 1) {
      toast.warning('At least 1 section must stay on the home page.')
      return
    }
    if (!window.confirm(`Remove section "${gadget.title}"? You can re-insert it anytime.`)) {
      return
    }
    try {
      const res = await fetch(
        `/api/admin/gadgets?id=${encodeURIComponent(gadget.id)}&pageSlug=${encodeURIComponent(selectedPage)}`,
        {
          method: 'DELETE',
        },
      )
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Delete failed')
      setGadgets(data.gadgets ?? [])
      setPreviewKey((k) => k + 1)
      toast.success('Section removed.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Delete failed')
    }
  }

  if (loading) {
    return (
      <div className="text-center py-5">
        <Spinner animation="border" variant="primary" />
      </div>
    )
  }

  const targetGadget = pickerTarget ? gadgets.find((g) => g.id === pickerTarget.gadgetId) : undefined
  const selectedInsertMeta = GADGET_META[newSectionType] ?? { maxVariant: 4, label: newSectionType }
  const activePageMeta = SITE_PAGES.find((p) => p.slug === selectedPage) ?? SITE_PAGES[0]
  const activeRoute = activePageMeta?.route || getRouteForPageSlug(selectedPage)

  return (
    <>
      <Card className="mb-3">
        <CardBody className="py-2">
          <div className="d-flex flex-wrap align-items-center gap-2 pb-2 mb-2 border-bottom">
            <span className="fs-12 fw-semibold text-muted me-1">Page:</span>
            {SITE_PAGES.map((pg) => (
              <Button
                key={pg.slug}
                size="sm"
                variant={selectedPage === pg.slug ? 'dark' : 'outline-secondary'}
                className="py-1 px-2 fs-12"
                onClick={() => {
                  setSelectedPage(pg.slug)
                  setBuilderTab('sections')
                }}
              >
                {pg.label}
              </Button>
            ))}
            <span className="ms-auto fs-12 text-muted d-none d-lg-inline">
              Route: <code>{activeRoute}</code>
            </span>
          </div>

          <Row className="g-2 align-items-center">
            <Col md={2}>
              <Form.Group>
                <Form.Label className="fs-12 mb-1">Active Header Style</Form.Label>
                <Form.Select
                  size="sm"
                  value={headerStyle}
                  onChange={(e) => {
                    const next = Number(e.target.value)
                    setHeaderStyle(next)
                    void persistImmediate({ headerStyle: next }, `Header Style ${next} activated`)
                  }}
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      Header Style {n}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Col>

            <Col md={2}>
              <Form.Group>
                <Form.Label className="fs-12 mb-1">Active Footer Style</Form.Label>
                <Form.Select
                  size="sm"
                  value={footerStyle}
                  onChange={(e) => {
                    const next = Number(e.target.value)
                    setFooterStyle(next)
                    void persistImmediate({ footerStyle: next }, `Footer Style ${next} activated`)
                  }}
                >
                  {[1, 2, 3, 4].map((n) => (
                    <option key={n} value={n}>
                      Footer Style {n}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Col>

            <Col md={3}>
              <Form.Label className="fs-12 mb-1 d-block">Builder Mode</Form.Label>
              <div className="btn-group btn-group-sm w-100" role="group" aria-label="Builder Mode">
                <Button
                  size="sm"
                  variant={builderTab === 'sections' ? 'primary' : 'outline-primary'}
                  onClick={() => setBuilderTab('sections')}
                >
                  <IconifyIcon icon="ri:layout-masonry-line" className="me-1" />
                  Sections ({gadgets.length})
                </Button>
                <Button
                  size="sm"
                  variant={builderTab === 'menus' ? 'primary' : 'outline-primary'}
                  onClick={() => setBuilderTab('menus')}
                >
                  <IconifyIcon icon="ri:menu-add-line" className="me-1" />
                  Menu Builder
                </Button>
              </div>
            </Col>

            <Col md={5} className="d-flex flex-wrap justify-content-md-end align-items-end gap-2 pt-md-3">
              {builderTab === 'sections' && (
                <Button size="sm" variant="outline-success" onClick={() => openInsertModal(gadgets.length)}>
                  <IconifyIcon icon="ri:add-circle-line" className="me-1" />
                  Add Section
                </Button>
              )}

              <Button
                size="sm"
                variant="outline-info"
                onClick={() => {
                  setPreviewKey((k) => k + 1)
                  setShowMobilePreview(true)
                }}
              >
                <IconifyIcon icon="ri:smartphone-line" className="me-1" />
                Mobile Preview
              </Button>

              <a href={activeRoute} target="_blank" rel="noreferrer" className="btn btn-sm btn-outline-secondary">
                <IconifyIcon icon="ri:external-link-line" className="me-1" />
                Open {activePageMeta?.label || 'Page'}
              </a>

              {builderTab === 'sections' && (
                <Button size="sm" variant="primary" disabled={saving} onClick={handleSaveAll}>
                  {saving ? (
                    <Spinner size="sm" animation="border" className="me-1" />
                  ) : (
                    <IconifyIcon icon="ri:save-line" className="me-1" />
                  )}
                  {saving ? 'Saving...' : 'Save & Publish'}
                </Button>
              )}
            </Col>
          </Row>
        </CardBody>
      </Card>

      {builderTab === 'menus' ? (
        <MenuBuilderClient headerStyle={headerStyle} footerStyle={footerStyle} />
      ) : (
        <div className="d-flex flex-column gap-2">
          <details className="card p-3 mb-1">
            <summary className="fw-semibold">Header Logo · All pages {logoChanged && ' · Unsaved'}</summary>
            <Row className="mt-2 g-3 align-items-center">
              <Col lg={6}>
                <fieldset disabled={saving || loading}>
                  {logoFields.map(({ key, label, min, max }) => (
                    <Form.Group controlId={`logo-${key}`} key={key}>
                      <Form.Label className="d-flex justify-content-between mb-0">
                        {label} <strong>{headerLogo[key]} px</strong>
                      </Form.Label>
                      <Form.Range min={min} max={max} value={headerLogo[key]} onChange={e => {
                        setHeaderLogo({ ...headerLogo, [key]: Number(e.target.value) })
                        setLogoChanged(true)
                      }} />
                    </Form.Group>
                  ))}
                  <Button size="sm" variant="outline-secondary" onClick={() => {
                    setHeaderLogo(defaultHeaderLogo)
                    setLogoChanged(true)
                  }}>Reset to defaults</Button>
                </fieldset>
              </Col>
              <Col lg={6}>
                {(['desktop', 'mobile'] as const).map(mode => (
                  <div key={mode} className="mb-2">
                    <small className="text-capitalize">{mode} preview</small>
                    <div className="rounded border bg-body-secondary pb-4">
                      <div className="bg-white d-flex align-items-center gap-3 px-3" style={{ paddingBlock: mode === 'desktop' ? 3 : 8 }}>
                        <div className={mode === 'desktop' ? 'bg-white border rounded-3 shadow-sm' : ''}
                          style={{ padding: headerLogo.padding, marginBottom: mode === 'desktop' ? -headerLogo.overhang : 0 }}>
                          <img src={logoUrl} alt="Header logo" style={{ display: 'block', width: 'auto', height: 'auto', maxHeight: headerLogo[mode], maxWidth: 150 }} />
                        </div>
                        <div className="flex-grow-1 rounded bg-light" style={{ height: 12 }} />
                      </div>
                    </div>
                  </div>
                ))}
              </Col>
            </Row>
          </details>
          <div className="d-flex justify-content-between align-items-center px-1">
            <small className="text-muted">
              Drag any section row to reorder, click <strong>+ Add Section Below</strong> to insert a new block anywhere, or click <strong>Content &amp; Media</strong> to edit text, images &amp; items.
            </small>
            <Button size="sm" variant="link" className="p-0 text-decoration-none fs-12" onClick={() => openInsertModal(0)}>
              + Insert at Top
            </Button>
          </div>

          {gadgets.map((gadget, idx) => {
            const baseKey = baseGadgetKey(gadget.gadgetKey)
            const meta = GADGET_META[baseKey] ?? { label: gadget.title, maxVariant: 4 }
            const variants = Array.from({ length: meta.maxVariant }, (_, i) => i + 1)
            const isExpanded = expandedId === gadget.id
            const slotCount = meta.imageSlots ?? 2
            const isDropTarget = dragOverIndex === idx && dragIndex !== idx

            return (
              <div key={gadget.id} className="d-flex flex-column gap-1">
                <Card
                  draggable
                  onDragStart={() => setDragIndex(idx)}
                  onDragOver={(e) => {
                    e.preventDefault()
                    setDragOverIndex(idx)
                  }}
                  onDragLeave={() => setDragOverIndex(null)}
                  onDrop={() => handleDropSection(idx)}
                  onDragEnd={() => {
                    setDragIndex(null)
                    setDragOverIndex(null)
                  }}
                  className={`mb-0 ${!gadget.isActive ? 'opacity-75' : ''} ${
                    isDropTarget ? 'border-primary border-2 shadow-sm' : ''
                  }`}
                >
                  <CardHeader
                    className="py-2 d-flex flex-wrap justify-content-between align-items-center gap-2"
                    style={{ cursor: 'grab' }}
                  >
                    <div className="d-flex align-items-center gap-2">
                      <IconifyIcon icon="ri:draggable" className="text-muted fs-18" />
                      <Badge bg="dark">#{idx + 1}</Badge>
                      <Form.Check
                        type="switch"
                        id={`toggle-${gadget.id}`}
                        checked={gadget.isActive}
                        onChange={(e) => {
                          const isActive = e.target.checked
                          updateGadgetLocal(gadget.id, { isActive })
                          void persistImmediate({ id: gadget.id, isActive }, isActive ? 'Section enabled' : 'Section hidden')
                        }}
                        label={<span className="fw-semibold">{gadget.title || meta.label}</span>}
                      />
                      <Badge bg="light" text="dark" className="text-uppercase fs-11">
                        {baseKey}
                      </Badge>
                    </div>

                    <div className="d-flex flex-wrap align-items-center gap-2">
                      <div className="btn-group btn-group-sm" role="group" aria-label="Style variants">
                        {variants.map((v) => (
                          <Button
                            key={v}
                            size="sm"
                            variant={gadget.variant === v ? 'primary' : 'outline-secondary'}
                            onClick={() => {
                              updateGadgetLocal(gadget.id, { variant: v })
                              void persistImmediate({ id: gadget.id, variant: v }, `Style ${v} activated`)
                            }}
                          >
                            {meta.variantLabels?.[v - 1] || `Style ${v}`}
                          </Button>
                        ))}
                      </div>

                      <div className="btn-group btn-group-sm">
                        <Button
                          size="sm"
                          variant="light"
                          disabled={idx === 0}
                          onClick={() => moveGadget(idx, -1)}
                          title="Move Up"
                        >
                          <IconifyIcon icon="ri:arrow-up-s-line" />
                        </Button>
                        <Button
                          size="sm"
                          variant="light"
                          disabled={idx === gadgets.length - 1}
                          onClick={() => moveGadget(idx, 1)}
                          title="Move Down"
                        >
                          <IconifyIcon icon="ri:arrow-down-s-line" />
                        </Button>
                      </div>

                      <Button
                        size="sm"
                        variant={isExpanded ? 'secondary' : 'soft-primary'}
                        onClick={() => setExpandedId(isExpanded ? null : gadget.id)}
                      >
                        <IconifyIcon icon="ri:edit-2-line" className="me-1" />
                        {isExpanded ? 'Close' : 'Content & Media'}
                      </Button>

                      <Button
                        size="sm"
                        variant="outline-success"
                        title="Insert another section right below this one"
                        onClick={() => openInsertModal(idx + 1)}
                      >
                        + Add Below
                      </Button>

                      <Button
                        size="sm"
                        variant="outline-danger"
                        title="Delete Section"
                        onClick={() => handleDeleteSection(gadget)}
                      >
                        <IconifyIcon icon="ri:delete-bin-line" />
                      </Button>
                    </div>
                  </CardHeader>

                  {isExpanded && (
                    <CardBody className="border-top bg-light-subtle">
                      <Row className="g-3">
                        <Col md={4}>
                          <Form.Label className="fs-12">Section Name (Admin Label)</Form.Label>
                          <Form.Control
                            size="sm"
                            value={gadget.title}
                            onChange={(e) => updateGadgetLocal(gadget.id, { title: e.target.value })}
                          />
                        </Col>
                        <Col md={4}>
                          <Form.Label className="fs-12">Eyebrow / Small Subtitle</Form.Label>
                          <Form.Control
                            size="sm"
                            value={gadget.content.eyebrow ?? ''}
                            placeholder="e.g. Discover Featured Properties"
                            onChange={(e) => updateContentLocal(gadget.id, { eyebrow: e.target.value })}
                          />
                        </Col>
                        <Col md={4}>
                          <Form.Label className="fs-12">Main Heading</Form.Label>
                          <Form.Control
                            size="sm"
                            value={gadget.content.heading ?? ''}
                            placeholder="Main section title"
                            onChange={(e) => updateContentLocal(gadget.id, { heading: e.target.value })}
                          />
                        </Col>

                        <Col md={6}>
                          <Form.Label className="fs-12">Subheading / Description</Form.Label>
                          <Form.Control
                            as="textarea"
                            rows={2}
                            size="sm"
                            value={gadget.content.description ?? gadget.content.subheading ?? ''}
                            placeholder="Short description shown inside this section..."
                            onChange={(e) =>
                              updateContentLocal(gadget.id, {
                                description: e.target.value,
                                subheading: e.target.value,
                              })
                            }
                          />
                        </Col>

                        <Col md={3}>
                          <Form.Label className="fs-12">CTA Button Text</Form.Label>
                          <Form.Control
                            size="sm"
                            value={gadget.content.primaryCtaLabel ?? ''}
                            placeholder="e.g. Explore Properties"
                            onChange={(e) =>
                              updateContentLocal(gadget.id, { primaryCtaLabel: e.target.value })
                            }
                          />
                        </Col>
                        <Col md={3}>
                          <Form.Label className="fs-12">CTA Button URL</Form.Label>
                          <Form.Control
                            size="sm"
                            value={gadget.content.primaryCtaHref ?? ''}
                            placeholder="/sidebar-grid"
                            onChange={(e) =>
                              updateContentLocal(gadget.id, { primaryCtaHref: e.target.value })
                            }
                          />
                        </Col>

                        {meta.supportsSizing && (
                          <>
                            <Col md={3}>
                              <Form.Label className="fs-12">Slider Size / Aspect Ratio</Form.Label>
                              <Form.Select
                                size="sm"
                                value={gadget.content.aspectRatio ?? 'auto'}
                                onChange={(e) =>
                                  updateAndPersistContent(
                                    gadget,
                                    { aspectRatio: e.target.value },
                                    'Slider size updated',
                                  )
                                }
                              >
                                {HERO_ASPECT_OPTIONS.map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </option>
                                ))}
                              </Form.Select>
                            </Col>
                            <Col md={3}>
                              <Form.Label className="fs-12">Image Fit Mode</Form.Label>
                              <Form.Select
                                size="sm"
                                value={gadget.content.imageFit ?? 'contain'}
                                disabled={(gadget.content.aspectRatio ?? 'auto') === 'auto'}
                                onChange={(e) =>
                                  updateAndPersistContent(
                                    gadget,
                                    { imageFit: e.target.value as 'contain' | 'cover' },
                                    'Image fit updated',
                                  )
                                }
                              >
                                <option value="contain">Fit Full Image (No Crop / No Zoom)</option>
                                <option value="cover">Fill Frame (Cover)</option>
                              </Form.Select>
                            </Col>
                          </>
                        )}

                        {meta.supportsBackgroundImage && (
                          <Col md={6}>
                            <Form.Label className="fs-12 d-block">Fallback / Single Background Image</Form.Label>
                            <div className="d-flex align-items-center gap-2">
                              {gadget.content.backgroundImage && (
                                <img
                                  src={gadget.content.backgroundImage}
                                  alt="Background"
                                  style={{ width: 64, height: 42, objectFit: 'cover' }}
                                  className="rounded border"
                                />
                              )}
                              <Button
                                size="sm"
                                variant="outline-primary"
                                onClick={() =>
                                  setPickerTarget({ gadgetId: gadget.id, field: 'backgroundImage' })
                                }
                              >
                                <IconifyIcon icon="ri:folder-image-line" className="me-1" />
                                Choose from File Manager
                              </Button>
                              {gadget.content.backgroundImage && (
                                <Button
                                  size="sm"
                                  variant="soft-danger"
                                  onClick={() => updateAndPersistContent(gadget, { backgroundImage: '' }, 'Background cleared')}
                                >
                                  Clear
                                </Button>
                              )}
                            </div>
                          </Col>
                        )}

                        {meta.supportsDynamicImages ? (
                          <Col xs={12}>
                            <div className="border rounded p-2 bg-white">
                              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                                <div>
                                  <span className="fw-semibold fs-12">
                                    Slider Images ({(gadget.content.images ?? []).filter(Boolean).length})
                                  </span>
                                  <span className="text-muted fs-11 ms-2">
                                    Add as many slides as you want. Reorder or remove anytime.
                                  </span>
                                </div>
                                <Button
                                  size="sm"
                                  variant="primary"
                                  onClick={() =>
                                    setPickerTarget({ gadgetId: gadget.id, field: 'appendImages' })
                                  }
                                >
                                  <IconifyIcon icon="ri:add-line" className="me-1" />
                                  Add Slide Image(s)
                                </Button>
                              </div>

                              {(gadget.content.images ?? []).filter(Boolean).length === 0 ? (
                                <small className="text-muted">
                                  No custom slide images added yet (showing fallback background or default brand banners).
                                </small>
                              ) : (
                                <div className="d-flex flex-wrap gap-2">
                                  {(gadget.content.images ?? []).filter(Boolean).map((url, slideIdx, arr) => (
                                    <div
                                      key={`${url}-${slideIdx}`}
                                      className="border rounded p-2 bg-light-subtle d-flex flex-column gap-1"
                                      style={{ width: 158 }}
                                    >
                                      <div
                                        className="rounded overflow-hidden bg-white border d-flex align-items-center justify-content-center position-relative"
                                        style={{ height: 78 }}
                                      >
                                        <img
                                          src={url}
                                          alt={`Slide ${slideIdx + 1}`}
                                          style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                                        />
                                        <Badge bg="dark" className="position-absolute top-0 start-0 m-1" style={{ fontSize: 10 }}>
                                          #{slideIdx + 1}
                                        </Badge>
                                      </div>
                                      <div className="d-flex justify-content-between align-items-center gap-1">
                                        <div className="btn-group btn-group-sm">
                                          <Button
                                            size="sm"
                                            variant="light"
                                            disabled={slideIdx === 0}
                                            title="Move left"
                                            onClick={() => {
                                              const next = [...arr]
                                              ;[next[slideIdx - 1], next[slideIdx]] = [next[slideIdx], next[slideIdx - 1]]
                                              updateAndPersistContent(gadget, { images: next }, 'Slide order updated')
                                            }}
                                          >
                                            ←
                                          </Button>
                                          <Button
                                            size="sm"
                                            variant="light"
                                            disabled={slideIdx === arr.length - 1}
                                            title="Move right"
                                            onClick={() => {
                                              const next = [...arr]
                                              ;[next[slideIdx + 1], next[slideIdx]] = [next[slideIdx], next[slideIdx + 1]]
                                              updateAndPersistContent(gadget, { images: next }, 'Slide order updated')
                                            }}
                                          >
                                            →
                                          </Button>
                                        </div>
                                        <div className="d-flex gap-1">
                                          <Button
                                            size="sm"
                                            variant="outline-secondary"
                                            title="Replace image"
                                            onClick={() =>
                                              setPickerTarget({ gadgetId: gadget.id, field: 'images', index: slideIdx })
                                            }
                                          >
                                            <IconifyIcon icon="ri:image-edit-line" />
                                          </Button>
                                          <Button
                                            size="sm"
                                            variant="outline-danger"
                                            title="Remove slide"
                                            onClick={() => {
                                              const next = arr.filter((_, idx) => idx !== slideIdx)
                                              updateAndPersistContent(gadget, { images: next }, 'Slide removed')
                                            }}
                                          >
                                            ×
                                          </Button>
                                        </div>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </Col>
                        ) : meta.supportsImages && (
                          <Col md={meta.supportsBackgroundImage ? 6 : 12}>
                            <Form.Label className="fs-12 d-block">
                              Section Images ({slotCount} slots)
                            </Form.Label>
                            <div className="d-flex flex-wrap align-items-center gap-2">
                              {Array.from({ length: slotCount }, (_, slotIdx) => {
                                const url = gadget.content.images?.[slotIdx]
                                return (
                                  <div
                                    key={slotIdx}
                                    className="d-flex align-items-center gap-1 border rounded p-1 bg-white"
                                  >
                                    {url && (
                                      <img
                                        src={url}
                                        alt={`Slot ${slotIdx + 1}`}
                                        style={{ width: 42, height: 32, objectFit: 'cover' }}
                                        className="rounded"
                                      />
                                    )}
                                    <Button
                                      size="sm"
                                      variant="light"
                                      onClick={() =>
                                        setPickerTarget({
                                          gadgetId: gadget.id,
                                          field: 'images',
                                          index: slotIdx,
                                        })
                                      }
                                    >
                                      Img {slotIdx + 1}
                                    </Button>
                                    {url && (
                                      <Button
                                        size="sm"
                                        variant="outline-danger"
                                        onClick={() => {
                                          const imgs = [...(gadget.content.images ?? [])]
                                          imgs[slotIdx] = ''
                                          updateContentLocal(gadget.id, { images: imgs.filter(Boolean) })
                                        }}
                                      >
                                        ×
                                      </Button>
                                    )}
                                  </div>
                                )
                              })}
                            </div>
                          </Col>
                        )}

                        {meta.supportsItems && (
                          <Col xs={12}>
                            <div className="border rounded p-2 bg-white">
                              <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-2">
                                <span className="fw-semibold fs-12">
                                  Section Cards / Slides ({gadget.content.items?.length ?? 0})
                                </span>
                                <div className="d-flex gap-2">
                                  {(baseGadgetKey(gadget.gadgetKey) === 'others' || baseGadgetKey(gadget.gadgetKey) === 'locations') && (
                                    <Button
                                      size="sm"
                                      variant="outline-success"
                                      onClick={() => loadCategoriesIntoGadget(gadget.id)}
                                    >
                                      Load Categories (1:1 Images)
                                    </Button>
                                  )}
                                  <Button
                                    size="sm"
                                    variant="outline-primary"
                                    onClick={() => addItemLocal(gadget.id)}
                                  >
                                    + Add Card / Slide
                                  </Button>
                                </div>
                              </div>
                              {(gadget.content.items ?? []).length === 0 ? (
                                <small className="text-muted">
                                  Currently showing built-in defaults. Click &quot;+ Add Card / Slide&quot; to customize cards individually.
                                </small>
                              ) : (
                                <div className="d-flex flex-column gap-2">
                                  {(gadget.content.items ?? []).map((item, itemIdx) => (
                                    <Row key={itemIdx} className="g-2 align-items-center border-bottom pb-2">
                                      <Col md={3}>
                                        <Form.Control
                                          size="sm"
                                          placeholder="Title / City / Step"
                                          value={item.title ?? ''}
                                          onChange={(e) =>
                                            updateItemLocal(gadget.id, itemIdx, { title: e.target.value })
                                          }
                                        />
                                      </Col>
                                      <Col md={3}>
                                        <Form.Control
                                          size="sm"
                                          placeholder="Subtitle / Count"
                                          value={item.subtitle ?? ''}
                                          onChange={(e) =>
                                            updateItemLocal(gadget.id, itemIdx, { subtitle: e.target.value })
                                          }
                                        />
                                      </Col>
                                      <Col md={3}>
                                        <Form.Control
                                          size="sm"
                                          placeholder="Link URL (/sidebar-grid)"
                                          value={item.href ?? ''}
                                          onChange={(e) =>
                                            updateItemLocal(gadget.id, itemIdx, { href: e.target.value })
                                          }
                                        />
                                      </Col>
                                      <Col md={3} className="d-flex align-items-center gap-1">
                                        {item.image && (
                                          <img
                                            src={item.image}
                                            alt=""
                                            style={{ width: 44, height: 44, objectFit: 'cover' }}
                                            className="rounded border flex-shrink-0"
                                          />
                                        )}
                                        <Button
                                          size="sm"
                                          variant="light"
                                          onClick={() =>
                                            setPickerTarget({
                                              gadgetId: gadget.id,
                                              field: 'itemImage',
                                              itemIndex: itemIdx,
                                            })
                                          }
                                        >
                                          Image
                                        </Button>
                                        <Button
                                          size="sm"
                                          variant="outline-danger"
                                          onClick={() => removeItemLocal(gadget.id, itemIdx)}
                                        >
                                          <IconifyIcon icon="ri:close-line" />
                                        </Button>
                                      </Col>
                                    </Row>
                                  ))}
                                </div>
                              )}
                            </div>
                          </Col>
                        )}
                      </Row>
                    </CardBody>
                  )}
                </Card>
              </div>
            )
          })}
        </div>
      )}

      {/* Media Picker Modal */}
      <MediaPickerModal
        show={Boolean(pickerTarget)}
        multiple={pickerTarget?.field === 'appendImages'}
        onHide={() => setPickerTarget(null)}
        title={pickerTarget?.field === 'appendImages' ? 'Add Slide Images (Select 1 or More)' : 'Choose Image for Section'}
        onSelect={(assets) => {
          if (!pickerTarget || !targetGadget || assets.length === 0) return
          const toUrl = (item: (typeof assets)[number]) =>
            item.revision ? `${item.url}?v=${item.revision}` : item.url
          if (pickerTarget.field === 'appendImages') {
            const existing = (targetGadget.content.images ?? []).filter(Boolean)
            const added = assets.map(toUrl)
            updateAndPersistContent(
              targetGadget,
              { images: [...existing, ...added] },
              `${added.length} slide${added.length > 1 ? 's' : ''} added`,
            )
            return
          }
          const chosenUrl = toUrl(assets[0])
          if (pickerTarget.field === 'backgroundImage') {
            updateAndPersistContent(targetGadget, { backgroundImage: chosenUrl }, 'Background updated')
          } else if (pickerTarget.field === 'images') {
            const imgs = [...(targetGadget.content.images ?? [])]
            imgs[pickerTarget.index] = chosenUrl
            updateAndPersistContent(targetGadget, { images: imgs.filter(Boolean) }, 'Slide updated')
          } else if (pickerTarget.field === 'itemImage') {
            updateItemLocal(targetGadget.id, pickerTarget.itemIndex, { image: chosenUrl })
          }
        }}
      />

      {/* Insert New Section Dropdown Modal */}
      <Modal show={insertAtIndex !== null} onHide={() => setInsertAtIndex(null)} centered>
        <Modal.Header closeButton className="py-2">
          <Modal.Title className="fs-16">
            <IconifyIcon icon="ri:add-box-line" className="me-1 text-primary" />
            Insert Section {insertAtIndex === 0 ? 'at Top' : `after Section #${insertAtIndex}`}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form.Group className="mb-3">
            <Form.Label className="fs-13 fw-semibold">Choose Section Type</Form.Label>
            <Form.Select
              value={newSectionType}
              onChange={(e) => {
                const nextType = e.target.value
                setNewSectionType(nextType)
                const m = GADGET_META[nextType]
                setNewSectionVariant(m ? m.maxVariant : 1)
              }}
            >
              {Object.entries(GADGET_META).map(([key, meta]) => (
                <option key={key} value={key}>
                  {meta.label} ({key.toUpperCase()})
                </option>
              ))}
            </Form.Select>
          </Form.Group>

          <Row className="g-2 mb-3">
            <Col xs={6}>
              <Form.Group>
                <Form.Label className="fs-13 fw-semibold">Style Variant</Form.Label>
                <Form.Select
                  value={newSectionVariant}
                  onChange={(e) => setNewSectionVariant(Number(e.target.value))}
                >
                  {Array.from({ length: selectedInsertMeta.maxVariant }, (_, i) => i + 1).map((v) => (
                    <option key={v} value={v}>
                      Style {v}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Col>
            <Col xs={6}>
              <Form.Group>
                <Form.Label className="fs-13 fw-semibold">Custom Admin Name</Form.Label>
                <Form.Control
                  placeholder={selectedInsertMeta.label}
                  value={newSectionTitle}
                  onChange={(e) => setNewSectionTitle(e.target.value)}
                />
              </Form.Group>
            </Col>
          </Row>
        </Modal.Body>
        <Modal.Footer className="py-2">
          <Button size="sm" variant="light" onClick={() => setInsertAtIndex(null)}>
            Cancel
          </Button>
          <Button size="sm" variant="primary" disabled={inserting} onClick={handleInsertSection}>
            {inserting ? <Spinner size="sm" animation="border" className="me-1" /> : null}
            Insert Section
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Live Mobile Screen Preview Modal */}
      <Modal show={showMobilePreview} onHide={() => setShowMobilePreview(false)} centered size="lg">
        <Modal.Header closeButton className="py-2">
          <Modal.Title className="fs-16 d-flex align-items-center gap-2">
            <IconifyIcon icon="ri:smartphone-line" />
            <span>Live Mobile Screen Preview (390px)</span>
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="d-flex justify-content-center bg-dark-subtle py-3">
          <div
            className="border border-4 border-dark rounded-4 overflow-hidden bg-white shadow"
            style={{ width: 390, height: 680 }}
          >
            <iframe
              key={`${selectedPage}-${previewKey}`}
              src={`${activeRoute}?preview=${previewKey}`}
              title="Mobile Live Preview"
              style={{ width: '100%', height: '100%', border: 0 }}
            />
          </div>
        </Modal.Body>
        <Modal.Footer className="py-2 justify-content-between">
          <span className="text-muted fs-12">Tip: Click &quot;Save &amp; Publish&quot; first to preview changes live.</span>
          <Button size="sm" variant="primary" onClick={() => setPreviewKey((k) => k + 1)}>
            <IconifyIcon icon="ri:refresh-line" className="me-1" />
            Reload Preview
          </Button>
        </Modal.Footer>
      </Modal>
    </>
  )
}
