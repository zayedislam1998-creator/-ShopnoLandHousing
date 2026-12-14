import PageTitle from '@admin/components/PageTitle'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireOperationsAdmin } from '@/lib/auth'
import { getKycEncryptionKey, openKycData, type KycIdentity } from '@/lib/kyc'
import { isKycApplicant, KYC_STATUS_LABEL } from '@/lib/kyc-shared'
import { prisma } from '@/lib/prisma'
import KycDecisionForm from './KycDecisionForm'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Review Identity Verification', robots: { index: false, follow: false } }

export default async function ReviewKyc({ params }: PageProps<'/admin/kyc/[id]'>) {
  await requireOperationsAdmin().catch(() => notFound())
  const { id } = await params
  const record = await prisma.kycApplication.findUnique({
    where: { id },
    select: {
      id: true, status: true, revision: true, identity: true, submittedAt: true, disclosureVersion: true,
      user: { select: { firstName: true, lastName: true, email: true, phone: true, isActive: true, role: true } },
      reviews: { orderBy: { revision: 'desc' }, select: {
        id: true, revision: true, decision: true, reason: true, reviewedAt: true,
        reviewer: { select: { firstName: true, lastName: true } },
      } },
    },
  })
  if (!record) notFound()

  const key = await getKycEncryptionKey()
  let identity: KycIdentity | null = null
  if (key) {
    try {
      identity = JSON.parse(openKycData(record.identity, key, `${id}:${record.revision}:identity`).toString('utf8'))
    } catch {
      console.error('KYC identity could not be decrypted.')
    }
  }
  const user = record.user
  const fields = identity ? [
    ['Full name on NID', identity.legalName], ['NID number', identity.nidNumber], ['Date of birth', identity.dateOfBirth],
    ['Country', 'Bangladesh'],
    ...(identity.division ? [['Division', identity.division] as const] : []),
    ['Current district', identity.district],
    ...(identity.thana ? [['Thana / Upazila', identity.thana] as const] : []),
    ['Present address', identity.presentAddress], ['Permanent address', identity.permanentAddress],
    ...(identity.businessName ? [['Business name (optional)', identity.businessName] as const] : []),
    ...(identity.businessType ? [['Business type (optional)', identity.businessType] as const] : []),
    ...(identity.tradeLicenseNo ? [['Trade license (optional)', identity.tradeLicenseNo] as const] : []),
    ...(identity.tinBin ? [['TIN / BIN (optional)', identity.tinBin] as const] : []),
    ...(identity.businessPhone ? [['Business phone (optional)', identity.businessPhone] as const] : []),
    ...(identity.businessAddress ? [['Business address (optional)', identity.businessAddress] as const] : []),
  ] : []
  const eligible = user.isActive && isKycApplicant(user.role)
  const date = (value: Date) => value.toLocaleString('en-BD', { timeZone: 'Asia/Dhaka' })

  return (
    <>
      <PageTitle title="Review Identity Verification" subName="Leads & CRM" />
      <Link className="btn btn-sm btn-outline-secondary mb-3" href="/admin/kyc" prefetch={false}>Back to verification queue</Link>
      <div className="card"><div className="card-body">
        <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
          <h2 className="h5 mb-0">{user.firstName} {user.lastName}</h2>
          <span className="badge text-bg-secondary">{KYC_STATUS_LABEL[record.status]}</span>
        </div>
        <p className="mb-1">{user.email}{user.phone ? ` · ${user.phone}` : ''}</p>
        <p className="text-muted">Submission {record.revision} · {date(record.submittedAt)} · Declaration {record.disclosureVersion}</p>
        {identity ? <>
          <dl className="row gy-2 mb-3">
            {fields.map(([label, value]) => <div className="col-md-6" key={label}>
              <dt>{label}</dt><dd className="mb-0 text-break" style={{ whiteSpace: 'pre-line' }}>{value}</dd>
            </div>)}
          </dl>
          <div className="d-flex flex-wrap gap-2">
            {(['front', 'back'] as const).map((side) => <a key={side} className="btn btn-outline-primary"
              href={`/api/admin/kyc/${id}/documents/${side}?revision=${record.revision}`} target="_blank" rel="noopener noreferrer">Open NID {side}</a>)}
          </div>
          <p className="small text-muted mt-2 mb-0">Documents open in a separate tab. Compare the two images with the submitted identity details before deciding.</p>
        </> : <p className="alert alert-warning">The verification details could not be opened. Check the KYC encryption key.</p>}

        {record.status === 'PENDING' && !eligible ? <p className="text-muted mt-3">This account is no longer eligible for verification.</p> : null}
        {record.status === 'PENDING' && eligible && identity ? <KycDecisionForm id={id} revision={record.revision} /> : null}
        {record.reviews.length ? <section className="border-top mt-4 pt-3" aria-labelledby="review-history">
          <h2 className="h5" id="review-history">Review history</h2>
          <ul className="list-group list-group-flush">{record.reviews.map((review) => <li className="list-group-item px-0" key={review.id}>
            <strong>{KYC_STATUS_LABEL[review.decision]}</strong> · Submission {review.revision} · {date(review.reviewedAt)}
            {review.reviewer ? ` · ${review.reviewer.firstName} ${review.reviewer.lastName}` : ''}
            {review.reason ? <p className="mb-0">{review.reason}</p> : null}
          </li>)}</ul>
        </section> : null}
      </div></div>
    </>
  )
}
