'use client'

import InlinePropertyEditor from '../../components/InlinePropertyEditor'
import { formatProductPrice } from '@/lib/product-display'
import { useRouter } from 'next/navigation'
import { Fragment, useState } from 'react'
import { Badge, Button, Card, CardBody, Col, Row } from 'react-bootstrap'
import { toast } from 'react-toastify'
import AdminPagination from '@admin/components/AdminPagination'
import { useAdminSettings } from '@admin/context/useAdminSettings'
import IconifyIcon from '@admin/components/wrappers/IconifyIcon'
import type { PropertyDTO } from '@/lib/properties'

const PAGE_SIZE = 10

export default function PropertyGridClient({
  items,
  total,
  page,
}: {
  items: PropertyDTO[]
  total: number
  page: number
}) {
  const router = useRouter()
  const { currencySign } = useAdminSettings()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [overrides, setOverrides] = useState<Record<string, PropertyDTO>>({})
  const displayItems = items.map((item) => overrides[item.id] ?? item)
  const navigate = (nextPage: number) => {
    router.push(nextPage > 1 ? `/admin/property/grid?page=${nextPage}` : '/admin/property/grid')
  }

  return (
    <>
      <Row className="g-3">
        {displayItems.length === 0 ? (
          <Col xs={12}>
            <Card className="text-center text-muted py-5">No properties found.</Card>
          </Col>
        ) : displayItems.map((item) => (
          <Fragment key={item.id}>
          <Col sm={6} lg={4} xl={3}>
            <Card className="h-100 mb-0">
              <div className="position-relative">
                <img
                  src={item.coverImage}
                  alt={item.title}
                  className="card-img-top"
                  style={{ height: 170, objectFit: 'cover' }}
                />
                <Badge
                  bg={item.status === 'RENT' ? 'info' : 'success'}
                  className="position-absolute top-0 start-0 m-2"
                >
                  {item.statusLabel}
                </Badge>
                <Badge
                  bg="dark"
                  className="position-absolute top-0 end-0 m-2 bg-opacity-75 fw-normal"
                >
                  {item.typeLabel}
                </Badge>
              </div>
              <CardBody className="d-flex flex-column justify-content-between">
                <div>
                  <h5 className="fs-15 mb-1 text-truncate">{item.title}</h5>
                  <p className="text-muted fs-12 mb-2 text-truncate">
                    {item.address}, {item.city}
                  </p>
                  <div className="fw-bold text-primary mb-2">
                    {formatProductPrice(item, currencySign)}
                  </div>
                </div>
                <div className="d-flex justify-content-between align-items-center pt-2 border-top">
                  <span className="fs-12 text-muted">
                    {item.bedrooms} Bed • {item.bathrooms} Bath
                  </span>
                  <div className="d-flex gap-1">
                    <Button
                      size="sm"
                      variant={editingId === item.id ? 'primary' : 'soft-primary'}
                      onClick={() => setEditingId((prev) => (prev === item.id ? null : item.id))}
                    >
                      <IconifyIcon icon="ri:edit-line" />
                    </Button>
                    <Button
                      size="sm"
                      variant="soft-danger"
                      onClick={async () => {
                        if (!confirm(`Delete "${item.title}"?`)) return
                        try {
                          const res = await fetch(`/api/admin/properties/${item.id}`, { method: 'DELETE' })
                          if (!res.ok) throw new Error('Delete failed')
                          toast.success('Deleted')
                          if (items.length === 1 && page > 1) navigate(page - 1)
                          else router.refresh()
                        } catch {
                          toast.error('Could not delete property')
                        }
                      }}
                    >
                      <IconifyIcon icon="ri:delete-bin-line" />
                    </Button>
                  </div>
                </div>
              </CardBody>
            </Card>
          </Col>
          {editingId === item.id && (
            <Col xs={12}>
              <InlinePropertyEditor
                item={item}
                onSaved={(updated) => setOverrides((prev) => ({ ...prev, [item.id]: updated }))}
                onClose={() => setEditingId(null)}
              />
            </Col>
          )}
          </Fragment>
        ))}
      </Row>
      <AdminPagination page={page} totalItems={total} pageSize={PAGE_SIZE} onPageChange={navigate} />
    </>
  )
}
