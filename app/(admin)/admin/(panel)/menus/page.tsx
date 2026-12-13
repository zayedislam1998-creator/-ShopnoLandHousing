import { getMenuEditor } from '@/lib/dashboard-data'
import { requirePanelUser } from '@/lib/panel-user'
import PageTitle from '@admin/components/PageTitle'
import MenuBuilderClient from './components/MenuBuilderClient'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Menu Builder (Header & Footer)',
}

export default async function AdminMenusPage() {
  await requirePanelUser()
  const data=await getMenuEditor()
  return (
    <>
      <PageTitle title="Drag & Drop Menu Builder" subName="Builder" />
      <MenuBuilderClient initialNavigation={data.navigation} />
    </>
  )
}
