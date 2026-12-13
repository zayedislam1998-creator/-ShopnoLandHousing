import PageTitle from '@admin/components/PageTitle'
import type { Metadata } from 'next'
import { requirePanelUser } from '@/lib/panel-user'
import { getAdminPropertyList } from '@/lib/admin-property-list'
import PropertyGridClient from './components/PropertyGridClient'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = { title: 'Property Grid' }

export default async function PropertyGridPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[] }>
}) {
  await requirePanelUser()
  const params = await searchParams
  const rawPage = Array.isArray(params.page) ? params.page[0] : params.page
  const page = Math.max(1, Math.min(1_000_000, Number.parseInt(rawPage ?? '1', 10) || 1))
  const { items, stats } = await getAdminPropertyList(undefined, 'ALL', false, page)

  return (
    <>
      <PageTitle title="Property Grid" subName="Properties" />
      <PropertyGridClient items={items} total={stats.total} page={page} />
    </>
  )
}
