'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Button, Col, Form, Row, Spinner } from 'react-bootstrap'
import ProductFields, { readProductFields } from './ProductFields'
import ProductDocument from './ProductDocument'
import ProductGallery from './ProductGallery'
import IconifyIcon from '@admin/components/wrappers/IconifyIcon'
import type { PropertyDTO } from '@/lib/properties'

type SaveState = 'idle' | 'saving' | 'saved' | 'error'

type InlinePropertyEditorProps = {
  item: PropertyDTO
  onSaved: (updated: PropertyDTO) => void
  onClose: () => void
}

function getPriceType(item: PropertyDTO): 'fixed' | 'starting_from' | 'contact_for_price' {
  const raw = item.dynamicSpecs && typeof item.dynamicSpecs === 'object'
    ? (item.dynamicSpecs as Record<string, unknown>).priceType
    : undefined
  if (raw === 'fixed' || raw === 'starting_from' || raw === 'contact_for_price') return raw
  return item.priceMin > 0 ? 'fixed' : 'contact_for_price'
}

export default function InlinePropertyEditor({ item, onSaved, onClose }: InlinePropertyEditorProps) {
  const [description, setDescription] = useState(item.description ?? '')
  const [categoryId, setCategoryId] = useState(item.categoryId ?? '')
  const [categories, setCategories] = useState<{id:string; name:string; parentId?:string}[]>([])
  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/admin/categories', { signal: controller.signal }).then(res => res.json())
      .then(data => setCategories(data.items ?? [])).catch(() => {})
    return () => controller.abort()
  }, [])
  const [title, setTitle] = useState(item.title)
  const [nameBn, setNameBn] = useState(item.nameBn ?? '')
  const [sku, setSku] = useState(item.sku ?? '')
  const [status, setStatus] = useState<string>(item.status)
  const [type, setType] = useState<string>(item.type)
  const [priceType, setPriceType] = useState<'fixed' | 'starting_from' | 'contact_for_price'>(() => getPriceType(item))
  const [priceMin, setPriceMin] = useState(String(item.priceMin ?? 0))
  const [priceMax, setPriceMax] = useState(item.priceMax ? String(item.priceMax) : '')
  const [city, setCity] = useState(item.city)
  const [area, setArea] = useState(item.area ?? '')
  const [address, setAddress] = useState(item.address)
  const [summary, setSummary] = useState(item.summary ?? '')
  const [isPublished, setIsPublished] = useState(item.isPublished)
  const [isFeatured, setIsFeatured] = useState(item.isFeatured)
  const [photos, setPhotos] = useState<Array<{ id: string; url: string }>>(
    () => item.mediaList.map((m) => ({ id: m.id, url: m.url })),
  )
  const [saveState, setSaveState] = useState<SaveState>('idle')
  const [errorMsg, setErrorMsg] = useState('')

  const markDirty = () => {
    if (saveState === 'saved' || saveState === 'error') {
      setSaveState('idle')
      setErrorMsg('')
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !city.trim() || !address.trim()) {
      setSaveState('error')
      setErrorMsg('Title, address and city are required.')
      return
    }
    setSaveState('saving')
    setErrorMsg('')
    try {
      const existingSpecs = item.dynamicSpecs && typeof item.dynamicSpecs === 'object' ? item.dynamicSpecs : {}
      const payload = {
        title: title.trim(),
        description,
        categoryId: categoryId || null,
        nameBn: nameBn.trim() || null,
        sku: sku.trim() || null,
        status,
        type,
        priceMin: priceType === 'contact_for_price' ? 0 : Math.max(0, Number(priceMin) || 0),
        priceMax: priceType === 'contact_for_price' ? null : priceMax ? Math.max(0, Number(priceMax) || 0) : null,
        dynamicSpecs: { ...readProductFields(e.currentTarget as HTMLFormElement, existingSpecs), priceType },
        city: city.trim() || 'Dhaka',
        address: address.trim(),
        area: area.trim() || null,
        summary: summary.trim() || null,
        isPublished,
        isFeatured,
        mediaIds: photos.map((p) => p.id),
      }

      const res = await fetch(`/api/admin/properties/${item.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok || !data?.item) {
        throw new Error(data?.error || 'Could not save changes.')
      }

      onSaved(data.item as PropertyDTO)
      setSaveState('saved')
    } catch (err) {
      setSaveState('error')
      setErrorMsg(err instanceof Error ? err.message : 'Could not save changes.')
    }
  }

  return (
    <div className="p-2 p-md-3 bg-light-subtle border rounded-3">
      <Form onSubmit={handleSave}>
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
          <div className="fw-semibold text-dark d-flex align-items-center gap-2 text-break">
            <IconifyIcon icon="ri:edit-box-line" className="text-primary" />
            <span>Quick Edit · {item.title}</span>
          </div>
          <div className="d-flex flex-wrap align-items-center gap-2">
            <Link href={`/admin/property/add?edit=${item.id}`} className="btn btn-sm btn-outline-secondary">
              Full Editor
            </Link>
            <Button type="button" size="sm" variant="light" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>

        <Row className="g-2">
          <Col md={4}>
            <Form.Label className="fs-12 mb-1">Title (EN) *</Form.Label>
            <Form.Control
              size="sm"
              required
              value={title}
              onChange={(e) => { setTitle(e.target.value); markDirty() }}
            />
          </Col>
          <Col md={4}>
            <Form.Label className="fs-12 mb-1">Bangla Name</Form.Label>
            <Form.Control
              size="sm"
              value={nameBn}
              onChange={(e) => { setNameBn(e.target.value); markDirty() }}
            />
          </Col>
          <Col md={4}>
            <Form.Label className="fs-12 mb-1">SKU</Form.Label>
            <Form.Control
              size="sm"
              value={sku}
              onChange={(e) => { setSku(e.target.value); markDirty() }}
            />
          </Col>

          <Col sm={6} md={3}>
            <Form.Label className="fs-12 mb-1">Status</Form.Label>
            <Form.Select size="sm" value={status} onChange={(e) => { setStatus(e.target.value); markDirty() }}>
              <option value="SALE">For Sale</option>
              <option value="RENT">For Rent</option>
              <option value="SOLD">Sold</option>
              <option value="RENTED">Rented</option>
            </Form.Select>
          </Col>
          <Col sm={6} md={3}>
            <Form.Label className="fs-12 mb-1">Type</Form.Label>
            <Form.Select size="sm" value={type} onChange={(e) => { setType(e.target.value); markDirty() }}>
              <option value="APARTMENT">Apartment</option>
              <option value="HOUSE">House</option>
              <option value="DUPLEX">Duplex</option>
              <option value="VILLA">Villa</option>
              <option value="LAND">Land / Plot</option>
              <option value="COMMERCIAL">Commercial</option>
              <option value="PHYSICAL">Physical Product</option>
              <option value="DIGITAL">Digital Product</option>
            </Form.Select>
          </Col>
          <Col sm={6} md={2}>
            <Form.Label className="fs-12 mb-1">Price Mode</Form.Label>
            <Form.Select
              size="sm"
              value={priceType}
              onChange={(e) => {
                setPriceType(e.target.value as 'fixed' | 'starting_from' | 'contact_for_price')
                markDirty()
              }}
            >
              <option value="fixed">Fixed</option>
              <option value="starting_from">Starting From</option>
              <option value="contact_for_price">Contact for Price</option>
            </Form.Select>
          </Col>
          <Col sm={6} md={2}>
            <Form.Label className="fs-12 mb-1">Price Min</Form.Label>
            <Form.Control
              size="sm"
              type="number"
              min={0}
              disabled={priceType === 'contact_for_price'}
              value={priceMin}
              onChange={(e) => { setPriceMin(e.target.value); markDirty() }}
            />
          </Col>
          <Col sm={6} md={2}>
            <Form.Label className="fs-12 mb-1">Price Max</Form.Label>
            <Form.Control
              size="sm"
              type="number"
              min={0}
              disabled={priceType === 'contact_for_price'}
              value={priceMax}
              onChange={(e) => { setPriceMax(e.target.value); markDirty() }}
            />
          </Col>

          <Col md={3}>
            <Form.Label className="fs-12 mb-1">City</Form.Label>
            <Form.Control size="sm" value={city} onChange={(e) => { setCity(e.target.value); markDirty() }} />
          </Col>
          <Col md={4}>
            <Form.Label className="fs-12 mb-1">Product / property address</Form.Label>
            <Form.Control size="sm" value={address} onChange={(e) => { setAddress(e.target.value); markDirty() }} />
          </Col>
          <Col md={3}>
            <Form.Label className="fs-12 mb-1">Area</Form.Label>
            <Form.Control size="sm" value={area} onChange={(e) => { setArea(e.target.value); markDirty() }} />
          </Col>
          <Col md={6}>
            <Form.Label>Category</Form.Label>
            <Form.Select value={categoryId} onChange={e => { setCategoryId(e.target.value); markDirty() }}>
              <option value="">Uncategorized</option>
              {categoryId && !categories.some(cat => cat.id === categoryId) && <option value={categoryId}>{item.category?.name || 'Current category'}</option>}
              {categories.map(cat => <option key={cat.id} value={cat.id}>{cat.parentId ? '↳ ' : ''}{cat.name}</option>)}
            </Form.Select>
          </Col>
          <Col md={12}>
            <Form.Label className="fs-12 mb-1">Short Summary</Form.Label>
            <Form.Control as="textarea" rows={3} maxLength={500} value={summary} onChange={(e) => { setSummary(e.target.value); markDirty() }} />
          </Col>

          <Col xs={12}>
            <ProductFields initial={item.dynamicSpecs ?? {}} onChange={markDirty} />
          </Col>
          <Col xs={12}>
            <Form.Label>Full description</Form.Label>
            <ProductDocument value={description} onChange={value => { setDescription(value); markDirty() }} />
          </Col>
          <Col xs={12} className="my-3">
            <ProductGallery photos={photos} onChange={next => { setPhotos(next); markDirty() }} />
          </Col>
          <Col xs={12} className="d-flex flex-wrap align-items-center justify-content-between gap-3 py-2 border-top mt-2 bg-body">
            <div className="d-flex flex-wrap gap-3">
              <Form.Check
                type="switch"
                id={`inline-pub-${item.id}`}
                label="Published"
                checked={isPublished}
                onChange={(e) => { setIsPublished(e.target.checked); markDirty() }}
              />
              <Form.Check
                type="switch"
                id={`inline-feat-${item.id}`}
                label="Featured"
                checked={isFeatured}
                onChange={(e) => { setIsFeatured(e.target.checked); markDirty() }}
              />
            </div>

            <div className="d-flex flex-wrap align-items-center gap-2">
              {saveState === 'error' && errorMsg && (
                <span className="text-danger fs-12">{errorMsg}</span>
              )}
              <Button
                type="submit"
                size="sm"
                variant={saveState === 'saved' ? 'success' : 'primary'}
                disabled={saveState === 'saving'}
              >
                {saveState === 'saving' ? (
                  <>
                    <Spinner size="sm" animation="border" className="me-1" />
                    Saving...
                  </>
                ) : saveState === 'saved' ? (
                  <>
                    <IconifyIcon icon="ri:check-line" className="me-1" />
                    Saved
                  </>
                ) : (
                  'Save Changes'
                )}
              </Button>
            </div>
          </Col>
        </Row>
      </Form>


    </div>
  )
}
