import PageTitle from '@admin/components/PageTitle'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireOperationsAdmin } from '@/lib/auth'
import { KYC_STATUS_LABEL } from '@/lib/kyc-shared'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Identity Verification', robots: { index: false, follow: false } }

const filters = [
  { status: 'PENDING', label: 'Pending review' },
  { status: 'CHANGES_REQUESTED', label: 'Changes requested' },
  { status: 'APPROVED', label: 'Verified' },
] as const
const pageSize = 25

export default async function KycQueue({ searchParams }: PageProps<'/admin/kyc'>) {
  await requireOperationsAdmin().catch(() => notFound())
  const query = await searchParams
  const filter = filters.find((item) => item.status === query.status) ?? filters[0]
  const page = typeof query.page === 'string' && /^\d{1,5}$/.test(query.page) ? Math.max(1, Number(query.page)) : 1
  const records = await prisma.kycApplication.findMany({
    where: { status: filter.status },
    orderBy: [{ submittedAt: filter.status === 'PENDING' ? 'asc' : 'desc' }, { id: 'asc' }],
    skip: (page - 1) * pageSize, take: pageSize + 1,
    select: {
      id: true, submittedAt: true, revision: true,
      user: { select: { firstName: true, lastName: true, email: true, role: true, isActive: true } },
    },
  })

  return (
    <>
      <PageTitle title="Identity Verification" subName="Leads & CRM" />
      <div className="card">
        <div className="card-body">
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
            <nav className="nav nav-pills gap-1" aria-label="Verification status">
              {filters.map(({ status, label }) => <Link key={status} href={`/admin/kyc?status=${status}`} prefetch={false}
                className={`nav-link${status === filter.status ? ' active' : ''}`} aria-current={status === filter.status ? 'page' : undefined}>{label}</Link>)}
            </nav>
            <a className="btn btn-sm btn-outline-secondary" href={`/admin/kyc?status=${filter.status}&page=${page}`}>Refresh queue</a>
          </div>
          {records.length ? <div className="table-responsive">
            <table className="table align-middle mb-0">
              <caption className="visually-hidden">{filter.label} identity verification applications</caption>
              <thead><tr><th scope="col">Account</th><th scope="col">Status</th><th scope="col">Submitted</th><th scope="col">Submission</th><th scope="col">Action</th></tr></thead>
              <tbody>{records.slice(0, pageSize).map(({ user, id, submittedAt, revision }) => <tr key={id}>
                <td><div className="fw-semibold">{user.firstName} {user.lastName}</div><small>{user.email} · {user.role === 'VENDOR' ? 'Vendor' : 'Customer'}{!user.isActive ? ' · Inactive' : ''}</small></td>
                <td>{KYC_STATUS_LABEL[filter.status]}</td>
                <td>{submittedAt.toLocaleString('en-BD', { timeZone: 'Asia/Dhaka' })}</td>
                <td>{revision}</td>
                <td><Link className="btn btn-sm btn-outline-primary" href={`/admin/kyc/${id}`} prefetch={false}>{filter.status === 'PENDING' ? 'Review' : 'View'}</Link></td>
              </tr>)}</tbody>
            </table>
          </div> : <p className="text-muted mb-0">No applications in this view.</p>}
          {page > 1 || records.length > pageSize ? <nav className="d-flex gap-3 mt-3" aria-label="Queue pages">
            {page > 1 ? <Link href={`/admin/kyc?status=${filter.status}&page=${page - 1}`} prefetch={false}>Previous</Link> : null}
            <span>Page {page}</span>
            {records.length > pageSize ? <Link href={`/admin/kyc?status=${filter.status}&page=${page + 1}`} prefetch={false}>Next</Link> : null}
          </nav> : null}
        </div>
      </div>
    </>
  )
}
