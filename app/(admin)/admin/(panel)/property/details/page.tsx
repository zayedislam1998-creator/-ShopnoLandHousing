import { formatProductPrice } from '@/lib/product-display'
import PageTitle from '@admin/components/PageTitle'
import { prisma } from '@/lib/prisma'
import { propertyInclude, serializeProperty } from '@/lib/properties'
import { getRenderSiteSettings } from '@/lib/site-settings'
import type { Metadata } from 'next'
import Link from 'next/link'
import { Badge, Card, CardBody, CardHeader, Col, Row } from 'react-bootstrap'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Property Details' }

export default async function AdminPropertyDetailsPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>
}) {
  const [{ id }, settings] = await Promise.all([searchParams, getRenderSiteSettings()])
  const currency = settings.currencySign || '৳'

  const row = id
    ? await prisma.property.findUnique({ where: { id }, include: propertyInclude })
    : null

  if (!id) {
    const recent = await prisma.property.findMany({
      orderBy: { createdAt: 'desc' },
      take: 8,
      select: { id: true, title: true, city: true, status: true },
    })
    return (
      <>
        <PageTitle subName="Properties" title="Property Inspector" />
        <Card>
          <CardBody className="py-4">
            <h5 className="mb-2">Select a property to inspect</h5>
            <p className="text-muted mb-3">
              Open any listing from All Properties or choose one of the recent listings below.
            </p>
            <Link href="/admin/property/list" className="btn btn-primary btn-sm mb-3">
              Browse All Properties
            </Link>
            {recent.length > 0 && (
              <div className="list-group">
                {recent.map((item) => (
                  <Link
                    key={item.id}
                    href={`/admin/property/details?id=${encodeURIComponent(item.id)}`}
                    className="list-group-item list-group-item-action d-flex justify-content-between align-items-center"
                  >
                    <span>
                      <strong>{item.title}</strong>
                      <span className="text-muted small ms-2">{item.city}</span>
                    </span>
                    <Badge bg={item.status === 'RENT' ? 'info' : 'success'}>{item.status}</Badge>
                  </Link>
                ))}
              </div>
            )}
          </CardBody>
        </Card>
      </>
    )
  }

  if (!row) {
    return (
      <>
        <PageTitle subName="Properties" title="Property Details" />
        <Card>
          <CardBody className="text-center py-5">
            <p className="text-muted mb-3">No property found for ID &ldquo;{id}&rdquo;.</p>
            <Link href="/admin/property/list" className="btn btn-primary btn-sm">
              Back to Property List
            </Link>
          </CardBody>
        </Card>
      </>
    )
  }

  const property = serializeProperty(row)
  const inquiryCount = await prisma.inquiry.count({ where: { propertyId: property.id } })

  return (
    <>
      <PageTitle subName="Properties" title={property.title} />
      <Row className="g-3">
        <Col lg={8}>
          <Card className="mb-3">
            <CardBody>
              <img
                src={property.coverImage}
                alt={property.title}
                className="w-100 rounded mb-3"
                style={{ maxHeight: 380, objectFit: 'cover' }}
              />
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <div className="d-flex gap-2">
                  <Badge bg="success">{property.statusLabel}</Badge>
                  <Badge bg="dark">{property.typeLabel}</Badge>
                  <Badge bg={property.isPublished ? 'primary' : 'warning'}>
                    {property.isPublished ? 'Published' : 'Unpublished'}
                  </Badge>
                </div>
                <h3 className="mb-0 text-primary">
                  {formatProductPrice(property, currency)}
                </h3>
              </div>
              <p className="text-muted mb-2">{property.address}, {property.city}</p>
              <div className="d-flex flex-wrap gap-3 small mb-3">
                <span><strong>{property.bedrooms}</strong> Beds</span>
                <span><strong>{property.bathrooms}</strong> Baths</span>
                <span><strong>{property.minSize}</strong> {property.sizeUnit}</span>
                <span><strong>{inquiryCount}</strong> Inquiries</span>
              </div>
              <p className="mb-0">{property.description || property.summary || 'No description provided.'}</p>
            </CardBody>
          </Card>
        </Col>
        <Col lg={4}>
          <Card>
            <CardHeader><h5 className="mb-0">Assignment &amp; Actions</h5></CardHeader>
            <CardBody className="d-flex flex-column gap-2">
              <div className="small text-muted"><strong>Property ID:</strong> <code>{property.id}</code></div>
              {property.sku ? <div className="small text-muted"><strong>SKU:</strong> {property.sku}</div> : null}
              <div><strong>Assigned Agent:</strong> {property.agent?.name || 'Unassigned'}</div>
              {property.submittedBy ? (
                <div><strong>Submitted By:</strong> {property.submittedBy.name} ({property.submittedBy.role})</div>
              ) : null}
              <Link href={`/admin/property/add?edit=${property.id}`} className="btn btn-primary btn-sm mt-2">
                Edit Property
              </Link>
              <Link href={`/properties/${property.slug}`} target="_blank" className="btn btn-outline-secondary btn-sm">
                View on Public Website
              </Link>
            </CardBody>
          </Card>
        </Col>
      </Row>
    </>
  )
}
