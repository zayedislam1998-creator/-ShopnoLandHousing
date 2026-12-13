import PageTitle from '@admin/components/PageTitle'
import type { Metadata } from 'next'
import { requirePanelUser } from '@/lib/panel-user'
import { getAdminPropertyList } from '@/lib/admin-property-list'
import PropertyListClient from './components/PropertyList'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = { title: 'Property List' }

export default async function PropertyListPage({searchParams}:{searchParams:Promise<Record<string,string|undefined>>}) {
  await requirePanelUser()
  const { q='',status='ALL',pending,page:rawPage }=await searchParams
  const page=Math.max(1,Math.min(1000000,parseInt(rawPage??'1',10)||1))
  const data=await getAdminPropertyList(q,status,pending==='1',page)
  return <>
    <PageTitle title="All Properties" subName="Properties"/>
    <PropertyListClient key={JSON.stringify([q,status,pending,page])} {...data} query={q} statusFilter={status} pendingOnly={pending==='1'} page={page}/>
  </>
}
