import PageTitle from '@admin/components/PageTitle'
import { prisma } from '@/lib/prisma'
import type { Metadata } from 'next'
import AddCustomerClient from './components/AddCustomerClient'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Add Customer' }

export default async function AddCustomerPage() {
  const users = await prisma.user.findMany({
    orderBy: { firstName: 'asc' },
    select: { id: true, firstName: true, lastName: true, referralCode: true },
  })

  return (
    <>
      <PageTitle subName="CRM & People" title="Add Customer" />
      <AddCustomerClient
        referrers={users.map((u) => ({
          id: u.id,
          name: `${u.firstName} ${u.lastName}`.trim() || u.id,
          referralCode: u.referralCode,
        }))}
      />
    </>
  )
}
