import Link from 'next/link'
import DashboardHeaderTabs from '@admin/components/DashboardHeaderTabs'
import { requirePanelUser } from '@/lib/panel-user'
import { prisma } from '@/lib/prisma'

export default async function PeopleDashboard({ view }: { view: 'agent' | 'customer' }) {
  const staff = await requirePanelUser()
  const agents = view === 'agent'
  const title = agents ? 'Agent' : 'Customer'
  const directory = agents ? '/admin/agents/list-view' : '/admin/customers/list-view'
  const role = agents ? 'AGENT' : 'CUSTOMER'
  const [accounts, people, profiles, sales, buyers, recent] = await Promise.all([
    prisma.user.count({ where: { role, isActive: true } }),
    agents ? prisma.teamMember.findMany({
      where: { isActive: true }, orderBy: { createdAt: 'desc' }, take: 8,
      select: { id: true, name: true, designation: true },
    }).then(rows => rows.map(row => ({ id: row.id, name: row.name, detail: row.designation })))
    : prisma.user.findMany({
      where: { role: 'CUSTOMER', isActive: true }, orderBy: { createdAt: 'desc' }, take: 8,
      select: { id: true, firstName: true, lastName: true, _count: { select: { inquiries: true } } },
    }).then(rows => rows.map(row => ({ id: row.id, name: row.firstName + ' ' + row.lastName, detail: row._count.inquiries + ' inquiries' }))),
    agents ? prisma.teamMember.count({ where: { isActive: true } }) : null,
    staff.role === 'ADMIN' ? prisma.deal.count({
      where: { status: { in: ['CONFIRMED', 'CLOSED'] }, ...(agents ? { closingAgentId: { not: null } } : {}) },
    }) : null,
    !agents && staff.role === 'ADMIN' ? prisma.deal.groupBy({
      by: ['buyerUserId'], where: { status: { in: ['CONFIRMED', 'CLOSED'] }, buyerUserId: { not: null } },
    }) : null,
    staff.role === 'ADMIN' ? prisma.deal.findMany({
      where: { status: { in: ['CONFIRMED', 'CLOSED'] }, ...(agents ? { closingAgentId: { not: null } } : {}) },
      orderBy: { updatedAt: 'desc' }, take: 8,
      select: { id: true, dealNumber: true, status: true, property: { select: { title: true } } },
    }) : null,
  ])
  const cards = [
    { label: agents ? 'Active agent accounts' : 'Registered members', value: accounts },
    { label: agents ? 'Active team profiles' : 'Buyers', value: agents ? profiles : buyers?.length },
    { label: agents ? 'Agent sales' : 'Confirmed and closed sales', value: sales },
  ].filter(card => card.value != null)
  return (
    <DashboardHeaderTabs title={title} subName="Dashboards">
      <div className="row g-3 mb-3">
        {cards.map(card => <div className="col-md" key={card.label}>
          <div className="card h-100 mb-0"><div className="card-body">
            <p className="text-muted mb-2">{card.label}</p><strong className="fs-4">{card.value}</strong>
          </div></div>
        </div>)}
      </div>
      <div className="row g-3">
        <div className="col-lg"><section className="card">
          <div className="card-header d-flex justify-content-between">
            <h2 className="h5 mb-0">{agents ? 'Recent team profiles' : 'Recent registrations'}</h2>
            <Link href={directory}>View all</Link>
          </div>
          {!people.length && <p className="card-body text-muted">No {agents ? 'team profiles' : 'registrations'} yet.</p>}
          {people.map(person => <Link className="d-flex justify-content-between gap-2 p-3 border-bottom" key={person.id}
            href={'/admin/' + view + 's/details?id=' + encodeURIComponent(person.id)}>
            {person.name}<span className="text-muted">{person.detail}</span>
          </Link>)}
        </section></div>
        {recent && <div className="col-lg"><section className="card">
          <div className="card-header d-flex justify-content-between">
            <h2 className="h5 mb-0">Recent sales</h2><Link href="/admin/sales/deals">View deals</Link>
          </div>
          {!recent.length && <p className="card-body text-muted">No sales yet.</p>}
          {recent.map(deal => <div className="d-flex justify-content-between gap-2 p-3 border-bottom" key={deal.id}>
            {deal.property?.title || deal.dealNumber}<span className="badge bg-success">{deal.status}</span>
          </div>)}
        </section></div>}
      </div>
    </DashboardHeaderTabs>
  )
}
