import { formatProductPrice } from '@/lib/product-display'
import { getRenderSiteSettings } from '@/lib/site-settings'
import DashboardHeaderTabs from '@admin/components/DashboardHeaderTabs'
import { getOperationsAccess } from '@/lib/operations/access'
import { prisma } from '@/lib/prisma'
import type { Metadata } from 'next'
import Link from 'next/link'
import { Badge, Card, CardBody, CardHeader, Col, Row } from 'react-bootstrap'
import BalanceCard from './components/BalanceCard'
import SalesChart, { type CashFlowMonth } from './components/SalesChart'
import Statistics from './components/Statistics'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Analytics' }

async function loadCashFlow(): Promise<CashFlowMonth[]> {
  const rows = await prisma.$queryRaw<{ month: string; received: bigint; spent: bigint }[]>`
    WITH months AS (
      SELECT generate_series(
        date_trunc('month', now() AT TIME ZONE 'UTC') - interval '11 months',
        date_trunc('month', now() AT TIME ZONE 'UTC'), interval '1 month'
      ) AS month
    ), activity AS (
      SELECT date_trunc('month', "paidAt") AS month,
        CASE WHEN "isRefund" THEN 0 ELSE "amount" END AS received,
        CASE WHEN "isRefund" THEN abs("amount"::bigint) ELSE 0 END AS spent
      FROM "FinancePayment" WHERE "paidAt" >= (SELECT min(month) FROM months)
      UNION ALL
      SELECT date_trunc('month', "incurredAt"), 0, "amount"
      FROM "Expense" WHERE "incurredAt" >= (SELECT min(month) FROM months)
    )
    SELECT to_char(months.month, 'Mon YYYY') AS month,
      coalesce(sum(activity.received), 0)::bigint AS received,
      coalesce(sum(activity.spent), 0)::bigint AS spent
    FROM months LEFT JOIN activity ON activity.month = months.month
    GROUP BY months.month ORDER BY months.month
  `
  return rows.map(row => ({ month: row.month, received: Number(row.received), spent: Number(row.spent) }))
}

export default async function AnalyticsPage() {
  const access = await getOperationsAccess()
  const canViewFinance = access.user?.role === 'ADMIN' || access.allowed.includes('finance')
  const canViewSales = access.user?.role === 'ADMIN' || access.allowed.includes('sales')
  const [
    site,
    totalProperties,
    agentUsersCount,
    customerUsersCount,
    buyerGroups,
    recentProperties,
    recentInquiries,
    cashFlow,
    settings,
  ] = await Promise.all([
    getRenderSiteSettings(),
    prisma.property.count(),
    prisma.user.count({ where: { role: 'AGENT', isActive: true } }),
    prisma.user.count({ where: { role: 'CUSTOMER', isActive: true } }),
    canViewSales
      ? prisma.deal.groupBy({
          by: ['buyerUserId'],
          where: { status: { in: ['CONFIRMED', 'CLOSED'] }, buyerUserId: { not: null } },
        })
      : null,
    prisma.property.findMany({
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: { id: true, title: true, city: true, status: true, priceMin: true, priceMax: true, dynamicSpecs: true },
    }),
    prisma.inquiry.findMany({
      orderBy: { createdAt: 'desc' },
      take: 5,
      include: { property: { select: { title: true } } },
    }),
    canViewFinance ? loadCashFlow() : [],
    canViewFinance ? prisma.operationsSettings.findUnique({ where: { id: 'default' }, select: { currency: true } }) : null,
  ])


  return (
    <DashboardHeaderTabs title="Analytics" subName="Dashboards">
      <Statistics
        propertiesCount={totalProperties}
        agentsCount={agentUsersCount}
        customersCount={customerUsersCount}
        buyersCount={buyerGroups ? buyerGroups.length : null}
      />

      {canViewFinance && (
        <Row>
          <SalesChart months={cashFlow} currency={settings?.currency ?? 'BDT'} />
          <BalanceCard
            received={cashFlow.reduce((sum, month) => sum + month.received, 0)}
            spent={cashFlow.reduce((sum, month) => sum + month.spent, 0)}
            currency={settings?.currency ?? 'BDT'}
          />
        </Row>
      )}

      <Row className="g-3 mt-1">
        <Col lg={6}>
          <Card className="h-100 mb-0">
            <CardHeader className="d-flex justify-content-between align-items-center">
              <h5 className="card-title mb-0">Recent Properties</h5>
              <Link href="/admin/property/list" className="fs-12">
                View All
              </Link>
            </CardHeader>
            <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Status</th>
                    <th>Price</th>
                  </tr>
                </thead>
                <tbody>
                  {recentProperties.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="text-center text-muted py-4">
                        No properties yet.
                      </td>
                    </tr>
                  ) : (
                    recentProperties.map((p) => (
                      <tr key={p.id}>
                        <td>
                          <Link href={'/admin/property/details?id=' + p.id} className="fw-medium">{p.title}</Link>
                          <div className="fs-11 text-muted">{p.city}</div>
                        </td>
                        <td>
                          <Badge bg={p.status === 'RENT' ? 'info' : 'success'}>{p.status}</Badge>
                        </td>
                        <td>{formatProductPrice({ ...p, dynamicSpecs: p.dynamicSpecs as Record<string, unknown> | null }, site.currencySign)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </Col>

        <Col lg={6}>
          <Card className="h-100 mb-0">
            <CardHeader className="d-flex justify-content-between align-items-center">
              <h5 className="card-title mb-0">Recent Inquiries</h5>
              <Link href="/admin/messages" className="fs-12">
                View All
              </Link>
            </CardHeader>
            <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead>
                  <tr>
                    <th>Client</th>
                    <th>Topic</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentInquiries.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="text-center text-muted py-4">
                        No inquiries yet.
                      </td>
                    </tr>
                  ) : (
                    recentInquiries.map((inq) => (
                      <tr key={inq.id}>
                        <td>{inq.name}</td>
                        <td>{inq.property?.title || inq.subject || 'General Inquiry'}</td>
                        <td>
                          <Badge bg="secondary">{inq.status}</Badge>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </Col>
      </Row>
    </DashboardHeaderTabs>
  )
}
