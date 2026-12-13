import PageTitle from '@admin/components/PageTitle'
import { prisma } from '@/lib/prisma'
import type { Metadata } from 'next'
import Link from 'next/link'
import { Badge, Card, CardBody, CardHeader, Col, Row } from 'react-bootstrap'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Team & Agents Grid' }

export default async function AgentGridViewPage() {
  const agents = await prisma.teamMember.findMany({
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    include: {
      user: { select: { referralCode: true } },
      _count: { select: { properties: true, closedDeals: true } },
    },
  })

  return (
    <>
      <PageTitle subName="CRM & People" title="Agents & Team Grid" />
      <Card className="mb-3">
        <CardHeader className="d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div className="text-muted">
            Showing <strong className="text-dark">{agents.length}</strong> real team member(s)
          </div>
          <div className="d-flex gap-2">
            <Link href="/admin/agents/list-view" className="btn btn-sm btn-outline-secondary">
              List View
            </Link>
            <Link href="/admin/agents/add" className="btn btn-sm btn-success">
              + Add Agent
            </Link>
          </div>
        </CardHeader>
      </Card>

      {agents.length === 0 ? (
        <Card>
          <CardBody className="text-center py-5 text-muted">
            No team members found. Click &ldquo;Add Agent&rdquo; to create your first advisor.
          </CardBody>
        </Card>
      ) : (
        <Row className="g-3">
          {agents.map((agent) => (
            <Col key={agent.id} md={6} xl={4}>
              <Card className="h-100 mb-0">
                <CardBody className="d-flex flex-column">
                  <div className="d-flex align-items-center gap-3 mb-3">
                    <img
                      src={agent.photoUrl || '/uploads/logo/a2ddcf21-4307-4793-bdc1-e96b995bb547-shopno-land-logo.jpg'}
                      alt={agent.name}
                      className="rounded-circle border"
                      style={{ width: 58, height: 58, objectFit: 'cover' }}
                    />
                    <div>
                      <h5 className="mb-0 fw-semibold">{agent.name}</h5>
                      <div className="text-muted small">{agent.designation}</div>
                      <Badge bg={agent.isActive ? 'success' : 'secondary'} className="mt-1">
                        {agent.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </div>
                  </div>
                  <div className="small text-muted mb-2">
                    <div>Phone: {agent.phone || '—'}</div>
                    <div>Email: {agent.email || '—'}</div>
                    <div>Referral Code: <code>{agent.user?.referralCode || 'Not linked'}</code></div>
                  </div>
                  <div className="d-flex gap-3 small mb-3">
                    <span>Assigned Properties: <strong>{agent._count.properties}</strong></span>
                    <span>Closed Deals: <strong>{agent._count.closedDeals}</strong></span>
                  </div>
                  <div className="mt-auto d-flex gap-2">
                    <Link href={`/admin/agents/details?id=${agent.id}`} className="btn btn-sm btn-primary flex-grow-1">
                      View Details
                    </Link>
                    <Link href={`/admin/agents/add?edit=${agent.id}`} className="btn btn-sm btn-outline-secondary">
                      Edit
                    </Link>
                  </div>
                </CardBody>
              </Card>
            </Col>
          ))}
        </Row>
      )}
    </>
  )
}
