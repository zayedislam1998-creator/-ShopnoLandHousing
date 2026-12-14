import PageTitle from '@admin/components/PageTitle'
import { getCurrentUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import type { Metadata } from 'next'
import Link from 'next/link'
import { Badge, Card, CardBody, CardHeader, Col, Row } from 'react-bootstrap'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Customer Details' }

export default async function CustomerDetailsPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>
}) {
  const [{ id }, staffUser] = await Promise.all([searchParams, getCurrentUser()])
  const isAdmin = staffUser?.role === 'ADMIN'

  const customer = id
    ? await prisma.user.findFirst({
        where: { id, role: { in: ['CUSTOMER', 'VENDOR'] } },
        include: {
          referredBy: { select: { id: true, firstName: true, lastName: true, referralCode: true } },
          referrals: { select: { id: true, firstName: true, lastName: true, email: true, referralCode: true } },
          inquiries: {
            orderBy: { createdAt: 'desc' },
            include: { property: { select: { title: true, slug: true } } },
          },
          dealsAsBuyer: {
            orderBy: { createdAt: 'desc' },
            include: { property: { select: { title: true } } },
          },
          favorites: { select: { id: true } },
        },
      })
    : await prisma.user.findFirst({
        where: { role: { in: ['CUSTOMER', 'VENDOR'] } },
        orderBy: { createdAt: 'desc' },
        include: {
          referredBy: { select: { id: true, firstName: true, lastName: true, referralCode: true } },
          referrals: { select: { id: true, firstName: true, lastName: true, email: true, referralCode: true } },
          inquiries: {
            orderBy: { createdAt: 'desc' },
            include: { property: { select: { title: true, slug: true } } },
          },
          dealsAsBuyer: {
            orderBy: { createdAt: 'desc' },
            include: { property: { select: { title: true } } },
          },
          favorites: { select: { id: true } },
        },
      })

  if (!customer) {
    return (
      <>
        <PageTitle subName="CRM & People" title="Customer Details" />
        <Card>
          <CardBody className="text-center py-5">
            <p className="text-muted mb-3">No customer selected or registered yet.</p>
            <Link href="/admin/customers/list-view" className="btn btn-primary btn-sm">
              Go to Customer Directory
            </Link>
          </CardBody>
        </Card>
      </>
    )
  }

  const totalSpent = customer.dealsAsBuyer
    .filter((d) => d.status !== 'CANCELLED')
    .reduce((sum, d) => sum + d.confirmedReceiptAmount, 0)

  return (
    <>
      <PageTitle subName="CRM & People" title={`${customer.firstName} ${customer.lastName}`} />
      <Row className="g-3">
        <Col lg={4}>
          <Card>
            <CardHeader className="d-flex justify-content-between align-items-center">
              <h5 className="mb-0">Account Profile</h5>
              <Badge bg={customer.role === 'VENDOR' ? 'warning' : 'info'}>{customer.role}</Badge>
            </CardHeader>
            <CardBody>
              <div className="mb-2"><strong>Email:</strong> {customer.email}</div>
              <div className="mb-2"><strong>Phone:</strong> {customer.phone || 'Not set'}</div>
              <div className="mb-2"><strong>Referral Code:</strong> <code>{customer.referralCode || 'None'}</code></div>
              <div className="mb-2">
                <strong>Referred By:</strong>{' '}
                {customer.referredBy ? `${customer.referredBy.firstName} ${customer.referredBy.lastName}` : 'Direct'}
              </div>
              <div className="mb-2"><strong>Saved Favorites:</strong> {customer.favorites.length}</div>
              {isAdmin && (
                <div className="mb-0"><strong>Total Paid / Spent:</strong> ৳{totalSpent.toLocaleString('en-US')}</div>
              )}
            </CardBody>
          </Card>
        </Col>
        <Col lg={8}>
          {isAdmin && (
            <Card className="mb-3">
              <CardHeader><h5 className="mb-0">Deals &amp; Purchases ({customer.dealsAsBuyer.length})</h5></CardHeader>
              <CardBody>
                {customer.dealsAsBuyer.length === 0 ? (
                  <p className="text-muted mb-0">0 completed deals recorded yet.</p>
                ) : (
                  <div className="table-responsive">
                    <table className="table table-sm mb-0">
                      <thead><tr><th>Deal #</th><th>Property</th><th>Amount</th><th>Status</th></tr></thead>
                      <tbody>
                        {customer.dealsAsBuyer.map((d) => (
                          <tr key={d.id}>
                            <td>{d.dealNumber}</td>
                            <td>{d.property?.title || '—'}</td>
                            <td>৳{d.dealAmount.toLocaleString('en-US')}</td>
                            <td><Badge bg="secondary">{d.status}</Badge></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardBody>
            </Card>
          )}
          <Card>
            <CardHeader><h5 className="mb-0">Submitted Inquiries ({customer.inquiries.length})</h5></CardHeader>
            <CardBody>
              {customer.inquiries.length === 0 ? (
                <p className="text-muted mb-0">No inquiries submitted by this account yet.</p>
              ) : (
                <ul className="list-unstyled mb-0 d-flex flex-column gap-2">
                  {customer.inquiries.map((inq) => (
                    <li key={inq.id} className="border-bottom pb-2">
                      <div className="d-flex justify-content-between">
                        <strong>{inq.subject || 'Property Inquiry'}</strong>
                        <Badge bg="light" text="dark">{inq.status}</Badge>
                      </div>
                      <div className="small text-muted">{inq.message}</div>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>
        </Col>
      </Row>
    </>
  )
}
