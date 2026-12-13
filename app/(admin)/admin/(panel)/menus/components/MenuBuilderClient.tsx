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
  Nav,
  Row,
  Spinner,
} from 'react-bootstrap'
import { toast } from 'react-toastify'
import IconifyIcon from '@admin/components/wrappers/IconifyIcon'
import {
  BUILT_IN_MENU_PAGES,
  DEFAULT_NAVIGATION_CONFIG,
  type FooterMenuColumn,
  type MenuItem,
  type NavigationConfig,
} from '@/lib/menus'
import { notifySiteContentUpdated } from '@/components/common/ContentUpdateListener'

type DragState =
  | { area: 'header-top'; index: number }
  | { area: 'header-child'; parentId: string; index: number }
  | { area: 'footer-item'; columnId: string; index: number }
  | null

function makeId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

export default function MenuBuilderClient({
  initialNavigation,
  headerStyle,
  footerStyle,
}: {
  initialNavigation?: NavigationConfig
  headerStyle?: number
  footerStyle?: number
}) {
  const [nav, setNav] = useState<NavigationConfig>(initialNavigation ?? DEFAULT_NAVIGATION_CONFIG)
  const [activeTab, setActiveTab] = useState<'header' | 'footer'>('header')
  const [loading, setLoading] = useState(!initialNavigation)
  const [saving, setSaving] = useState(false)
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({})
  const [selectedBuiltIn, setSelectedBuiltIn] = useState<Record<string, boolean>>({})
  const [customLabel, setCustomLabel] = useState('')
  const [customHref, setCustomHref] = useState('/')
  const [customNewTab, setCustomNewTab] = useState(false)
  const [targetFooterColId, setTargetFooterColId] = useState<string>(initialNavigation?.footerColumns[0]?.id ?? '')
  const [dragState, setDragState] = useState<DragState>(null)
  const [dragOverKey, setDragOverKey] = useState<string | null>(null)

  const loadMenus = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/menus')
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to load menus')
      const loaded: NavigationConfig = data.navigation ?? DEFAULT_NAVIGATION_CONFIG
      setNav(loaded)
      if (loaded.footerColumns.length > 0) {
        setTargetFooterColId(loaded.footerColumns[0].id)
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not load menus')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Fetch navigation when server data is unavailable.
    if (!initialNavigation) loadMenus()
  }, [loadMenus, initialNavigation])

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const res = await fetch('/api/admin/menus', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          navigation: nav,
          ...(typeof headerStyle === 'number' ? { headerStyle } : {}),
          ...(typeof footerStyle === 'number' ? { footerStyle } : {}),
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to save menus')
      setNav(data.navigation ?? nav)
      notifySiteContentUpdated()
      toast.success('Menus saved & published to Header and Footer!')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  const handleResetDefaults = () => {
    setNav(DEFAULT_NAVIGATION_CONFIG)
    if (DEFAULT_NAVIGATION_CONFIG.footerColumns[0]) {
      setTargetFooterColId(DEFAULT_NAVIGATION_CONFIG.footerColumns[0].id)
    }
    toast.info('Reset to clean default Real Estate menus. Click Save & Publish to apply.')
  }

  const addSelectedPages = () => {
    const picked = BUILT_IN_MENU_PAGES.filter((p) => selectedBuiltIn[`${p.label}::${p.href}`])
    if (picked.length === 0) {
      toast.warning('Select at least one page checkbox first.')
      return
    }

    const newItems: MenuItem[] = picked.map((p) => ({
      id: makeId(activeTab === 'header' ? 'hdr' : 'ftr'),
      label: p.label,
      href: p.href,
      target: '_self',
    }))

    if (activeTab === 'header') {
      setNav((prev) => ({ ...prev, headerItems: [...prev.headerItems, ...newItems] }))
    } else {
      const colId = targetFooterColId || nav.footerColumns[0]?.id
      if (!colId) return
      setNav((prev) => ({
        ...prev,
        footerColumns: prev.footerColumns.map((col) =>
          col.id === colId ? { ...col, items: [...col.items, ...newItems] } : col,
        ),
      }))
    }
    setSelectedBuiltIn({})
  }

  const addCustomItem = (e: React.FormEvent) => {
    e.preventDefault()
    if (!customLabel.trim()) {
      toast.warning('Enter a menu label.')
      return
    }
    const newItem: MenuItem = {
      id: makeId(activeTab === 'header' ? 'hdr' : 'ftr'),
      label: customLabel.trim(),
      href: customHref.trim() || '/',
      target: customNewTab ? '_blank' : '_self',
    }
    if (activeTab === 'header') {
      setNav((prev) => ({ ...prev, headerItems: [...prev.headerItems, newItem] }))
    } else {
      const colId = targetFooterColId || nav.footerColumns[0]?.id
      if (!colId) return
      setNav((prev) => ({
        ...prev,
        footerColumns: prev.footerColumns.map((col) =>
          col.id === colId ? { ...col, items: [...col.items, newItem] } : col,
        ),
      }))
    }
    setCustomLabel('')
    setCustomHref('/')
    setCustomNewTab(false)
  }

  // Header item operations
  const updateHeaderTopItem = (id: string, patch: Partial<MenuItem>) => {
    setNav((prev) => ({
      ...prev,
      headerItems: prev.headerItems.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }))
  }

  const removeHeaderTopItem = (id: string) => {
    setNav((prev) => ({
      ...prev,
      headerItems: prev.headerItems.filter((item) => item.id !== id),
    }))
  }

  const moveHeaderTopItem = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir
    if (nextIdx < 0 || nextIdx >= nav.headerItems.length) return
    const next = [...nav.headerItems]
    const [moved] = next.splice(idx, 1)
    next.splice(nextIdx, 0, moved)
    setNav((prev) => ({ ...prev, headerItems: next }))
  }

  const indentAsSubItem = (idx: number) => {
    if (idx <= 0) return
    const items = [...nav.headerItems]
    const current = items[idx]
    const prevParent = items[idx - 1]
    if (!current || !prevParent) return
    // Flatten any grandchildren cleanly if needed
    const flattenedChild: MenuItem = {
      id: current.id,
      label: current.label,
      href: current.href,
      target: current.target,
    }
    const promotedChildren = current.children ?? []
    items.splice(idx, 1)
    items[idx - 1] = {
      ...prevParent,
      children: [...(prevParent.children ?? []), flattenedChild, ...promotedChildren],
    }
    setNav((prev) => ({ ...prev, headerItems: items }))
  }

  const addEmptySubItem = (parentId: string) => {
    const child: MenuItem = {
      id: makeId('hdr-sub'),
      label: 'New Sub-item',
      href: '/sidebar-grid',
      target: '_self',
    }
    setNav((prev) => ({
      ...prev,
      headerItems: prev.headerItems.map((item) =>
        item.id === parentId ? { ...item, children: [...(item.children ?? []), child] } : item,
      ),
    }))
    setExpandedIds((prev) => ({ ...prev, [child.id]: true }))
  }

  const updateHeaderChild = (parentId: string, childId: string, patch: Partial<MenuItem>) => {
    setNav((prev) => ({
      ...prev,
      headerItems: prev.headerItems.map((item) =>
        item.id === parentId
          ? {
              ...item,
              children: (item.children ?? []).map((c) => (c.id === childId ? { ...c, ...patch } : c)),
            }
          : item,
      ),
    }))
  }

  const removeHeaderChild = (parentId: string, childId: string) => {
    setNav((prev) => ({
      ...prev,
      headerItems: prev.headerItems.map((item) =>
        item.id === parentId
          ? {
              ...item,
              children: (item.children ?? []).filter((c) => c.id !== childId),
            }
          : item,
      ),
    }))
  }

  const outdentChildToTop = (parentIdx: number, childId: string) => {
    const items = [...nav.headerItems]
    const parent = items[parentIdx]
    const child = parent?.children?.find((c) => c.id === childId)
    if (!parent || !child) return
    items[parentIdx] = {
      ...parent,
      children: (parent.children ?? []).filter((c) => c.id !== childId),
    }
    items.splice(parentIdx + 1, 0, child)
    setNav((prev) => ({ ...prev, headerItems: items }))
  }

  const moveHeaderChild = (parentId: string, childIdx: number, dir: -1 | 1) => {
    setNav((prev) => ({
      ...prev,
      headerItems: prev.headerItems.map((item) => {
        if (item.id !== parentId || !item.children) return item
        const nextIdx = childIdx + dir
        if (nextIdx < 0 || nextIdx >= item.children.length) return item
        const nextChildren = [...item.children]
        const [moved] = nextChildren.splice(childIdx, 1)
        nextChildren.splice(nextIdx, 0, moved)
        return { ...item, children: nextChildren }
      }),
    }))
  }

  // Footer operations
  const addFooterColumn = () => {
    if (nav.footerColumns.length >= 3) {
      toast.warning('Maximum 3 footer link columns are supported across all footer styles.')
      return
    }
    const newCol: FooterMenuColumn = {
      id: makeId('ftr-col'),
      title: `Footer Column ${nav.footerColumns.length + 1}`,
      items: [],
    }
    setNav((prev) => ({ ...prev, footerColumns: [...prev.footerColumns, newCol] }))
    setTargetFooterColId(newCol.id)
  }

  const removeFooterColumn = (colId: string) => {
    if (nav.footerColumns.length <= 1) {
      toast.warning('At least 1 footer menu column is required.')
      return
    }
    setNav((prev) => ({
      ...prev,
      footerColumns: prev.footerColumns.filter((c) => c.id !== colId),
    }))
  }

  const updateFooterColumnTitle = (colId: string, title: string) => {
    setNav((prev) => ({
      ...prev,
      footerColumns: prev.footerColumns.map((c) => (c.id === colId ? { ...c, title } : c)),
    }))
  }

  const updateFooterItem = (colId: string, itemId: string, patch: Partial<MenuItem>) => {
    setNav((prev) => ({
      ...prev,
      footerColumns: prev.footerColumns.map((c) =>
        c.id === colId
          ? { ...c, items: c.items.map((it) => (it.id === itemId ? { ...it, ...patch } : it)) }
          : c,
      ),
    }))
  }

  const removeFooterItem = (colId: string, itemId: string) => {
    setNav((prev) => ({
      ...prev,
      footerColumns: prev.footerColumns.map((c) =>
        c.id === colId ? { ...c, items: c.items.filter((it) => it.id !== itemId) } : c,
      ),
    }))
  }

  const moveFooterItem = (colId: string, idx: number, dir: -1 | 1) => {
    setNav((prev) => ({
      ...prev,
      footerColumns: prev.footerColumns.map((c) => {
        if (c.id !== colId) return c
        const nextIdx = idx + dir
        if (nextIdx < 0 || nextIdx >= c.items.length) return c
        const nextItems = [...c.items]
        const [moved] = nextItems.splice(idx, 1)
        nextItems.splice(nextIdx, 0, moved)
        return { ...c, items: nextItems }
      }),
    }))
  }

  // Drag and drop handlers
  const handleDropHeaderTop = (targetIdx: number) => {
    if (!dragState) return
    if (dragState.area === 'header-top') {
      if (dragState.index === targetIdx) return
      const next = [...nav.headerItems]
      const [moved] = next.splice(dragState.index, 1)
      next.splice(targetIdx, 0, moved)
      setNav((prev) => ({ ...prev, headerItems: next }))
    } else if (dragState.area === 'header-child') {
      const next = [...nav.headerItems]
      const sourceParentIdx = next.findIndex((x) => x.id === dragState.parentId)
      if (sourceParentIdx === -1) return
      const sourceParent = next[sourceParentIdx]
      const movedChild = sourceParent.children?.[dragState.index]
      if (!movedChild) return
      next[sourceParentIdx] = {
        ...sourceParent,
        children: (sourceParent.children ?? []).filter((_, i) => i !== dragState.index),
      }
      next.splice(targetIdx, 0, movedChild)
      setNav((prev) => ({ ...prev, headerItems: next }))
    }
    setDragState(null)
    setDragOverKey(null)
  }

  const handleDropHeaderChild = (targetParentId: string, targetIdx: number) => {
    if (!dragState) return
    if (dragState.area === 'header-child') {
      if (dragState.parentId === targetParentId) {
        if (dragState.index === targetIdx) return
        setNav((prev) => ({
          ...prev,
          headerItems: prev.headerItems.map((item) => {
            if (item.id !== targetParentId || !item.children) return item
            const nextChildren = [...item.children]
            const [moved] = nextChildren.splice(dragState.index, 1)
            nextChildren.splice(targetIdx, 0, moved)
            return { ...item, children: nextChildren }
          }),
        }))
      } else {
        const next = [...nav.headerItems]
        const sIdx = next.findIndex((i) => i.id === dragState.parentId)
        const tIdx = next.findIndex((i) => i.id === targetParentId)
        if (sIdx === -1 || tIdx === -1) return
        const moved = next[sIdx].children?.[dragState.index]
        if (!moved) return
        next[sIdx] = {
          ...next[sIdx],
          children: (next[sIdx].children ?? []).filter((_, i) => i !== dragState.index),
        }
        const tChildren = [...(next[tIdx].children ?? [])]
        tChildren.splice(targetIdx, 0, moved)
        next[tIdx] = { ...next[tIdx], children: tChildren }
        setNav((prev) => ({ ...prev, headerItems: next }))
      }
    } else if (dragState.area === 'header-top') {
      const next = [...nav.headerItems]
      const moved = next[dragState.index]
      if (!moved || moved.id === targetParentId) return
      const newChild: MenuItem = {
        id: moved.id,
        label: moved.label,
        href: moved.href,
        target: moved.target,
      }
      next.splice(dragState.index, 1)
      const tIdx = next.findIndex((i) => i.id === targetParentId)
      if (tIdx === -1) return
      const tChildren = [...(next[tIdx].children ?? [])]
      tChildren.splice(targetIdx, 0, newChild, ...(moved.children ?? []))
      next[tIdx] = { ...next[tIdx], children: tChildren }
      setNav((prev) => ({ ...prev, headerItems: next }))
    }
    setDragState(null)
    setDragOverKey(null)
  }

  const handleDropFooterItem = (targetColId: string, targetIdx: number) => {
    if (!dragState || dragState.area !== 'footer-item') return
    if (dragState.columnId === targetColId) {
      if (dragState.index === targetIdx) return
      setNav((prev) => ({
        ...prev,
        footerColumns: prev.footerColumns.map((c) => {
          if (c.id !== targetColId) return c
          const nextItems = [...c.items]
          const [moved] = nextItems.splice(dragState.index, 1)
          nextItems.splice(targetIdx, 0, moved)
          return { ...c, items: nextItems }
        }),
      }))
    } else {
      const cols = [...nav.footerColumns]
      const sColIdx = cols.findIndex((c) => c.id === dragState.columnId)
      const tColIdx = cols.findIndex((c) => c.id === targetColId)
      if (sColIdx === -1 || tColIdx === -1) return
      const moved = cols[sColIdx].items[dragState.index]
      if (!moved) return
      cols[sColIdx] = {
        ...cols[sColIdx],
        items: cols[sColIdx].items.filter((_, i) => i !== dragState.index),
      }
      const nextTargetItems = [...cols[tColIdx].items]
      nextTargetItems.splice(targetIdx, 0, moved)
      cols[tColIdx] = { ...cols[tColIdx], items: nextTargetItems }
      setNav((prev) => ({ ...prev, footerColumns: cols }))
    }
    setDragState(null)
    setDragOverKey(null)
  }

  if (loading) {
    return (
      <div className="text-center py-5">
        <Spinner animation="border" variant="primary" />
      </div>
    )
  }

  return (
    <div>
      <Card className="mb-3">
        <CardBody className="py-2 d-flex flex-wrap justify-content-between align-items-center gap-2">
          <Nav variant="pills" activeKey={activeTab} onSelect={(k) => setActiveTab((k as 'header' | 'footer') || 'header')}>
            <Nav.Item>
              <Nav.Link eventKey="header" className="py-1 px-3 fs-13">
                <IconifyIcon icon="ri:layout-top-line" className="me-1" />
                Header Menu ({nav.headerItems.length})
              </Nav.Link>
            </Nav.Item>
            <Nav.Item>
              <Nav.Link eventKey="footer" className="py-1 px-3 fs-13">
                <IconifyIcon icon="ri:layout-bottom-line" className="me-1" />
                Footer Menus ({nav.footerColumns.length} Columns)
              </Nav.Link>
            </Nav.Item>
          </Nav>

          <div className="d-flex flex-wrap align-items-center gap-2">
            <Button size="sm" variant="outline-secondary" onClick={handleResetDefaults}>
              <IconifyIcon icon="ri:refresh-line" className="me-1" />
              Clean Real Estate Default
            </Button>
            <a href="/" target="_blank" rel="noreferrer" className="btn btn-sm btn-outline-secondary">
              <IconifyIcon icon="ri:external-link-line" className="me-1" />
              Preview Site
            </a>
            <Button size="sm" variant="primary" disabled={saving} onClick={handleSave}>
              {saving ? (
                <Spinner size="sm" animation="border" className="me-1" />
              ) : (
                <IconifyIcon icon="ri:save-line" className="me-1" />
              )}
              {saving ? 'Publishing...' : 'Save & Publish Menus'}
            </Button>
          </div>
        </CardBody>
      </Card>

      <Row className="g-3">
        {/* Left WordPress-style Add Items Column */}
        <Col lg={4}>
          {activeTab === 'footer' && (
            <Card className="mb-3">
              <CardHeader className="py-2 d-flex justify-content-between align-items-center">
                <span className="fw-semibold fs-13">Target Footer Column</span>
                <Button size="sm" variant="outline-primary" onClick={addFooterColumn}>
                  <IconifyIcon icon="ri:add-line" className="me-1" />
                  Add Column
                </Button>
              </CardHeader>
              <CardBody className="py-2">
                <Form.Select
                  size="sm"
                  value={targetFooterColId}
                  onChange={(e) => setTargetFooterColId(e.target.value)}
                >
                  {nav.footerColumns.map((col, idx) => (
                    <option key={col.id} value={col.id}>
                      Column {idx + 1}: {col.title}
                    </option>
                  ))}
                </Form.Select>
              </CardBody>
            </Card>
          )}

          <Card className="mb-3">
            <CardHeader className="py-2 fw-semibold fs-13">
              <IconifyIcon icon="ri:pages-line" className="me-1" />
              Add Pages to {activeTab === 'header' ? 'Header' : 'Footer'}
            </CardHeader>
            <CardBody>
              <div style={{ maxHeight: 240, overflowY: 'auto' }} className="border rounded p-2 mb-2 bg-light-subtle">
                {BUILT_IN_MENU_PAGES.map((page) => {
                  const key = `${page.label}::${page.href}`
                  return (
                    <Form.Check
                      key={key}
                      type="checkbox"
                      id={`page-pick-${key}`}
                      className="mb-1 fs-13"
                      checked={Boolean(selectedBuiltIn[key])}
                      onChange={(e) =>
                        setSelectedBuiltIn((prev) => ({ ...prev, [key]: e.target.checked }))
                      }
                      label={
                        <span>
                          {page.label} <small className="text-muted">({page.href})</small>
                        </span>
                      }
                    />
                  )
                })}
              </div>
              <Button size="sm" variant="outline-primary" className="w-100" onClick={addSelectedPages}>
                <IconifyIcon icon="ri:add-circle-line" className="me-1" />
                Add Selected to Menu
              </Button>
            </CardBody>
          </Card>

          <Card className="mb-3">
            <CardHeader className="py-2 fw-semibold fs-13">
              <IconifyIcon icon="ri:links-line" className="me-1" />
              Add Custom Link
            </CardHeader>
            <CardBody>
              <Form onSubmit={addCustomItem}>
                <Form.Group className="mb-2">
                  <Form.Label className="fs-12 mb-1">Link Label</Form.Label>
                  <Form.Control
                    size="sm"
                    placeholder="e.g. Dhaka Plots"
                    value={customLabel}
                    onChange={(e) => setCustomLabel(e.target.value)}
                  />
                </Form.Group>
                <Form.Group className="mb-2">
                  <Form.Label className="fs-12 mb-1">URL / Route</Form.Label>
                  <Form.Control
                    size="sm"
                    placeholder="e.g. /sidebar-grid or https://..."
                    value={customHref}
                    onChange={(e) => setCustomHref(e.target.value)}
                  />
                </Form.Group>
                <Form.Check
                  type="checkbox"
                  id="custom-new-tab"
                  label="Open in new tab"
                  className="mb-2 fs-12"
                  checked={customNewTab}
                  onChange={(e) => setCustomNewTab(e.target.checked)}
                />
                <Button size="sm" type="submit" variant="secondary" className="w-100">
                  <IconifyIcon icon="ri:add-line" className="me-1" />
                  Add Custom Link
                </Button>
              </Form>
            </CardBody>
          </Card>

          {activeTab === 'header' && (
            <Card>
              <CardHeader className="py-2 fw-semibold fs-13">
                <IconifyIcon icon="ri:cursor-line" className="me-1" />
                Header Right CTA Button
              </CardHeader>
              <CardBody>
                <Form.Group className="mb-2">
                  <Form.Label className="fs-12 mb-1">Button Text</Form.Label>
                  <Form.Control
                    size="sm"
                    value={nav.headerCtaLabel}
                    onChange={(e) => setNav((prev) => ({ ...prev, headerCtaLabel: e.target.value }))}
                  />
                </Form.Group>
                <Form.Group>
                  <Form.Label className="fs-12 mb-1">Button Link</Form.Label>
                  <Form.Control
                    size="sm"
                    value={nav.headerCtaHref}
                    onChange={(e) => setNav((prev) => ({ ...prev, headerCtaHref: e.target.value }))}
                  />
                </Form.Group>
              </CardBody>
            </Card>
          )}
        </Col>

        {/* Right WordPress-style Drag & Drop Structure Column */}
        <Col lg={8}>
          {activeTab === 'header' ? (
            <Card>
              <CardHeader className="py-2 d-flex justify-content-between align-items-center">
                <div>
                  <span className="fw-semibold fs-14">Header Menu Structure</span>
                  <div className="text-muted fs-12">
                    Drag items to reorder, click <strong>Indent</strong> to nest under the item above (Dropdown), or edit labels inline. Applies automatically to Header Styles 1–5 &amp; Mobile Menu.
                  </div>
                </div>
                <Badge bg="info">Style {headerStyle ?? 4} Active</Badge>
              </CardHeader>
              <CardBody>
                <div className="d-flex flex-column gap-2">
                  {nav.headerItems.map((item, idx) => {
                    const isOverTop = dragOverKey === `top:${item.id}`
                    const isExpanded = Boolean(expandedIds[item.id])

                    return (
                      <div key={item.id} className="d-flex flex-column gap-1">
                        <div
                          draggable
                          onDragStart={() => setDragState({ area: 'header-top', index: idx })}
                          onDragOver={(e) => {
                            e.preventDefault()
                            setDragOverKey(`top:${item.id}`)
                          }}
                          onDragLeave={() => setDragOverKey(null)}
                          onDrop={() => handleDropHeaderTop(idx)}
                          onDragEnd={() => {
                            setDragState(null)
                            setDragOverKey(null)
                          }}
                          className={`border rounded p-2 bg-white ${
                            isOverTop ? 'border-primary border-2 shadow-sm' : ''
                          }`}
                          style={{ cursor: 'grab' }}
                        >
                          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                            <div className="d-flex align-items-center gap-2">
                              <IconifyIcon icon="ri:draggable" className="text-muted fs-18" />
                              <span className="fw-semibold">{item.label}</span>
                              <small className="text-muted">{item.href}</small>
                              {(item.children?.length ?? 0) > 0 && (
                                <Badge bg="primary-subtle" text="primary" className="fs-11">
                                  {item.children?.length} sub-items
                                </Badge>
                              )}
                            </div>

                            <div className="d-flex align-items-center gap-1">
                              <Button
                                size="sm"
                                variant="light"
                                title="Move Up"
                                disabled={idx === 0}
                                onClick={() => moveHeaderTopItem(idx, -1)}
                              >
                                <IconifyIcon icon="ri:arrow-up-s-line" />
                              </Button>
                              <Button
                                size="sm"
                                variant="light"
                                title="Move Down"
                                disabled={idx === nav.headerItems.length - 1}
                                onClick={() => moveHeaderTopItem(idx, 1)}
                              >
                                <IconifyIcon icon="ri:arrow-down-s-line" />
                              </Button>
                              <Button
                                size="sm"
                                variant="light"
                                title="Indent as sub-item under item above"
                                disabled={idx === 0}
                                onClick={() => indentAsSubItem(idx)}
                              >
                                <IconifyIcon icon="ri:indent-increase" />
                              </Button>
                              <Button
                                size="sm"
                                variant="outline-primary"
                                title="Add Dropdown Sub-item"
                                onClick={() => addEmptySubItem(item.id)}
                              >
                                + Sub
                              </Button>
                              <Button
                                size="sm"
                                variant="light"
                                onClick={() => toggleExpand(item.id)}
                              >
                                <IconifyIcon icon={isExpanded ? 'ri:arrow-up-line' : 'ri:edit-line'} />
                              </Button>
                              <Button
                                size="sm"
                                variant="outline-danger"
                                onClick={() => removeHeaderTopItem(item.id)}
                              >
                                <IconifyIcon icon="ri:delete-bin-line" />
                              </Button>
                            </div>
                          </div>

                          {isExpanded && (
                            <Row className="g-2 mt-2 pt-2 border-top">
                              <Col md={5}>
                                <Form.Label className="fs-11 mb-1">Menu Label</Form.Label>
                                <Form.Control
                                  size="sm"
                                  value={item.label}
                                  onChange={(e) => updateHeaderTopItem(item.id, { label: e.target.value })}
                                />
                              </Col>
                              <Col md={5}>
                                <Form.Label className="fs-11 mb-1">Link URL</Form.Label>
                                <Form.Control
                                  size="sm"
                                  value={item.href}
                                  onChange={(e) => updateHeaderTopItem(item.id, { href: e.target.value })}
                                />
                              </Col>
                              <Col md={2} className="d-flex align-items-end">
                                <Form.Check
                                  type="switch"
                                  id={`newtab-${item.id}`}
                                  label="New tab"
                                  className="fs-12"
                                  checked={item.target === '_blank'}
                                  onChange={(e) =>
                                    updateHeaderTopItem(item.id, {
                                      target: e.target.checked ? '_blank' : '_self',
                                    })
                                  }
                                />
                              </Col>
                            </Row>
                          )}
                        </div>

                        {/* Nested Sub-items */}
                        {(item.children ?? []).length > 0 && (
                          <div className="ms-4 ps-3 border-start border-2 border-primary-subtle d-flex flex-column gap-1">
                            {(item.children ?? []).map((child, cIdx) => {
                              const isChildExpanded = Boolean(expandedIds[child.id])
                              const isOverChild = dragOverKey === `child:${item.id}:${child.id}`

                              return (
                                <div
                                  key={child.id}
                                  draggable
                                  onDragStart={() =>
                                    setDragState({ area: 'header-child', parentId: item.id, index: cIdx })
                                  }
                                  onDragOver={(e) => {
                                    e.preventDefault()
                                    setDragOverKey(`child:${item.id}:${child.id}`)
                                  }}
                                  onDragLeave={() => setDragOverKey(null)}
                                  onDrop={() => handleDropHeaderChild(item.id, cIdx)}
                                  onDragEnd={() => {
                                    setDragState(null)
                                    setDragOverKey(null)
                                  }}
                                  className={`border rounded p-2 bg-light-subtle ${
                                    isOverChild ? 'border-primary border-2' : ''
                                  }`}
                                  style={{ cursor: 'grab' }}
                                >
                                  <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                                    <div className="d-flex align-items-center gap-2">
                                      <IconifyIcon icon="ri:draggable" className="text-muted" />
                                      <Badge bg="secondary-subtle" text="dark" className="fs-10">
                                        Sub
                                      </Badge>
                                      <span className="fw-medium fs-13">{child.label}</span>
                                      <small className="text-muted">{child.href}</small>
                                    </div>
                                    <div className="d-flex align-items-center gap-1">
                                      <Button
                                        size="sm"
                                        variant="light"
                                        disabled={cIdx === 0}
                                        onClick={() => moveHeaderChild(item.id, cIdx, -1)}
                                      >
                                        <IconifyIcon icon="ri:arrow-up-s-line" />
                                      </Button>
                                      <Button
                                        size="sm"
                                        variant="light"
                                        disabled={cIdx === (item.children?.length ?? 0) - 1}
                                        onClick={() => moveHeaderChild(item.id, cIdx, 1)}
                                      >
                                        <IconifyIcon icon="ri:arrow-down-s-line" />
                                      </Button>
                                      <Button
                                        size="sm"
                                        variant="light"
                                        title="Promote to Top Level"
                                        onClick={() => outdentChildToTop(idx, child.id)}
                                      >
                                        <IconifyIcon icon="ri:indent-decrease" />
                                      </Button>
                                      <Button
                                        size="sm"
                                        variant="light"
                                        onClick={() => toggleExpand(child.id)}
                                      >
                                        <IconifyIcon
                                          icon={isChildExpanded ? 'ri:arrow-up-line' : 'ri:edit-line'}
                                        />
                                      </Button>
                                      <Button
                                        size="sm"
                                        variant="outline-danger"
                                        onClick={() => removeHeaderChild(item.id, child.id)}
                                      >
                                        <IconifyIcon icon="ri:delete-bin-line" />
                                      </Button>
                                    </div>
                                  </div>

                                  {isChildExpanded && (
                                    <Row className="g-2 mt-2 pt-2 border-top">
                                      <Col md={5}>
                                        <Form.Control
                                          size="sm"
                                          value={child.label}
                                          onChange={(e) =>
                                            updateHeaderChild(item.id, child.id, { label: e.target.value })
                                          }
                                        />
                                      </Col>
                                      <Col md={5}>
                                        <Form.Control
                                          size="sm"
                                          value={child.href}
                                          onChange={(e) =>
                                            updateHeaderChild(item.id, child.id, { href: e.target.value })
                                          }
                                        />
                                      </Col>
                                      <Col md={2} className="d-flex align-items-center">
                                        <Form.Check
                                          type="switch"
                                          id={`newtab-${child.id}`}
                                          label="New tab"
                                          className="fs-12"
                                          checked={child.target === '_blank'}
                                          onChange={(e) =>
                                            updateHeaderChild(item.id, child.id, {
                                              target: e.target.checked ? '_blank' : '_self',
                                            })
                                          }
                                        />
                                      </Col>
                                    </Row>
                                  )}
                                </div>
                              )
                            })}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </CardBody>
            </Card>
          ) : (
            <div className="d-flex flex-column gap-3">
              {nav.footerColumns.map((col, colIdx) => (
                <Card key={col.id}>
                  <CardHeader className="py-2 d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <div className="d-flex align-items-center gap-2 flex-grow-1">
                      <Badge bg="dark">Column {colIdx + 1}</Badge>
                      <Form.Control
                        size="sm"
                        style={{ maxWidth: 260 }}
                        value={col.title}
                        onChange={(e) => updateFooterColumnTitle(col.id, e.target.value)}
                      />
                    </div>
                    <div className="d-flex align-items-center gap-2">
                      <Badge bg="info">Footer Style {footerStyle ?? 4}</Badge>
                      {nav.footerColumns.length > 1 && (
                        <Button
                          size="sm"
                          variant="outline-danger"
                          onClick={() => removeFooterColumn(col.id)}
                        >
                          <IconifyIcon icon="ri:delete-bin-line" />
                        </Button>
                      )}
                    </div>
                  </CardHeader>
                  <CardBody>
                    {col.items.length === 0 ? (
                      <div className="text-muted fs-12 py-2">
                        No links in this column yet. Select pages or add a custom link on the left.
                      </div>
                    ) : (
                      <div className="d-flex flex-column gap-2">
                        {col.items.map((item, idx) => {
                          const isExpanded = Boolean(expandedIds[item.id])
                          const isOver = dragOverKey === `ftr:${col.id}:${item.id}`

                          return (
                            <div
                              key={item.id}
                              draggable
                              onDragStart={() =>
                                setDragState({ area: 'footer-item', columnId: col.id, index: idx })
                              }
                              onDragOver={(e) => {
                                e.preventDefault()
                                setDragOverKey(`ftr:${col.id}:${item.id}`)
                              }}
                              onDragLeave={() => setDragOverKey(null)}
                              onDrop={() => handleDropFooterItem(col.id, idx)}
                              onDragEnd={() => {
                                setDragState(null)
                                setDragOverKey(null)
                              }}
                              className={`border rounded p-2 bg-white ${
                                isOver ? 'border-primary border-2 shadow-sm' : ''
                              }`}
                              style={{ cursor: 'grab' }}
                            >
                              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                                <div className="d-flex align-items-center gap-2">
                                  <IconifyIcon icon="ri:draggable" className="text-muted fs-18" />
                                  <span className="fw-medium">{item.label}</span>
                                  <small className="text-muted">{item.href}</small>
                                </div>
                                <div className="d-flex align-items-center gap-1">
                                  <Button
                                    size="sm"
                                    variant="light"
                                    disabled={idx === 0}
                                    onClick={() => moveFooterItem(col.id, idx, -1)}
                                  >
                                    <IconifyIcon icon="ri:arrow-up-s-line" />
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="light"
                                    disabled={idx === col.items.length - 1}
                                    onClick={() => moveFooterItem(col.id, idx, 1)}
                                  >
                                    <IconifyIcon icon="ri:arrow-down-s-line" />
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="light"
                                    onClick={() => toggleExpand(item.id)}
                                  >
                                    <IconifyIcon icon={isExpanded ? 'ri:arrow-up-line' : 'ri:edit-line'} />
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline-danger"
                                    onClick={() => removeFooterItem(col.id, item.id)}
                                  >
                                    <IconifyIcon icon="ri:delete-bin-line" />
                                  </Button>
                                </div>
                              </div>

                              {isExpanded && (
                                <Row className="g-2 mt-2 pt-2 border-top">
                                  <Col md={5}>
                                    <Form.Control
                                      size="sm"
                                      value={item.label}
                                      onChange={(e) =>
                                        updateFooterItem(col.id, item.id, { label: e.target.value })
                                      }
                                    />
                                  </Col>
                                  <Col md={5}>
                                    <Form.Control
                                      size="sm"
                                      value={item.href}
                                      onChange={(e) =>
                                        updateFooterItem(col.id, item.id, { href: e.target.value })
                                      }
                                    />
                                  </Col>
                                  <Col md={2} className="d-flex align-items-center">
                                    <Form.Check
                                      type="switch"
                                      id={`newtab-ftr-${item.id}`}
                                      label="New tab"
                                      className="fs-12"
                                      checked={item.target === '_blank'}
                                      onChange={(e) =>
                                        updateFooterItem(col.id, item.id, {
                                          target: e.target.checked ? '_blank' : '_self',
                                        })
                                      }
                                    />
                                  </Col>
                                </Row>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </CardBody>
                </Card>
              ))}
            </div>
          )}
        </Col>
      </Row>
    </div>
  )
}
