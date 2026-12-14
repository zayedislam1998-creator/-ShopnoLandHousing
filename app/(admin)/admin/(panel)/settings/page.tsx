import PageTitle from '@admin/components/PageTitle'
import type { Metadata } from 'next'
import { requirePanelUser } from '@/lib/panel-user'
import { getSiteSettings } from '@/lib/site-settings'
import SiteSettingsClient from './components/SiteSettingsClient'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Site Settings',
}

export default async function SiteSettingsPage() {
  const user = await requirePanelUser()
  const settings = await getSiteSettings()

  return (
    <>
      <PageTitle title="Site Settings & Branding" subName="Settings" />
      <SiteSettingsClient initialSettings={settings} isAdmin={user.role === 'ADMIN'} />
    </>
  )
}
