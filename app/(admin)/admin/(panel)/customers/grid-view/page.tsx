import PageTitle from '@admin/components/PageTitle'
import type { Metadata } from 'next'
import CustomersDirectoryClient from '../components/CustomersDirectoryClient'
import { fetchCustomersForAdmin } from '../list-view/page'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Customer Grid' }

export default async function CustomersGridPage() {
  const items = await fetchCustomersForAdmin()
  return (
    <>
      <PageTitle subName="CRM & People" title="Customers Grid" />
      <CustomersDirectoryClient initialItems={items} mode="grid" />
    </>
  )
}
