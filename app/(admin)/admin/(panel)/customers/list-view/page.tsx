import PageTitle from '@admin/components/PageTitle'
import { prisma } from '@/lib/prisma'
import type { Metadata } from 'next'
import CustomersDirectoryClient, { type CustomerRecord } from '../components/CustomersDirectoryClient'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Customer & Vendor Directory' }

export async function fetchCustomersForAdmin(): Promise<CustomerRecord[]> {
  const rows = await prisma.user.findMany({
    where: { role: { in: ['CUSTOMER', 'VENDOR'] } },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      phone: true,
      role: true,
      isActive: true,
      referralCode: true,
      referredBy: {
        select: { id: true, firstName: true, lastName: true, referralCode: true },
      },
      createdAt: true,
      _count: {
        select: {
          inquiries: true,
          favorites: true,
          submittedProperties: true,
          dealsAsBuyer: true,
          referrals: true,
        },
      },
    },
  })

  return rows.map((r) => ({
    ...r,
    role: r.role === 'VENDOR' ? 'VENDOR' : 'CUSTOMER',
    createdAt: r.createdAt.toISOString(),
  }))
}

export default async function CustomersListPage() {
  const items = await fetchCustomersForAdmin()
  return (
    <>
      <PageTitle subName="CRM & People" title="Customers & Vendors" />
      <CustomersDirectoryClient initialItems={items} mode="list" />
    </>
  )
}
