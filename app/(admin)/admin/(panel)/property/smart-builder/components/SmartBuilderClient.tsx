'use client'

import MediaPickerModal, { type MediaItem } from '@admin/components/media/MediaPickerModal'
import PhotoEditorModal from '@admin/components/media/PhotoEditorModal'
import IconifyIcon from '@admin/components/wrappers/IconifyIcon'
import { useAdminSettings } from '@admin/context/useAdminSettings'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Badge, Button, Card, CardBody, CardFooter, CardHeader, Col, Form, InputGroup, Modal, Row, Spinner } from 'react-bootstrap'
import { toast } from 'react-toastify'

type CommerceMode = 'SALE' | 'RENT' | 'INSTALLMENT' | 'PHYSICAL' | 'DIGITAL'
type PropertyTypeEnum = 'APARTMENT' | 'VILLA' | 'HOUSE' | 'LAND' | 'COMMERCIAL' | 'DUPLEX' | 'PHYSICAL' | 'DIGITAL'

type CategoryItem = {
  id: string
  name: string
  slug: string
  description?: string | null
  parentId?: string | null
}

type TypeConfigItem = {
  id: string
  name: string
  slug: string
}

type SelectedPhoto = {
  id?: string
  url: string
  isExternal?: boolean
}

const STEPS = [
  { num: 1, title: 'Type & Category', icon: 'ri:apps-2-line' },
  { num: 2, title: 'Description & Specs', icon: 'ri:file-text-line' },
  { num: 3, title: 'Pricing & Engine', icon: 'ri:money-dollar-circle-line' },
  { num: 4, title: 'Media & Video', icon: 'ri:image-2-line' },
  { num: 5, title: 'Tags, SEO & Publish', icon: 'ri:search-eye-line' },
]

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

