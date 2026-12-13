import { getPayouts } from '@/lib/dashboard-data'
import { requireOperationsAdmin } from '@/lib/auth'
import PageTitle from '@admin/components/PageTitle'
import type { Metadata } from 'next'
import FinancePayoutsClient from './components/FinancePayoutsClient'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Finance Commission Payouts' }

export default async function FinanceCommissionsPage() {
  await requireOperationsAdmin()
  const data=await getPayouts()
  return (
    <>
      <PageTitle subName="Sales & Commissions" title="Finance Commission Payouts" />
      <FinancePayoutsClient initial={JSON.parse(JSON.stringify(data))} />
    </>
  )
}
