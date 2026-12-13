import { getDeals } from '@/lib/dashboard-data'
import { requireOperationsAdmin } from '@/lib/auth'
import PageTitle from '@admin/components/PageTitle'
import type { Metadata } from 'next'
import DealsClient from './components/DealsClient'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Sales Deals Pipeline' }

export default async function SalesDealsPage() {
  await requireOperationsAdmin()
  const data=await getDeals()
  return (
    <>
      <PageTitle subName="Sales & Commissions" title="Sales Deals Pipeline" />
      <DealsClient initial={JSON.parse(JSON.stringify(data))} />
    </>
  )
}
