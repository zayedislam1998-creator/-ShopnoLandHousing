import PageTitle from '@admin/components/PageTitle'
import { prisma } from '@/lib/prisma'
import type { Metadata } from 'next'
import Link from 'next/link'
import { Badge, Card, CardBody, CardHeader, Col, Row } from 'react-bootstrap'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Agent Details' }

export default async function AgentDetailsPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>
}) {
  const { id } = await searchParams
  const agent = id
    ? await prisma.teamMember.findUnique({
        where: { id },
        include: {
          user: { select: { id: true, referralCode: true } },
          properties: { select: { id: true, title: true, slug: true, city: true, priceMin: true, status: true } },
          closedDeals: { select: { id: true, dealNumber: true, dealAmount: true, status: true } },
        },
      })
    : await prisma.teamMember.findFirst({
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
        include: {
          user: { select: { id: true, referralCode: true } },
          properties: { select: { id: true, title: true, slug: true, city: true, priceMin: true, status: true } },
          closedDeals: { select: { id: true, dealNumber: true, dealAmount: true, status: true } },
        },
      })

  if (!agent) {
    return (
      <>
        <PageTitle subName="CRM & People" title="Agent Details" />
        <Card>
          <CardBody className="text-center py-5">
            <p className="text-muted mb-3">No team member found.</p>
            <Link href="/admin/agents/list-view" className="btn btn-primary btn-sm">
              View All Agents
            </Link>
          </CardBody>
        </Card>
      </>
    )
  }

  return (
    <>
      <PageTitle subName="CRM & People" title={agent.name} />
      <Row className="g-3">
        <Col lg={4}>
          <Card>
            <CardBody className="text-center">
              <img
                src={agent.photoUrl || '/uploads/logo/a2ddcf21-4307-4793-bdc1-e96b995bb547-shopno-land-logo.jpg'}
                alt={agent.name}
                className="rounded-circle border mb-3"
                style={{ width: 96, height: 96, objectFit: 'cover' }}
              />
              <h4 className="mb-1">{agent.name}</h4>
              <p className="text-muted small mb-2">{agent.designation}</p>
              <Badge bg={agent.isActive ? 'success' : 'secondary'} className="mb-3">
                {agent.isActive ? 'Active' : 'Inactive'}
              </Badge>
              <div className="text-start small border-top pt-3">
                <div><strong>Phone:</strong> {agent.phone || '—'}</div>
                <div><strong>Email:</strong> {agent.email || '—'}</div>
                <div><strong>Experience:</strong> {agent.experience} year(s)</div>
                <div><strong>Deals Closed:</strong> {agent.closedDeals.length}</div>
                {agent.user?.referralCode ? (
                  <div><strong>Referral Code:</strong> <code>{agent.user.referralCode}</code></div>
                ) : null}
              </div>
              <Link href={`/admin/agents/add?edit=${agent.id}`} className="btn btn-sm btn-outline-primary w-100 mt-3">
                Edit Agent Profile
              </Link>
            </CardBody>
          </Card>
        </Col>
        <Col lg={8}>
          <Card>
            <CardHeader><h5 className="mb-0">Assigned Properties ({agent.properties.length})</h5></CardHeader>
            <CardBody>
              {agent.properties.length === 0 ? (
                <p className="text-muted mb-0">No properties currently assigned to this agent.</p>
              ) : (
                <div className="table-responsive">
                  <table className="table table-sm mb-0">
                    <thead><tr><th>Title</th><th>City</th><th>Status</th><th>Price</th></tr></thead>
                    <tbody>
                      {agent.properties.map((p) => (
                        <tr key={p.id}>
                          <td>
                            <Link href={`/admin/property/details?id=${p.id}`}>{p.title}</Link>
                          </td>
                          <td>{p.city}</td>
                          <td>{p.status}</td>
                          <td>৳{p.priceMin.toLocaleString('en-US')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardBody>
          </Card>
        </Col>
      </Row>
    </>
  )
}
