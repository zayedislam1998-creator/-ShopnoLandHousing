'use client'

import styles from './PropertyList.module.css'
import InlinePropertyEditor from '../../components/InlinePropertyEditor'
import { formatProductPrice, getProductCardHighlights, productName } from '@/lib/product-display'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Fragment, useState, useTransition } from 'react'
import { Badge, Button, Card, CardBody, CardHeader, Col, Form, InputGroup, Row, Spinner } from 'react-bootstrap'
import { toast } from 'react-toastify'
import { useAdminSettings } from '@admin/context/useAdminSettings'
import IconifyIcon from '@admin/components/wrappers/IconifyIcon'
import type { PropertyDTO } from '@/lib/properties'

type PropertyStats = {
  total: number
  forSale: number
  forRent: number
  featured: number
  pendingReview?: number
}

export default function PropertyListClient({ items, stats, query, statusFilter, pendingOnly, page, hasNext }: {
  items:PropertyDTO[]; stats:PropertyStats; query:string;statusFilter:string;pendingOnly:boolean;page:number;hasNext:boolean
}) {
  const router=useRouter()
  const { currencySign } = useAdminSettings()
  const [q,setQ]=useState(query)
  const [pendingNavigation, startTransition] = useTransition()
  const [saving, setSaving] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [overrides, setOverrides] = useState<Record<string, PropertyDTO>>({})
  const displayItems = items.map((item) => overrides[item.id] ?? item)
  const navigate=(q:string,status:string,pending:boolean,page=1)=>{
    const params=new URLSearchParams()
    if(q.trim())params.set('q',q.trim())
    if(status!=='ALL')params.set('status',status)
    if(pending)params.set('pending','1')
    if(page>1)params.set('page',String(page))
    startTransition(() => router.push('/admin/property/list' + (params.size ? '?' + params : '')))
  }
  const handleToggle = async (item: PropertyDTO, field: 'isFeatured' | 'isPublished') => {
    if (saving || pendingNavigation) return
    setSaving(item.id)
    const nextVal = !item[field]
    try {
      const res = await fetch(`/api/admin/properties/${item.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [field]: nextVal }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok) throw new Error(data?.error || 'Update failed')
      setOverrides((prev) => ({
        ...prev,
        [item.id]: (data?.item as PropertyDTO) ?? { ...item, [field]: nextVal },
      }))
    } catch {
      toast.error('Failed to update property')
    } finally {
      setSaving(null)
    }
  }

  const handleDelete = async (item: PropertyDTO) => {
    if (!confirm(`Delete "${item.title}"?`)) return
    setSaving(item.id)
    try {
      const res = await fetch('/api/admin/properties/' + item.id, { method: 'DELETE' })
      if (!res.ok) throw new Error('Delete failed')
      toast.success('Property deleted')
      if (items.length === 1 && page > 1) navigate(query, statusFilter, pendingOnly, page - 1)
      else startTransition(() => router.refresh())
    } catch {
      toast.error('Could not delete this property. Check linked records and try again.')
    } finally {
      setSaving(null)
    }
  }

  return (
    <>
      <Row className="g-3 mb-3">
        {[
          { label: 'Total Properties', value: stats.total, color: 'primary', icon: 'ri:home-4-line' },
          { label: 'For Sale', value: stats.forSale, color: 'success', icon: 'ri:price-tag-3-line' },
          { label: 'For Rent', value: stats.forRent, color: 'info', icon: 'ri:key-2-line' },
          { label: 'Featured', value: stats.featured, color: 'warning', icon: 'ri:star-line' },
        ].map((stat) => (
          <Col key={stat.label} xs={6} xl={3}>
            <Card className="mb-0">
              <CardBody className="d-flex align-items-center justify-content-between py-3">
                <div>
                  <div className="text-muted fs-13">{stat.label}</div>
                  <h3 className="mb-0 mt-1">{stat.value}</h3>
                </div>
                <div className={`avatar-md d-none d-md-flex rounded bg-${stat.color}-subtle text-${stat.color} align-items-center justify-content-center`}>
                  <IconifyIcon icon={stat.icon} width={24} height={24} />
                </div>
              </CardBody>
            </Card>
          </Col>
        ))}
      </Row>

      <Card>
        <CardHeader className="d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div className="d-flex flex-wrap align-items-center gap-2 mw-100">
            <Form
              onSubmit={(e) => {
                e.preventDefault()
                navigate(q, statusFilter, pendingOnly)
              }}
            >
              <InputGroup size="sm">
                <Form.Control
                  aria-label="Search properties"
                  placeholder="Search title, SKU, city..."
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                />
                <Button type="submit" variant="primary" aria-label="Search">
                  <IconifyIcon icon="ri:search-line" />
                </Button>
              </InputGroup>
            </Form>

            <Form.Select
              size="sm"
              aria-label="Listing status"
              style={{ width: 140 }}
              value={statusFilter}
              onChange={(e) => {
                navigate(q, e.target.value, pendingOnly)
              }}
            >
              <option value="ALL">All Status</option>
              <option value="SALE">For Sale</option>
              <option value="RENT">For Rent</option>
              <option value="SOLD">Sold</option>
              <option value="RENTED">Rented</option>
            </Form.Select>

            <Button
              size="sm"
              variant={pendingOnly ? 'warning' : 'outline-warning'}
              onClick={() => {
                const next = !pendingOnly
                navigate(q, statusFilter, next)
              }}
            >
              Pending Member Review ({stats.pendingReview ?? 0})
            </Button>
          </div>

          {pendingNavigation && <Spinner size="sm" role="status" aria-label="Updating list" />}
          {(query || statusFilter !== 'ALL' || pendingOnly || page > 1) && (
            <Button size="sm" variant="outline-secondary" onClick={() => { setQ(''); navigate('', 'ALL', false) }}>Clear filters</Button>
          )}
          <Link href="/admin/property/add" className="btn btn-sm btn-primary">
            <IconifyIcon icon="ri:add-line" className="me-1" />
            Add Property
          </Link>
        </CardHeader>

        <div className={styles.inventory}>
          <table className="table align-middle table-hover mb-0">
            <thead className="bg-light-subtle">
              <tr>
                <th>Property</th>
                <th>Type</th>
                <th>Status</th>
                <th>Location</th>
                <th>Price</th>
                <th>Featured</th>
                <th>Published</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {displayItems.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center text-muted py-5">
                    No properties found.
                  </td>
                </tr>
              ) : (
                displayItems.map((item) => (
                  <Fragment key={item.id}>
                  <tr className={styles.entry}>
                    <td data-field="Property">
                      <div className="d-flex align-items-center gap-2">
                        <img
                          src={item.coverImage}
                          alt={item.title}
                          style={{ width: 50, height: 50, objectFit: 'contain', flexShrink: 0 }}
                          className="rounded border"
                        />
                        <div>
                          <div className="fw-semibold text-dark">
                            <Link href={'/admin/property/details?id=' + item.id} className="link-dark text-decoration-underline" title={item.title}>{productName(item.title)}</Link>
                            {item.submittedBy ? (
                              <Badge bg="warning" text="dark" className="ms-2 fs-11">
                                Submitted by {item.submittedBy.name}
                              </Badge>
                            ) : null}
                          </div>
                          <div className="text-muted fs-12">
                            {item.sku || getProductCardHighlights(item).join(' / ')}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td data-field="Type">
                      <span className="badge bg-primary-subtle text-primary fw-medium px-2 py-1">{item.dynamicSpecs?.productType === 'physical' ? 'Product' : item.dynamicSpecs?.productType === 'service' ? 'Service' : item.typeLabel}</span>
                    </td>
                    <td data-field="Status">
                      <Badge bg={item.status === 'RENT' ? 'info' : item.status === 'SALE' ? 'success' : 'secondary'}>
                        {item.statusLabel}
                      </Badge>
                    </td>
                    <td data-field="Location">
                      <div>{item.city}</div>
                      <div className="text-muted fs-11">
                        {item.address}
                      </div>
                    </td>
                    <td data-field="Price" className="fw-semibold">{formatProductPrice(item, currencySign)}</td>
                    <td data-field="Featured">
                      <Form.Check
                        type="switch"
                        disabled={!!saving || pendingNavigation}
                        aria-label={'Featured ' + item.title}
                        checked={item.isFeatured}
                        onChange={() => handleToggle(item, 'isFeatured')}
                      />
                    </td>
                    <td data-field="Published">
                      <Form.Check
                        type="switch"
                        disabled={!!saving || pendingNavigation}
                        aria-label={'Published ' + item.title}
                        checked={item.isPublished}
                        onChange={() => handleToggle(item, 'isPublished')}
                      />
                    </td>
                    <td data-field="Actions">
                      <div className="d-flex gap-1 flex-wrap">
                        <a
                          href={item.isPublished ? `/properties/${item.slug}` : `/admin/property/details?id=${item.id}`}
                          target="_blank"
                          rel="noreferrer"
                          className="btn btn-sm btn-light"
                          title={item.isPublished ? 'View on Site' : 'Inspect unpublished property'}
                        >
                          <IconifyIcon icon="ri:eye-line" />
                        </a>
                        <Button
                          size="sm"
                          variant={editingId === item.id ? 'primary' : 'soft-primary'}
                          onClick={() => setEditingId((prev) => (prev === item.id ? null : item.id))}
                          aria-label={'Edit ' + item.title} aria-expanded={editingId === item.id} title="Quick edit"
                        >
                          <IconifyIcon icon="ri:edit-line" />
                        </Button>
                        <Button
                          size="sm"
                          variant="soft-danger"
                          onClick={() => handleDelete(item)}
                          disabled={!!saving || pendingNavigation}
                          aria-label={'Delete ' + item.title} title="Delete"
                        >
                          <IconifyIcon icon="ri:delete-bin-line" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                  {editingId === item.id && (
                    <tr>
                      <td colSpan={8} className="p-2 bg-light">
                        <InlinePropertyEditor
                          item={item}
                          onSaved={(updated) => setOverrides((prev) => ({ ...prev, [item.id]: updated }))}
                          onClose={() => setEditingId(null)}
                        />
                      </td>
                    </tr>
                  )}
                  </Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>
        <nav className="d-flex flex-wrap align-items-center gap-2 p-3">
          <Button size="sm" variant="light" disabled={page<=1} onClick={()=>navigate(query,statusFilter,pendingOnly,page-1)}>Previous</Button>
          <span>Page {page}</span>
          <Button size="sm" variant="light" disabled={!hasNext} onClick={()=>navigate(query,statusFilter,pendingOnly,page+1)}>Next</Button>
        </nav>
      </Card>
    </>
  )
}
