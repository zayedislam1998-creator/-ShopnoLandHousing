import { getCommissions } from '@/lib/dashboard-data'
import { requireOperationsAdmin } from '@/lib/auth'
import PageTitle from '@admin/components/PageTitle'
import type { Metadata } from 'next'
import CommissionsClient from './components/CommissionsClient'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Referral Commission Engine' }

export default async function CommissionsPage() {
  await requireOperationsAdmin()
  const data=await getCommissions()
  return (
    <>
      <PageTitle subName="Sales & Commissions" title="Multi-Level Referral Commission Engine" />
      <CommissionsClient initial={JSON.parse(JSON.stringify(data))} />
    </>
  )
}
