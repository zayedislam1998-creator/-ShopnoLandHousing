'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Badge, Button, Card, CardBody, CardHeader, Col, Form, InputGroup, Row, Spinner } from 'react-bootstrap'
import { toast } from 'react-toastify'
import { useAdminSettings } from '@admin/context/useAdminSettings'
import MediaPickerModal, { type MediaItem } from '@admin/components/media/MediaPickerModal'
import IconifyIcon from '@admin/components/wrappers/IconifyIcon'

const AMENITY_OPTIONS = [
  'Parking',
  'Elevator',
  'Security',
  'Generator',
  'Air Conditioning',
  'Swimming Pool',
  'Garden',
  'Gym',
  'Wifi',
  'Gas Connection',
  'Rooftop Access',
  'CCTV',
]

type SelectedPhoto = {
  id: string
  url: string
}

export default function PropertyFormClient() {
  const router = useRouter()
  const { currencyCode, currencySign } = useAdminSettings()
  const searchParams = useSearchParams()
  const editId = searchParams.get('edit')

  const [loading, setLoading] = useState(Boolean(editId))
  const [saving, setSaving] = useState(false)
  const [savedRecently, setSavedRecently] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [showPicker, setShowPicker] = useState(false)

  const [title, setTitle] = useState('')
  const [nameBn, setNameBn] = useState('')
  const [sku, setSku] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [categories, setCategories] = useState<Array<{ id: string; name: string; nameBn?: string | null; parentId?: string | null }>>([])
  const [status, setStatus] = useState('SALE')
  const [type, setType] = useState('APARTMENT')
  const [badgeLabel, setBadgeLabel] = useState('')
  const [priceMin, setPriceMin] = useState('0')
  const [priceMax, setPriceMax] = useState('')
  const [priceType, setPriceType] = useState<'fixed' | 'starting_from' | 'contact_for_price'>('fixed')
  const [existingDynamicSpecs, setExistingDynamicSpecs] = useState<Record<string, unknown>>({})
  const [sizeMin, setSizeMin] = useState('')
  const [sizeMax, setSizeMax] = useState('')
  const [sizeUnit, setSizeUnit] = useState('sqft')
  const [bedrooms, setBedrooms] = useState('3')
  const [bathrooms, setBathrooms] = useState('2')
  const [garages, setGarages] = useState('1')
  const [rooms, setRooms] = useState('5')
  const [floors, setFloors] = useState('')
  const [address, setAddress] = useState('')
  const [city, setCity] = useState('Dhaka')
  const [area, setArea] = useState('')
  const [summary, setSummary] = useState('')
  const [description, setDescription] = useState('')
  const [videoUrl, setVideoUrl] = useState('')
  const [amenities, setAmenities] = useState<string[]>(['Parking', 'Security'])
  const [isFeatured, setIsFeatured] = useState(false)
  const [isPublished, setIsPublished] = useState(true)
  const [agentId, setAgentId] = useState('')
  const [agents, setAgents] = useState<Array<{ id: string; name: string; designation: string }>>([])
  const [photos, setPhotos] = useState<SelectedPhoto[]>([])

  useEffect(() => {
    fetch('/api/admin/agents')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.items) setAgents(d.items)
      })
      .catch(() => {})
    fetch('/api/admin/categories')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.items) setCategories(d.items)
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (!editId) return
    ;(async () => {
      try {
        const res = await fetch(`/api/admin/properties/${editId}`)
        const data = await res.json().catch(() => null)
        if (!res.ok || !data?.item) throw new Error(data?.error || 'Failed to load property')
        const p = data.item
        setTitle(p.title ?? '')
        setNameBn(p.nameBn ?? '')
        setSku(p.sku ?? '')
        setCategoryId(p.categoryId ?? '')
        setStatus(p.status ?? 'SALE')
        setType(p.type ?? 'APARTMENT')
        setBadgeLabel(p.badgeLabel ?? '')
        setPriceMin(String(p.priceMin ?? 0))
        setPriceMax(p.priceMax ? String(p.priceMax) : '')
        const specs = p.dynamicSpecs && typeof p.dynamicSpecs === 'object' ? (p.dynamicSpecs as Record<string, unknown>) : {}
        setExistingDynamicSpecs(specs)
        const rawMode = typeof specs.priceType === 'string' ? specs.priceType : ''
        if (rawMode === 'starting_from' || rawMode === 'contact_for_price' || rawMode === 'fixed') {
          setPriceType(rawMode)
        } else {
          setPriceType(Number(p.priceMin ?? 0) > 0 ? 'fixed' : 'contact_for_price')
        }
        setSizeMin(p.sizeMin ? String(p.sizeMin) : '')
        setSizeMax(p.sizeMax ? String(p.sizeMax) : '')
        setSizeUnit(p.sizeUnit ?? 'sqft')
        setBedrooms(String(p.bedrooms ?? 0))
        setBathrooms(String(p.bathrooms ?? 0))
        setGarages(String(p.garages ?? 0))
        setRooms(String(p.rooms ?? 0))
        setFloors(p.floors ? String(p.floors) : '')
        setAddress(p.address ?? '')
        setCity(p.city ?? 'Dhaka')
        setArea(p.area ?? '')
        setSummary(p.summary ?? '')
        setDescription(p.description ?? '')
        setVideoUrl(p.videoUrl ?? '')
        setAmenities(Array.isArray(p.amenities) ? p.amenities : [])
        setIsFeatured(Boolean(p.isFeatured))
        setIsPublished(p.isPublished !== false)
        setAgentId(p.agent?.id ?? '')
        setPhotos((p.mediaList ?? []).map((m: { id: string; url: string }) => ({ id: m.id, url: m.url })))
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Load failed')
      } finally {
        setLoading(false)
      }
    })()
  }, [editId])

  const toggleAmenity = (name: string) => {
    setAmenities((prev) => (prev.includes(name) ? prev.filter((a) => a !== name) : [...prev, name]))
  }

  const handleMediaPicked = (picked: MediaItem[]) => {
    setPhotos((prev) => {
      const existingIds = new Set(prev.map((p) => p.id))
      const additions = picked
        .filter((item) => !existingIds.has(item.id))
        .map((item) => ({ id: item.id, url: item.url }))
      return [...prev, ...additions]
    })
  }

  const makeCover = (index: number) => {
    if (index === 0) return
    setPhotos((prev) => {
      const next = [...prev]
      const [chosen] = next.splice(index, 1)
      next.unshift(chosen)
      return next
    })
  }

  const removePhoto = (index: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setSaveError('')
    setSavedRecently(false)
    try {
      const payload = {
        title,
        nameBn: nameBn || null,
        sku: sku || null,
        categoryId: categoryId || null,
        status,
        type,
        badgeLabel,
        priceMin: priceType === 'contact_for_price' ? 0 : Math.max(0, Number(priceMin) || 0),
        priceMax: priceType === 'contact_for_price' ? null : priceMax ? Number(priceMax) : null,
        dynamicSpecs: { ...existingDynamicSpecs, priceType },
        sizeMin: sizeMin ? Number(sizeMin) : null,
        sizeMax: sizeMax ? Number(sizeMax) : null,
        sizeUnit,
        bedrooms: Number(bedrooms) || 0,
        bathrooms: Number(bathrooms) || 0,
        garages: Number(garages) || 0,
        rooms: Number(rooms) || 0,
        floors: floors ? Number(floors) : null,
        address,
        city,
        area,
        summary,
        description,
        videoUrl,
        amenities,
        isFeatured,
        isPublished,
        agentId: agentId || null,
        mediaIds: photos.map((p) => p.id),
      }

      const endpoint = editId ? `/api/admin/properties/${editId}` : '/api/admin/properties'
      const method = editId ? 'PUT' : 'POST'

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok) throw new Error(data?.error || 'Failed to save property')

      if (editId) {
        setSavedRecently(true)
        setTimeout(() => setSavedRecently(false), 2500)
      } else {
        router.push('/admin/property/list')
      }
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="text-center py-5">
        <Spinner animation="border" variant="primary" />
      </div>
    )
  }

  return (
    <>
      <Form onSubmit={handleSubmit}>
        <Row className="g-3">
          <Col lg={8}>
            <Card className="mb-3">
              <CardHeader className="d-flex justify-content-between align-items-center">
                <h5 className="card-title mb-0">{editId ? 'Edit Property' : 'Property Information'}</h5>
                <Link href="/admin/property/list" className="btn btn-sm btn-light">
                  Back to List
                </Link>
              </CardHeader>
              <CardBody>
                <Row className="g-3">
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>Title / Product Name (EN) *</Form.Label>
                      <Form.Control
                        required
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="e.g. Shopno Land Housing – AAC Block 600 × 200 × 100 mm"
                      />
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>Bangla Name (বাংলা নাম)</Form.Label>
                      <Form.Control
                        value={nameBn}
                        onChange={(e) => setNameBn(e.target.value)}
                        placeholder="যেমন: স্বপ্ন ল্যান্ড হাউজিং – এএসি ব্লক"
                      />
                    </Form.Group>
                  </Col>
                  <Col md={4}>
                    <Form.Group>
                      <Form.Label>SKU</Form.Label>
                      <Form.Control
                        value={sku}
                        onChange={(e) => setSku(e.target.value)}
                        placeholder="e.g. SLH-AAC-100"
                      />
                    </Form.Group>
                  </Col>
                  <Col md={4}>
                    <Form.Group>
                      <Form.Label>Category</Form.Label>
                      <Form.Select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                        <option value="">Uncategorized</option>
                        {categories.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.parentId ? '↳ ' : ''}
                            {cat.nameBn ? `${cat.name} (${cat.nameBn})` : cat.name}
                          </option>
                        ))}
                      </Form.Select>
                    </Form.Group>
                  </Col>
                  <Col md={4}>
                    <Form.Group>
                      <Form.Label>Badge Label</Form.Label>
                      <Form.Control
                        value={badgeLabel}
                        onChange={(e) => setBadgeLabel(e.target.value)}
                        placeholder="Hot Offer / New"
                      />
                    </Form.Group>
                  </Col>

                  <Col md={4}>
                    <Form.Group>
                      <Form.Label>Listing Status</Form.Label>
                      <Form.Select value={status} onChange={(e) => setStatus(e.target.value)}>
                        <option value="SALE">For Sale</option>
                        <option value="RENT">For Rent</option>
                        <option value="SOLD">Sold</option>
                        <option value="RENTED">Rented</option>
                      </Form.Select>
                    </Form.Group>
                  </Col>
                  <Col md={4}>
                    <Form.Group>
                      <Form.Label>Property Type</Form.Label>
                      <Form.Select value={type} onChange={(e) => setType(e.target.value)}>
                        <option value="APARTMENT">Apartment</option>
                        <option value="HOUSE">House</option>
                        <option value="DUPLEX">Duplex</option>
                        <option value="VILLA">Villa</option>
                        <option value="LAND">Land / Plot</option>
                        <option value="COMMERCIAL">Commercial</option>
                        <option value="PHYSICAL">Physical Product</option>
                        <option value="DIGITAL">Digital Product</option>
                      </Form.Select>
                    </Form.Group>
                  </Col>
                  <Col md={4}>
                    <Form.Group>
                      <Form.Label>Size Unit</Form.Label>
                      <Form.Select value={sizeUnit} onChange={(e) => setSizeUnit(e.target.value)}>
                        <option value="sqft">Sq Ft</option>
                        <option value="katha">Katha</option>
                        <option value="decimal">Decimal (Shotok)</option>
                        <option value="piece">Piece</option>
                        <option value="meal">Meal</option>
                        <option value="month">Month</option>
                        <option value="unit">Unit</option>
                      </Form.Select>
                    </Form.Group>
                  </Col>

                  <Col md={3}>
                    <Form.Group>
                      <Form.Label>Price Display Mode</Form.Label>
                      <Form.Select
                        value={priceType}
                        onChange={(e) => setPriceType(e.target.value as 'fixed' | 'starting_from' | 'contact_for_price')}
                      >
                        <option value="fixed">Fixed / Range Price</option>
                        <option value="starting_from">Starting From</option>
                        <option value="contact_for_price">Contact for Price</option>
                      </Form.Select>
                    </Form.Group>
                  </Col>
                  <Col md={3}>
                    <Form.Group>
                      <Form.Label>
                        Price ({currencyCode}) *{' '}
                        <Link href="/admin/settings" className="fs-11 text-muted fw-normal">
                          (Change)
                        </Link>
                      </Form.Label>
                      <InputGroup>
                        <InputGroup.Text>{currencySign}</InputGroup.Text>
                        <Form.Control
                          type="number"
                          required={priceType !== 'contact_for_price'}
                          disabled={priceType === 'contact_for_price'}
                          value={priceType === 'contact_for_price' ? '0' : priceMin}
                          onChange={(e) => {
                            setPriceMin(e.target.value)
                            if (Number(e.target.value) > 0 && priceType === 'contact_for_price') {
                              setPriceType('fixed')
                            }
                          }}
                        />
                      </InputGroup>
                    </Form.Group>
                  </Col>
                  <Col md={3}>
                    <Form.Group>
                      <Form.Label>Max Price ({currencyCode})</Form.Label>
                      <InputGroup>
                        <InputGroup.Text>{currencySign}</InputGroup.Text>
                        <Form.Control
                          type="number"
                          disabled={priceType === 'contact_for_price'}
                          value={priceType === 'contact_for_price' ? '' : priceMax}
                          onChange={(e) => setPriceMax(e.target.value)}
                        />
                      </InputGroup>
                    </Form.Group>
                  </Col>
                  <Col md={3}>
                    <Form.Group>
                      <Form.Label>Size Min</Form.Label>
                      <Form.Control type="number" value={sizeMin} onChange={(e) => setSizeMin(e.target.value)} />
                    </Form.Group>
                  </Col>
                  <Col md={3}>
                    <Form.Group>
                      <Form.Label>Size Max</Form.Label>
                      <Form.Control type="number" value={sizeMax} onChange={(e) => setSizeMax(e.target.value)} />
                    </Form.Group>
                  </Col>

                  <Col md={3}>
                    <Form.Group>
                      <Form.Label>Bedrooms</Form.Label>
                      <Form.Control type="number" value={bedrooms} onChange={(e) => setBedrooms(e.target.value)} />
                    </Form.Group>
                  </Col>
                  <Col md={3}>
                    <Form.Group>
                      <Form.Label>Bathrooms</Form.Label>
                      <Form.Control type="number" value={bathrooms} onChange={(e) => setBathrooms(e.target.value)} />
                    </Form.Group>
                  </Col>
                  <Col md={3}>
                    <Form.Group>
                      <Form.Label>Garages</Form.Label>
                      <Form.Control type="number" value={garages} onChange={(e) => setGarages(e.target.value)} />
                    </Form.Group>
                  </Col>
                  <Col md={3}>
                    <Form.Group>
                      <Form.Label>Floors</Form.Label>
                      <Form.Control type="number" value={floors} onChange={(e) => setFloors(e.target.value)} />
                    </Form.Group>
                  </Col>

                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>Address *</Form.Label>
                      <Form.Control required value={address} onChange={(e) => setAddress(e.target.value)} />
                    </Form.Group>
                  </Col>
                  <Col md={3}>
                    <Form.Group>
                      <Form.Label>Area</Form.Label>
                      <Form.Control value={area} onChange={(e) => setArea(e.target.value)} placeholder="Uttara / Gulshan" />
                    </Form.Group>
                  </Col>
                  <Col md={3}>
                    <Form.Group>
                      <Form.Label>City *</Form.Label>
                      <Form.Control required value={city} onChange={(e) => setCity(e.target.value)} />
                    </Form.Group>
                  </Col>

                  <Col md={12}>
                    <Form.Group>
                      <Form.Label>Short Summary</Form.Label>
                      <Form.Control value={summary} onChange={(e) => setSummary(e.target.value)} />
                    </Form.Group>
                  </Col>
                  <Col md={12}>
                    <Form.Group>
                      <Form.Label>Full Description</Form.Label>
                      <Form.Control
                        as="textarea"
                        rows={4}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                      />
                    </Form.Group>
                  </Col>
                </Row>
              </CardBody>
            </Card>

            <Card>
              <CardHeader>
                <h5 className="card-title mb-0">Amenities</h5>
              </CardHeader>
              <CardBody>
                <Row className="g-2">
                  {AMENITY_OPTIONS.map((item) => (
                    <Col xs={6} sm={4} md={3} key={item}>
                      <Form.Check
                        type="checkbox"
                        id={`amenity-${item}`}
                        label={item}
                        checked={amenities.includes(item)}
                        onChange={() => toggleAmenity(item)}
                      />
                    </Col>
                  ))}
                </Row>
              </CardBody>
            </Card>
          </Col>

          <Col lg={4}>
            <Card className="mb-3">
              <CardHeader className="d-flex justify-content-between align-items-center">
                <h5 className="card-title mb-0">Property Gallery</h5>
                <Button size="sm" variant="primary" onClick={() => setShowPicker(true)}>
                  <IconifyIcon icon="ri:folder-image-line" className="me-1" />
                  Select Photos
                </Button>
              </CardHeader>
              <CardBody>
                {photos.length === 0 ? (
                  <div className="text-center text-muted py-4 border rounded bg-light-subtle">
                    No photos selected. Click &quot;Select Photos&quot; to pick from File Manager.
                  </div>
                ) : (
                  <Row className="g-2">
                    {photos.map((photo, idx) => (
                      <Col xs={6} key={photo.id}>
                        <div className="border rounded p-1 position-relative">
                          <img
                            src={photo.url}
                            alt={`Photo ${idx + 1}`}
                            style={{ width: '100%', height: 90, objectFit: 'cover' }}
                            className="rounded"
                          />
                          {idx === 0 && (
                            <Badge bg="success" className="position-absolute top-0 start-0 m-2">
                              Cover
                            </Badge>
                          )}
                          <div className="d-flex justify-content-between mt-1">
                            {idx !== 0 ? (
                              <Button size="sm" variant="light" className="py-0 px-1 fs-11" onClick={() => makeCover(idx)}>
                                Set Cover
                              </Button>
                            ) : (
                              <span className="fs-11 text-success fw-medium">Main</span>
                            )}
                            <Button
                              size="sm"
                              variant="soft-danger"
                              className="py-0 px-1"
                              onClick={() => removePhoto(idx)}
                            >
                              <IconifyIcon icon="ri:close-line" />
                            </Button>
                          </div>
                        </div>
                      </Col>
                    ))}
                  </Row>
                )}
              </CardBody>
            </Card>

            <Card className="mb-3">
              <CardHeader>
                <h5 className="card-title mb-0">Visibility & Options</h5>
              </CardHeader>
              <CardBody>
                <Form.Check
                  type="switch"
                  id="prop-published"
                  label="Published on Live Site"
                  className="mb-2"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                />
                <Form.Check
                  type="switch"
                  id="prop-featured"
                  label="Featured Property"
                  className="mb-3"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                />
                <Form.Group className="mb-3">
                  <Form.Label className="fs-12">Assigned Agent</Form.Label>
                  <Form.Select size="sm" value={agentId} onChange={(e) => setAgentId(e.target.value)}>
                    <option value="">Unassigned</option>
                    {agents.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} ({a.designation})
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
                <Form.Group>
                  <Form.Label className="fs-12">Video Tour URL (Optional)</Form.Label>
                  <Form.Control
                    size="sm"
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                    placeholder="https://youtube.com/..."
                  />
                </Form.Group>
              </CardBody>
            </Card>

            {saveError && <div className="text-danger fs-12 mb-2">{saveError}</div>}
            <Button type="submit" variant={savedRecently ? 'success' : 'primary'} size="lg" className="w-100" disabled={saving}>
              {saving ? 'Saving...' : savedRecently ? '✓ Saved' : editId ? 'Update Property' : 'Publish Property'}
            </Button>
          </Col>
        </Row>
      </Form>

      <MediaPickerModal
        show={showPicker}
        onHide={() => setShowPicker(false)}
        multiple
        initialFolder="properties"
        selectedUrls={photos.map((p) => p.url)}
        onSelect={handleMediaPicked}
      />
    </>
  )
}