export default function SmartBuilderClient() {
  const router = useRouter()
  const { currencySign } = useAdminSettings()
  const editorRef = useRef<HTMLDivElement>(null)

  const [step, setStep] = useState(1)
  const [saving, setSaving] = useState(false)

  // Taxonomy state
  const [categories, setCategories] = useState<CategoryItem[]>([])
  const [customTypes, setCustomTypes] = useState<TypeConfigItem[]>([])
  const [agents, setAgents] = useState<Array<{ id: string; name: string; designation: string }>>([])

  // Step 1: Classification & Basic Info
  const [commerceMode, setCommerceMode] = useState<CommerceMode>('SALE')
  const [type, setType] = useState<PropertyTypeEnum>('APARTMENT')
  const [customTypeId, setCustomTypeId] = useState('')
  const [parentCategoryId, setParentCategoryId] = useState('')
  const [subCategoryId, setSubCategoryId] = useState('')
  const [title, setTitle] = useState('')
  const [badgeLabel, setBadgeLabel] = useState('')
  const [summary, setSummary] = useState('')
  const [address, setAddress] = useState('')
  const [city, setCity] = useState('Dhaka')
  const [area, setArea] = useState('')

  // Step 2: Rich Description & Dynamic Specs
  const [descriptionHtml, setDescriptionHtml] = useState('')
  const [sizeMin, setSizeMin] = useState('')
  const [sizeUnit, setSizeUnit] = useState('sqft')
  const [bedrooms, setBedrooms] = useState('3')
  const [bathrooms, setBathrooms] = useState('2')
  const [garages, setGarages] = useState('1')
  const [rooms, setRooms] = useState('5')
  const [floors, setFloors] = useState('')
  const [amenities, setAmenities] = useState<string[]>(['Parking', 'Security'])
  // Land-specific
  const [plotNo, setPlotNo] = useState('')
  const [mouza, setMouza] = useState('')
  const [roadWidth, setRoadWidth] = useState('')
  const [facing, setFacing] = useState('South')
  const [mutationStatus, setMutationStatus] = useState('Updated')
  // Physical / Digital-specific
  const [sku, setSku] = useState('')
  const [stockQty, setStockQty] = useState('10')
  const [digitalUrl, setDigitalUrl] = useState('')

  // Step 3: Dynamic Pricing, Rent & Installment Engine
  const [priceMin, setPriceMin] = useState('')
  const [priceMax, setPriceMax] = useState('')
  const [priceType, setPriceType] = useState<'fixed' | 'starting_from' | 'contact_for_price'>('fixed')
  const [securityDeposit, setSecurityDeposit] = useState('')
  const [serviceCharge, setServiceCharge] = useState('')
  const [minLeaseMonths, setMinLeaseMonths] = useState('12')
  const [billingDay, setBillingDay] = useState('5')
  const [bookingMoney, setBookingMoney] = useState('')
  const [downPayment, setDownPayment] = useState('')
  const [installmentCount, setInstallmentCount] = useState('12')
  const [agentId, setAgentId] = useState('')

  // Step 4: Media & Video
  const [photos, setPhotos] = useState<SelectedPhoto[]>([])
  const [externalImageUrl, setExternalImageUrl] = useState('')
  const [videoUrl, setVideoUrl] = useState('')
  const [showPicker, setShowPicker] = useState(false)
  const [pickerForEditor, setPickerForEditor] = useState(false)
  const [cropTarget, setCropTarget] = useState<SelectedPhoto | null>(null)

  // Step 5: Tags, SEO & Publish
  const [tags, setTags] = useState<string[]>(['Verified'])
  const [tagInput, setTagInput] = useState('')
  const [seoTitle, setSeoTitle] = useState('')
  const [seoDescription, setSeoDescription] = useState('')
  const [seoKeywords, setSeoKeywords] = useState('')
  const [isFeatured, setIsFeatured] = useState(false)

  // Inline Modals for Adding Category / Type
  const [showCatModal, setShowCatModal] = useState(false)
  const [newCatName, setNewCatName] = useState('')
  const [newCatParentId, setNewCatParentId] = useState('')
  const [newCatDesc, setNewCatDesc] = useState('')
  const [savingCat, setSavingCat] = useState(false)

  const [showTypeModal, setShowTypeModal] = useState(false)
  const [newTypeName, setNewTypeName] = useState('')
  const [savingType, setSavingType] = useState(false)

  const loadTaxonomies = useCallback(async () => {
    try {
      const [catRes, typeRes, agentRes] = await Promise.all([
        fetch('/api/admin/categories'),
        fetch('/api/admin/property-types'),
        fetch('/api/admin/agents'),
      ])
      if (catRes.ok) {
        const d = await catRes.json()
        setCategories(d.items ?? [])
      }
      if (typeRes.ok) {
        const d = await typeRes.json()
        setCustomTypes(d.items ?? [])
      }
      if (agentRes.ok) {
        const d = await agentRes.json()
        setAgents(d.items ?? [])
      }
    } catch {
      // non-blocking
    }
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Load the remote picker options on entry.
    loadTaxonomies()
  }, [loadTaxonomies])

  const parentCategories = useMemo(
    () => categories.filter((c) => !c.parentId),
    [categories],
  )

  const subCategories = useMemo(
    () => categories.filter((c) => c.parentId === parentCategoryId),
    [categories, parentCategoryId],
  )

  const handleTypeChange = (nextType: PropertyTypeEnum) => {
    setType(nextType)
    setSizeUnit((prev) => {
      if (nextType === 'LAND' && prev === 'sqft') return 'katha'
      if (nextType !== 'LAND' && prev === 'katha') return 'sqft'
      return prev
    })
  }

  useEffect(() => {
    if (step === 2 && editorRef.current && editorRef.current.innerHTML !== descriptionHtml) {
      editorRef.current.innerHTML = descriptionHtml
    }
    // Only hydrate editor DOM when entering Step 2
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step])

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newCatName.trim()) return
    setSavingCat(true)
    try {
      const res = await fetch('/api/admin/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newCatName.trim(),
          parentId: newCatParentId || null,
          description: newCatDesc.trim() || null,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to create category')
      toast.success(`Category "${data.item.name}" created`)
      setNewCatName('')
      setNewCatDesc('')
      setShowCatModal(false)
      await loadTaxonomies()
      if (data.item.parentId) {
        setParentCategoryId(data.item.parentId)
        setSubCategoryId(data.item.id)
      } else {
        setParentCategoryId(data.item.id)
        setSubCategoryId('')
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create category')
    } finally {
      setSavingCat(false)
    }
  }

  const handleCreateType = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTypeName.trim()) return
    setSavingType(true)
    try {
      const res = await fetch('/api/admin/property-types', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newTypeName.trim() }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to create type')
      toast.success(`Type "${data.item.name}" created`)
      setNewTypeName('')
      setShowTypeModal(false)
      await loadTaxonomies()
      setCustomTypeId(data.item.id)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create type')
    } finally {
      setSavingType(false)
    }
  }

  const execEditorCmd = (cmd: string, value?: string) => {
    editorRef.current?.focus()
    document.execCommand(cmd, false, value)
    if (editorRef.current) {
      setDescriptionHtml(editorRef.current.innerHTML)
    }
  }

  const insertImageIntoEditor = (url: string) => {
    editorRef.current?.focus()
    const source = new URL(url, window.location.origin)
    if (!['https:', 'http:'].includes(source.protocol)) return
    const image = document.createElement('img')
    image.src = source.origin === window.location.origin ? `${source.pathname}${source.search}` : source.href
    image.alt = 'Property detail'
    document.execCommand('insertHTML', false, image.outerHTML)
    if (editorRef.current) {
      setDescriptionHtml(editorRef.current.innerHTML)
    }
  }

  const handleAddExternalPhoto = () => {
    const clean = externalImageUrl.trim()
    if (!clean) return
    if (!/^https?:\/\/|^\/(uploads|assets)\//i.test(clean)) {
      toast.warning('Enter a valid http(s):// or /uploads/ image URL')
      return
    }
    if (photos.some((p) => p.url.split('?')[0] === clean.split('?')[0])) {
      toast.info('This image is already in the gallery.')
      setExternalImageUrl('')
      return
    }
    setPhotos((prev) => [...prev, { url: clean, isExternal: true }])
    setExternalImageUrl('')
  }

  const handleAddTag = () => {
    const clean = tagInput.trim()
    if (!clean) return
    if (!tags.includes(clean)) setTags((prev) => [...prev, clean])
    setTagInput('')
  }

  const handleSaveListing = async (publish: boolean) => {
    if (!title.trim() || !address.trim()) {
      toast.error('Title and Address are required (Step 1)')
      setStep(1)
      return
    }
    if (commerceMode === 'RENT') {
      const bDay = Number(billingDay || 5)
      if (!Number.isInteger(bDay) || bDay < 1 || bDay > 28) {
        toast.error('Billing day must be between 1 and 28.')
        setStep(3)
        return
      }
    }

    setSaving(true)
    try {
      const mappedStatus = commerceMode === 'RENT' ? 'RENT' : 'SALE'
      const mediaIds = photos.filter((p) => p.id && !p.isExternal).map((p) => p.id as string)
      const mediaUrls = photos.filter((p) => !p.id || p.isExternal).map((p) => p.url)
      const effectiveModePriceType =
        commerceMode === 'RENT' || commerceMode === 'INSTALLMENT' ? 'fixed' : priceType
      const effectivePriceMin =
        effectiveModePriceType === 'contact_for_price' ? 0 : Math.max(0, Number(priceMin || 0))
      const dynamicSpecs = {
        commerceMode,
        priceType: effectiveModePriceType,
        land: type === 'LAND' ? { plotNo, mouza, roadWidth, facing, mutationStatus } : undefined,
        rentTerms:
          commerceMode === 'RENT'
            ? {
                monthlyRent: effectivePriceMin,
                securityDeposit: Number(securityDeposit || 0),
                serviceCharge: Number(serviceCharge || 0),
                minLeaseMonths: Number(minLeaseMonths || 12),
                billingDay: Number(billingDay || 5),
              }
            : undefined,
        installmentPlan:
          commerceMode === 'INSTALLMENT'
            ? {
                totalPrice: effectivePriceMin,
                bookingMoney: Number(bookingMoney || 0),
                downPayment: Number(downPayment || 0),
                installmentCount: Number(installmentCount || 12),
              }
            : undefined,
        physical: commerceMode === 'PHYSICAL' ? { sku, stockQty: Number(stockQty || 0) } : undefined,
        digital: commerceMode === 'DIGITAL' ? { digitalUrl } : undefined,
      }

      const payload = {
        title: title.trim(),
        summary: summary.trim() || null,
        description: descriptionHtml || editorRef.current?.innerHTML || null,
        status: mappedStatus,
        type,
        commerceMode,
        categoryId: subCategoryId || parentCategoryId || null,
        customTypeId: customTypeId || null,
        badgeLabel: badgeLabel.trim() || null,
        tags,
        seoMeta: {
          metaTitle: seoTitle.trim() || title.trim(),
          metaDescription: seoDescription.trim() || summary.trim(),
          keywords: seoKeywords.trim(),
          ogImage: photos[0]?.url || null,
        },
        dynamicSpecs,
        priceMin: effectivePriceMin,
        priceMax: priceType === 'contact_for_price' ? null : priceMax ? Number(priceMax) : null,
        sizeMin: sizeMin ? Number(sizeMin) : null,
        sizeUnit,
        bedrooms: type === 'LAND' || commerceMode === 'PHYSICAL' || commerceMode === 'DIGITAL' ? 0 : Number(bedrooms || 0),
        bathrooms: type === 'LAND' || commerceMode === 'PHYSICAL' || commerceMode === 'DIGITAL' ? 0 : Number(bathrooms || 0),
        garages: type === 'LAND' || commerceMode === 'PHYSICAL' || commerceMode === 'DIGITAL' ? 0 : Number(garages || 0),
        rooms: type === 'LAND' || commerceMode === 'PHYSICAL' || commerceMode === 'DIGITAL' ? 0 : Number(rooms || 0),
        floors: floors ? Number(floors) : null,
        address: address.trim(),
        city: city.trim() || 'Dhaka',
        area: area.trim() || null,
        amenities,
        videoUrl: videoUrl.trim() || null,
        isFeatured,
        isPublished: publish,
        agentId: agentId || null,
        mediaIds,
        mediaUrls,
      }

      const res = await fetch('/api/admin/properties', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to save listing')

      toast.success(publish ? 'Published via Smart Builder!' : 'Saved as Draft!')
      router.push('/admin/property/list')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <Card
        className="border-0 mb-4"
        style={{
          borderRadius: 16,
          boxShadow: '0 14px 38px rgba(15, 23, 42, 0.08)',
        }}
      >
        <CardHeader className="bg-white border-bottom py-3 px-4">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
            <div>
              <h5 className="mb-0 fw-bold d-flex align-items-center gap-2">
                <IconifyIcon icon="ri:sparkling-2-fill" className="text-primary" />
                <span>Smart Unified Builder</span>
                <Badge bg="primary-subtle" text="primary" className="fs-11">
                  Sale • Rent • Land • Products
                </Badge>
              </h5>
              <small className="text-muted">
                Build properties, rentals, land plots, or products with dynamic fields &amp; rich media.
              </small>
            </div>
            <Link href="/admin/property/list" className="btn btn-sm btn-light border">
              All Properties
            </Link>
          </div>

          {/* 5-Step Wizard Progress Bar */}
          <div className="d-flex flex-wrap gap-2">
            {STEPS.map((s) => {
              const active = step === s.num
              const completed = step > s.num
              return (
                <button
                  key={s.num}
                  type="button"
                  onClick={() => setStep(s.num)}
                  className={`btn btn-sm d-inline-flex align-items-center gap-2 rounded-pill px-3 py-2 ${
                    active
                      ? 'btn-primary shadow-sm'
                      : completed
                        ? 'btn-soft-success'
                        : 'btn-light border text-muted'
                  }`}
                >
                  <IconifyIcon icon={completed ? 'ri:check-line' : s.icon} width={15} height={15} />
                  <span className="fw-semibold">
                    {s.num}. {s.title}
                  </span>
                </button>
              )
            })}
          </div>
        </CardHeader>

        <CardBody className="p-4">
          {/* STEP 1: MODE, TYPE, CATEGORY & BASIC INFO */}
          {step === 1 && (
            <Row className="g-3">
              <Col xs={12}>
                <Form.Label className="fw-semibold">1. Select Commerce / Listing Mode *</Form.Label>
                <div className="d-flex flex-wrap gap-2">
                  {(
                    [
                      { key: 'SALE', label: 'For Sale (Property / Land)', icon: 'ri:home-smile-line' },
                      { key: 'RENT', label: 'For Rent (Monthly Lease)', icon: 'ri:key-2-line' },
                      { key: 'INSTALLMENT', label: 'Installment / Booking', icon: 'ri:calendar-check-line' },
                      { key: 'PHYSICAL', label: 'Physical Product', icon: 'ri:box-3-line' },
                      { key: 'DIGITAL', label: 'Digital Product', icon: 'ri:file-download-line' },
                    ] as const
                  ).map((m) => (
                    <Button
                      key={m.key}
                      type="button"
                      variant={commerceMode === m.key ? 'primary' : 'outline-secondary'}
                      className="rounded-pill d-inline-flex align-items-center gap-2"
                      onClick={() => {
                        setCommerceMode(m.key)
                        if (m.key === 'PHYSICAL') handleTypeChange('PHYSICAL')
                        else if (m.key === 'DIGITAL') handleTypeChange('DIGITAL')
                        else if (type === 'PHYSICAL' || type === 'DIGITAL') handleTypeChange('APARTMENT')
                      }}
                    >
                      <IconifyIcon icon={m.icon} />
                      <span>{m.label}</span>
                    </Button>
                  ))}
                </div>
              </Col>

              <Col md={4}>
                <Form.Label className="fw-semibold d-flex justify-content-between">
                  <span>Property / Item Type *</span>
                  <button
                    type="button"
                    className="btn btn-link btn-sm p-0 text-decoration-none"
                    onClick={() => setShowTypeModal(true)}
                  >
                    + Add Type
                  </button>
                </Form.Label>
                <Form.Select value={type} onChange={(e) => handleTypeChange(e.target.value as PropertyTypeEnum)}>
                  <option value="APARTMENT">Apartment / Flat</option>
                  <option value="LAND">Land / Plot</option>
                  <option value="HOUSE">House</option>
                  <option value="VILLA">Villa</option>
                  <option value="DUPLEX">Duplex</option>
                  <option value="COMMERCIAL">Commercial Space</option>
                  <option value="PHYSICAL">Physical Product</option>
                  <option value="DIGITAL">Digital Product</option>
                </Form.Select>
                {customTypes.length > 0 && (
                  <Form.Select
                    size="sm"
                    className="mt-2"
                    value={customTypeId}
                    onChange={(e) => setCustomTypeId(e.target.value)}
                  >
                    <option value="">Optional Custom Type...</option>
                    {customTypes.map((ct) => (
                      <option key={ct.id} value={ct.id}>
                        {ct.name}
                      </option>
                    ))}
                  </Form.Select>
                )}
              </Col>

              <Col md={4}>
                <Form.Label className="fw-semibold d-flex justify-content-between">
                  <span>Category</span>
                  <button
                    type="button"
                    className="btn btn-link btn-sm p-0 text-decoration-none"
                    onClick={() => {
                      setNewCatParentId('')
                      setShowCatModal(true)
                    }}
                  >
                    + Add Category
                  </button>
                </Form.Label>
                <Form.Select
                  value={parentCategoryId}
                  onChange={(e) => {
                    setParentCategoryId(e.target.value)
                    setSubCategoryId('')
                  }}
                >
                  <option value="">Select Category...</option>
                  {parentCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Form.Select>
              </Col>

              <Col md={4}>
                <Form.Label className="fw-semibold d-flex justify-content-between">
                  <span>Sub-Category</span>
                  <button
                    type="button"
                    className="btn btn-link btn-sm p-0 text-decoration-none"
                    onClick={() => {
                      setNewCatParentId(parentCategoryId)
                      setShowCatModal(true)
                    }}
                  >
                    + Add Sub-Category
                  </button>
                </Form.Label>
                <Form.Select
                  value={subCategoryId}
                  onChange={(e) => setSubCategoryId(e.target.value)}
                  disabled={!parentCategoryId}
                >
                  <option value="">{parentCategoryId ? 'Select Sub-Category...' : 'Choose Category first'}</option>
                  {subCategories.map((sc) => (
                    <option key={sc.id} value={sc.id}>
                      {sc.name}
                    </option>
                  ))}
                </Form.Select>
              </Col>

              <Col md={8}>
                <Form.Label className="fw-semibold">Listing / Product Title *</Form.Label>
                <Form.Control
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. 5 Katha Corner Residential Plot in Bashundhara Block M"
                />
              </Col>

              <Col md={4}>
                <Form.Label className="fw-semibold">Badge Label</Form.Label>
                <Form.Control
                  value={badgeLabel}
                  onChange={(e) => setBadgeLabel(e.target.value)}
                  placeholder="Hot Offer / New / Ready"
                />
              </Col>

              <Col xs={12}>
                <Form.Label className="fw-semibold">Short Description</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={2}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Concise 1–2 line summary shown in cards and previews..."
                />
              </Col>

              <Col md={6}>
                <Form.Label className="fw-semibold">Address / Location *</Form.Label>
                <Form.Control
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="House, Road, Block / Sector"
                />
              </Col>
              <Col md={3}>
                <Form.Label className="fw-semibold">City</Form.Label>
                <Form.Control value={city} onChange={(e) => setCity(e.target.value)} />
              </Col>
              <Col md={3}>
                <Form.Label className="fw-semibold">Area / Thana</Form.Label>
                <Form.Control value={area} onChange={(e) => setArea(e.target.value)} placeholder="Uttara / Gulshan" />
              </Col>
            </Row>
          )}

          {/* STEP 2: RICH TEXT DESCRIPTION & DYNAMIC SPECS */}
          {step === 2 && (
            <Row className="g-4">
              <Col xs={12}>
                <Form.Label className="fw-semibold">Full Description (Rich Document Editor)</Form.Label>
                <div className="border rounded overflow-hidden">
                  <div className="bg-light border-bottom p-2 d-flex flex-wrap gap-1">
                    <Button size="sm" variant="white" className="border" onClick={() => execEditorCmd('bold')} title="Bold">
                      <strong>B</strong>
                    </Button>
                    <Button size="sm" variant="white" className="border" onClick={() => execEditorCmd('italic')} title="Italic">
                      <em>I</em>
                    </Button>
                    <Button size="sm" variant="white" className="border" onClick={() => execEditorCmd('underline')} title="Underline">
                      <u>U</u>
                    </Button>
                    <Button
                      size="sm"
                      variant="white"
                      className="border"
                      onClick={() => execEditorCmd('hiliteColor', '#fef08a')}
                      title="Highlight Text"
                    >
                      <span style={{ background: '#fef08a', padding: '0 4px' }}>Highlight</span>
                    </Button>
                    <Button size="sm" variant="white" className="border" onClick={() => execEditorCmd('formatBlock', 'H3')}>
                      H3
                    </Button>
                    <Button size="sm" variant="white" className="border" onClick={() => execEditorCmd('insertUnorderedList')}>
                      • List
                    </Button>
                    <Button size="sm" variant="white" className="border" onClick={() => execEditorCmd('insertOrderedList')}>
                      1. List
                    </Button>
                    <Button
                      size="sm"
                      variant="white"
                      className="border"
                      onClick={() => {
                        setPickerForEditor(true)
                        setShowPicker(true)
                      }}
                    >
                      <IconifyIcon icon="ri:image-add-line" className="me-1" />
                      Insert Image
                    </Button>
                  </div>
                  <div
                    ref={editorRef}
                    contentEditable
                    suppressContentEditableWarning
                    onInput={(e) => setDescriptionHtml(e.currentTarget.innerHTML)}
                    className="p-3 bg-white"
                    style={{ minHeight: 190, outline: 'none' }}
                    onPaste={event => {
                      event.preventDefault()
                      execEditorCmd('insertText', event.clipboardData.getData('text/plain'))
                    }}
                    onDrop={event => event.preventDefault()}
                  />
                </div>
              </Col>

              {/* Dynamic Specs Based on Type / Mode */}
              <Col xs={12}>
                <div className="border rounded p-3 bg-light-subtle">
                  <h6 className="fw-bold mb-3">
                    Dynamic Specifications ({type} • {commerceMode})
                  </h6>

                  {type === 'LAND' ? (
                    <Row className="g-3">
                      <Col md={3}>
                        <Form.Label>Land Size</Form.Label>
                        <Form.Control type="number" value={sizeMin} onChange={(e) => setSizeMin(e.target.value)} placeholder="5" />
                      </Col>
                      <Col md={3}>
                        <Form.Label>Unit</Form.Label>
                        <Form.Select value={sizeUnit} onChange={(e) => setSizeUnit(e.target.value)}>
                          <option value="katha">Katha</option>
                          <option value="decimal">Decimal (Shotok)</option>
                          <option value="bigha">Bigha</option>
                          <option value="sqft">Sqft</option>
                        </Form.Select>
                      </Col>
                      <Col md={3}>
                        <Form.Label>Plot / Dag No.</Form.Label>
                        <Form.Control value={plotNo} onChange={(e) => setPlotNo(e.target.value)} placeholder="Plot 14 / Dag 201" />
                      </Col>
                      <Col md={3}>
                        <Form.Label>Mouza</Form.Label>
                        <Form.Control value={mouza} onChange={(e) => setMouza(e.target.value)} placeholder="Joar Sahara" />
                      </Col>
                      <Col md={4}>
                        <Form.Label>Road Width (ft)</Form.Label>
                        <Form.Control value={roadWidth} onChange={(e) => setRoadWidth(e.target.value)} placeholder="40 ft" />
                      </Col>
                      <Col md={4}>
                        <Form.Label>Facing</Form.Label>
                        <Form.Select value={facing} onChange={(e) => setFacing(e.target.value)}>
                          <option value="South">South</option>
                          <option value="North">North</option>
                          <option value="East">East</option>
                          <option value="West">West</option>
                        </Form.Select>
                      </Col>
                      <Col md={4}>
                        <Form.Label>Mutation Status</Form.Label>
                        <Form.Select value={mutationStatus} onChange={(e) => setMutationStatus(e.target.value)}>
                          <option value="Updated">Updated (Namjari Complete)</option>
                          <option value="In Progress">In Progress</option>
                          <option value="Not Yet">Not Yet</option>
                        </Form.Select>
                      </Col>
                    </Row>
                  ) : commerceMode === 'PHYSICAL' ? (
                    <Row className="g-3">
                      <Col md={4}>
                        <Form.Label>SKU Code</Form.Label>
                        <Form.Control value={sku} onChange={(e) => setSku(e.target.value)} placeholder="SL-PROD-001" />
                      </Col>
                      <Col md={4}>
                        <Form.Label>Stock Quantity</Form.Label>
                        <Form.Control type="number" value={stockQty} onChange={(e) => setStockQty(e.target.value)} />
                      </Col>
                      <Col md={4}>
                        <Form.Label>Dimensions / Weight</Form.Label>
                        <Form.Control value={sizeMin} onChange={(e) => setSizeMin(e.target.value)} placeholder="Optional" />
                      </Col>
                    </Row>
                  ) : commerceMode === 'DIGITAL' ? (
                    <Row className="g-3">
                      <Col md={8}>
                        <Form.Label>Downloadable File / Asset URL</Form.Label>
                        <Form.Control value={digitalUrl} onChange={(e) => setDigitalUrl(e.target.value)} placeholder="https://..." />
                      </Col>
                      <Col md={4}>
                        <Form.Label>File Size / Format</Form.Label>
                        <Form.Control value={sizeUnit} onChange={(e) => setSizeUnit(e.target.value)} placeholder="PDF / CAD" />
                      </Col>
                    </Row>
                  ) : (
                    <Row className="g-3">
                      <Col md={2}>
                        <Form.Label>Size</Form.Label>
                        <Form.Control type="number" value={sizeMin} onChange={(e) => setSizeMin(e.target.value)} placeholder="1450" />
                      </Col>
                      <Col md={2}>
                        <Form.Label>Unit</Form.Label>
                        <Form.Select value={sizeUnit} onChange={(e) => setSizeUnit(e.target.value)}>
                          <option value="sqft">Sqft</option>
                          <option value="katha">Katha</option>
                        </Form.Select>
                      </Col>
                      <Col md={2}>
                        <Form.Label>Bedrooms</Form.Label>
                        <Form.Control type="number" value={bedrooms} onChange={(e) => setBedrooms(e.target.value)} />
                      </Col>
                      <Col md={2}>
                        <Form.Label>Bathrooms</Form.Label>
                        <Form.Control type="number" value={bathrooms} onChange={(e) => setBathrooms(e.target.value)} />
                      </Col>
                      <Col md={2}>
                        <Form.Label>Garages</Form.Label>
                        <Form.Control type="number" value={garages} onChange={(e) => setGarages(e.target.value)} />
                      </Col>
                      <Col md={2}>
                        <Form.Label>Floor</Form.Label>
                        <Form.Control type="number" value={floors} onChange={(e) => setFloors(e.target.value)} placeholder="4" />
                      </Col>
                      <Col xs={12}>
                        <Form.Label className="d-block">Amenities</Form.Label>
                        <div className="d-flex flex-wrap gap-2">
                          {AMENITY_OPTIONS.map((a) => (
                            <Form.Check
                              key={a}
                              type="checkbox"
                              id={`sb-am-${a}`}
                              label={a}
                              checked={amenities.includes(a)}
                              onChange={(e) =>
                                setAmenities((prev) =>
                                  e.target.checked ? [...prev, a] : prev.filter((x) => x !== a),
                                )
                              }
                            />
                          ))}
                        </div>
                      </Col>
                    </Row>
                  )}
                </div>
              </Col>
            </Row>
          )}

          {/* STEP 3: DYNAMIC PRICING, RENT & INSTALLMENT ENGINE */}
          {step === 3 && (
            <Row className="g-3">
              {commerceMode === 'RENT' ? (
                <>
                  <Col md={4}>
                    <Form.Label className="fw-semibold">Monthly Rent ({currencySign}) *</Form.Label>
                    <InputGroup>
                      <InputGroup.Text>{currencySign}</InputGroup.Text>
                      <Form.Control
                        type="number"
                        value={priceMin}
                        onChange={(e) => setPriceMin(e.target.value)}
                        placeholder="25000"
                      />
                      <InputGroup.Text>/mo</InputGroup.Text>
                    </InputGroup>
                  </Col>
                  <Col md={4}>
                    <Form.Label className="fw-semibold">Security Deposit / Advance ({currencySign})</Form.Label>
                    <Form.Control
                      type="number"
                      value={securityDeposit}
                      onChange={(e) => setSecurityDeposit(e.target.value)}
                      placeholder="50000"
                    />
                  </Col>
                  <Col md={4}>
                    <Form.Label className="fw-semibold">Monthly Service Charge ({currencySign})</Form.Label>
                    <Form.Control
                      type="number"
                      value={serviceCharge}
                      onChange={(e) => setServiceCharge(e.target.value)}
                      placeholder="3500"
                    />
                  </Col>
                  <Col md={4}>
                    <Form.Label>Minimum Lease (Months)</Form.Label>
                    <Form.Control type="number" value={minLeaseMonths} onChange={(e) => setMinLeaseMonths(e.target.value)} />
                  </Col>
                  <Col md={4}>
                    <Form.Label>Monthly Billing Day (1–28)</Form.Label>
                    <Form.Control type="number" min={1} max={28} value={billingDay} onChange={(e) => setBillingDay(e.target.value)} />
                  </Col>
                </>
              ) : commerceMode === 'INSTALLMENT' ? (
                <>
                  <Col md={4}>
                    <Form.Label className="fw-semibold">Total Package Price ({currencySign}) *</Form.Label>
                    <Form.Control type="number" value={priceMin} onChange={(e) => setPriceMin(e.target.value)} />
                  </Col>
                  <Col md={4}>
                    <Form.Label className="fw-semibold">Booking Money ({currencySign})</Form.Label>
                    <Form.Control type="number" value={bookingMoney} onChange={(e) => setBookingMoney(e.target.value)} />
                  </Col>
                  <Col md={4}>
                    <Form.Label className="fw-semibold">Down Payment ({currencySign})</Form.Label>
                    <Form.Control type="number" value={downPayment} onChange={(e) => setDownPayment(e.target.value)} />
                  </Col>
                  <Col md={4}>
                    <Form.Label>Number of Monthly Installments</Form.Label>
                    <Form.Control type="number" value={installmentCount} onChange={(e) => setInstallmentCount(e.target.value)} />
                  </Col>
                </>
              ) : (
                <>
                  <Col md={4}>
                    <Form.Label className="fw-semibold">Price Display Mode</Form.Label>
                    <Form.Select
                      value={priceType}
                      onChange={(e) => setPriceType(e.target.value as 'fixed' | 'starting_from' | 'contact_for_price')}
                    >
                      <option value="fixed">Fixed / Range Price</option>
                      <option value="starting_from">Starting From</option>
                      <option value="contact_for_price">Contact for Price</option>
                    </Form.Select>
                  </Col>
                  <Col md={4}>
                    <Form.Label className="fw-semibold">
                      {commerceMode === 'SALE' ? 'Asking / Starting Price' : 'Selling Price'} ({currencySign}) *
                    </Form.Label>
                    <InputGroup>
                      <InputGroup.Text>{currencySign}</InputGroup.Text>
                      <Form.Control
                        type="number"
                        disabled={priceType === 'contact_for_price'}
                        value={priceType === 'contact_for_price' ? '0' : priceMin}
                        onChange={(e) => setPriceMin(e.target.value)}
                        placeholder="8500000"
                      />
                    </InputGroup>
                  </Col>
                  <Col md={4}>
                    <Form.Label className="fw-semibold">Max / Compare Price ({currencySign})</Form.Label>
                    <Form.Control
                      type="number"
                      disabled={priceType === 'contact_for_price'}
                      value={priceType === 'contact_for_price' ? '' : priceMax}
                      onChange={(e) => setPriceMax(e.target.value)}
                      placeholder="Optional"
                    />
                  </Col>
                </>
              )}

              <Col md={4}>
                <Form.Label className="fw-semibold">Assigned Agent</Form.Label>
                <Form.Select value={agentId} onChange={(e) => setAgentId(e.target.value)}>
                  <option value="">Unassigned</option>
                  {agents.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.designation})
                    </option>
                  ))}
                </Form.Select>
              </Col>
            </Row>
          )}

          {/* STEP 4: MEDIA, GALLERY & VIDEO */}
          {step === 4 && (
            <Row className="g-4">
              <Col md={7}>
                <Form.Label className="fw-semibold">Cover &amp; Gallery Images</Form.Label>
                <div className="d-flex flex-wrap gap-2 mb-3">
                  <Button
                    type="button"
                    variant="primary"
                    onClick={() => {
                      setPickerForEditor(false)
                      setShowPicker(true)
                    }}
                  >
                    <IconifyIcon icon="ri:folder-image-line" className="me-1" />
                    Choose from File Manager
                  </Button>
                </div>

                <InputGroup className="mb-3">
                  <Form.Control
                    value={externalImageUrl}
                    onChange={(e) => setExternalImageUrl(e.target.value)}
                    placeholder="Or paste Image URL (https://... or /uploads/...)"
                  />
                  <Button type="button" variant="outline-primary" onClick={handleAddExternalPhoto}>
                    Load URL
                  </Button>
                </InputGroup>

                {photos.length === 0 ? (
                  <div className="border rounded p-4 text-center text-muted bg-light-subtle">
                    No images selected yet. First image will be the Cover Photo.
                  </div>
                ) : (
                  <Row className="g-2">
                    {photos.map((p, idx) => (
                      <Col xs={6} sm={4} key={`${p.url}-${idx}`}>
                        <div className="border rounded p-1 bg-white position-relative">
                          <img
                            src={p.url}
                            alt={`Photo ${idx + 1}`}
                            style={{ width: '100%', height: 110, objectFit: 'cover', borderRadius: 6 }}
                          />
                          {idx === 0 && (
                            <Badge bg="primary" className="position-absolute top-0 start-0 m-2">
                              Cover
                            </Badge>
                          )}
                          <div className="d-flex justify-content-between mt-1">
                            <Button
                              size="sm"
                              variant="light"
                              className="py-0 px-2"
                              onClick={() => setCropTarget(p)}
                              title="Crop & Resize"
                            >
                              <IconifyIcon icon="ri:crop-line" width={13} />
                            </Button>
                            <Button
                              size="sm"
                              variant="soft-danger"
                              className="py-0 px-2"
                              onClick={() => setPhotos((prev) => prev.filter((_, i) => i !== idx))}
                            >
                              <IconifyIcon icon="ri:delete-bin-line" width={13} />
                            </Button>
                          </div>
                        </div>
                      </Col>
                    ))}
                  </Row>
                )}
              </Col>

              <Col md={5}>
                <Form.Label className="fw-semibold">Gallery Video URL (YouTube / Vimeo / MP4)</Form.Label>
                <Form.Control
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="mb-3"
                />
                {videoUrl && (
                  <div className="border rounded p-2 bg-light-subtle fs-12 text-muted">
                    Video attached: <span className="text-dark fw-medium">{videoUrl}</span>
                  </div>
                )}
              </Col>
            </Row>
          )}

          {/* STEP 5: TAGS, SEO META & LIVE PREVIEW */}
          {step === 5 && (
            <Row className="g-4">
              <Col md={7}>
                <Form.Group className="mb-3">
                  <Form.Label className="fw-semibold">Product / Property Tags</Form.Label>
                  <InputGroup className="mb-2">
                    <Form.Control
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          handleAddTag()
                        }
                      }}
                      placeholder="Add tag (e.g. Ready Flat, Corner Plot) & press Enter"
                    />
                    <Button type="button" variant="outline-primary" onClick={handleAddTag}>
                      Add
                    </Button>
                  </InputGroup>
                  <div className="d-flex flex-wrap gap-1">
                    {tags.map((t) => (
                      <Badge key={t} bg="primary-subtle" text="primary" className="d-inline-flex align-items-center gap-1 px-2 py-1">
                        <span>{t}</span>
                        <button
                          type="button"
                          className="btn-close"
                          style={{ fontSize: 8 }}
                          onClick={() => setTags((prev) => prev.filter((x) => x !== t))}
                        />
                      </Badge>
                    ))}
                  </div>
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label className="fw-semibold">SEO Meta Title</Form.Label>
                  <Form.Control
                    value={seoTitle}
                    onChange={(e) => setSeoTitle(e.target.value)}
                    placeholder={title || 'SEO Title (recommended 50–60 chars)'}
                  />
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label className="fw-semibold">SEO Meta Description</Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={2}
                    value={seoDescription}
                    onChange={(e) => setSeoDescription(e.target.value)}
                    placeholder={summary || 'SEO Description (recommended 140–160 chars)'}
                  />
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label className="fw-semibold">Focus Keywords</Form.Label>
                  <Form.Control
                    value={seoKeywords}
                    onChange={(e) => setSeoKeywords(e.target.value)}
                    placeholder="dhaka flat, bashundhara plot, real estate"
                  />
                </Form.Group>

                <Form.Check
                  type="switch"
                  id="sb-featured"
                  label="Feature this listing on Homepage"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                />
              </Col>

              <Col md={5}>
                <div className="border rounded p-3 bg-light-subtle mb-3">
                  <div className="fs-11 text-muted text-uppercase fw-bold mb-2">Google Search Preview</div>
                  <div className="text-primary fw-semibold fs-15">{seoTitle || title || 'Your Listing Title'}</div>
                  <div className="text-success fs-12">shopnolandhousing.com/properties/...</div>
                  <div className="text-muted fs-12 mt-1">
                    {seoDescription || summary || 'Your short description and SEO snippet will appear here.'}
                  </div>
                </div>

                <div className="border rounded p-3 bg-white shadow-sm">
                  <div className="fs-11 text-muted text-uppercase fw-bold mb-2">Live Card Preview</div>
                  {photos[0]?.url && (
                    <img
                      src={photos[0].url}
                      alt="Cover"
                      style={{ width: '100%', height: 140, objectFit: 'cover', borderRadius: 10 }}
                      className="mb-2"
                    />
                  )}
                  <div className="fw-bold">{title || 'Untitled Listing'}</div>
                  <div className="text-muted fs-12 mb-2">
                    {address || 'Address'}, {city}
                  </div>
                  <div className="d-flex justify-content-between align-items-center">
                    <span className="fw-bold text-primary fs-16">
                      {currencySign}
                      {Number(priceMin || 0).toLocaleString('en-US')}
                      {commerceMode === 'RENT' ? '/mo' : ''}
                    </span>
                    <Badge bg="dark">{commerceMode}</Badge>
                  </div>
                </div>
              </Col>
            </Row>
          )}
        </CardBody>

        <CardFooter className="bg-white border-top py-3 px-4 d-flex justify-content-between align-items-center flex-wrap gap-2">
          <Button
            type="button"
            variant="light"
            className="border"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
          >
            <IconifyIcon icon="ri:arrow-left-line" className="me-1" />
            Previous
          </Button>

          <div className="d-flex gap-2">
            <Button
              type="button"
              variant="outline-secondary"
              disabled={saving}
              onClick={() => handleSaveListing(false)}
            >
              Save Draft
            </Button>

            {step < 5 ? (
              <Button type="button" variant="primary" onClick={() => setStep((s) => Math.min(5, s + 1))}>
                Next Step
                <IconifyIcon icon="ri:arrow-right-line" className="ms-1" />
              </Button>
            ) : (
              <Button type="button" variant="success" disabled={saving} onClick={() => handleSaveListing(true)}>
                {saving ? <Spinner size="sm" animation="border" className="me-1" /> : <IconifyIcon icon="ri:check-double-line" className="me-1" />}
                Publish Listing
              </Button>
            )}
          </div>
        </CardFooter>
      </Card>

      {/* File Manager Picker */}
      <MediaPickerModal
        show={showPicker}
        onHide={() => setShowPicker(false)}
        multiple={!pickerForEditor}
        onSelect={(items: MediaItem[]) => {
          if (pickerForEditor) {
            if (items[0]) insertImageIntoEditor(items[0].url)
            return
          }
          setPhotos((prev) => {
            const existing = new Set(prev.map((x) => x.url))
            const next = items.filter((i) => !existing.has(i.url)).map((i) => ({ id: i.id, url: i.url }))
            return [...prev, ...next]
          })
        }}
      />

      {/* Photo Studio Crop/Resize */}
      <PhotoEditorModal
        show={!!cropTarget}
        imageUrl={cropTarget?.url || ''}
        initialTitle={title || 'property-photo'}
        folder="properties"
        onHide={() => setCropTarget(null)}
        onSaved={(saved) => {
          if (!cropTarget) return
          setPhotos((prev) => prev.map((p) => (p.url === cropTarget.url ? { id: saved.id, url: saved.url } : p)))
        }}
      />

      {/* Inline Add Category / Sub-Category Modal */}
      <Modal show={showCatModal} onHide={() => setShowCatModal(false)} centered>
        <Form onSubmit={handleCreateCategory}>
          <Modal.Header closeButton>
            <Modal.Title className="fs-16">
              {newCatParentId ? 'Add Sub-Category' : 'Add Category'}
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <Form.Group className="mb-3">
              <Form.Label>Name *</Form.Label>
              <Form.Control required value={newCatName} onChange={(e) => setNewCatName(e.target.value)} />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Parent Category (Optional)</Form.Label>
              <Form.Select value={newCatParentId} onChange={(e) => setNewCatParentId(e.target.value)}>
                <option value="">None (Top-Level Category)</option>
                {parentCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Form.Select>
            </Form.Group>
            <Form.Group>
              <Form.Label>Description</Form.Label>
              <Form.Control as="textarea" rows={2} value={newCatDesc} onChange={(e) => setNewCatDesc(e.target.value)} />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="light" onClick={() => setShowCatModal(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={savingCat}>
              {savingCat ? 'Saving...' : 'Create'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      {/* Inline Add Custom Type Modal */}
      <Modal show={showTypeModal} onHide={() => setShowTypeModal(false)} centered>
        <Form onSubmit={handleCreateType}>
          <Modal.Header closeButton>
            <Modal.Title className="fs-16">Add Custom Property / Item Type</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <Form.Group>
              <Form.Label>Type Name *</Form.Label>
              <Form.Control
                required
                value={newTypeName}
                onChange={(e) => setNewTypeName(e.target.value)}
                placeholder="e.g. Resort Plot / Penthouse / Smart Lock"
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="light" onClick={() => setShowTypeModal(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={savingType}>
              {savingType ? 'Saving...' : 'Create'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </>
  )
}
