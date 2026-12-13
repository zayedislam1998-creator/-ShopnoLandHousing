'use client'

import { getSiteIcon } from '@/lib/site-settings-shared'
import { useSiteSettings } from '@/components/common/SiteSettingsProvider'
import Link from 'next/link'

export default function LogoBox() {
  const settings = useSiteSettings()
  const { siteName } = settings
  const icon = getSiteIcon(settings)

  return (
    <div className="logo-box">
      <Link href="/admin/dashboards/analytics" className="sidebar-brand" aria-label={siteName + ' Admin'}>
        <span className="sidebar-brand-icon" aria-hidden="true">
          {icon ? <img src={icon} alt="" width={32} height={32} /> : siteName.slice(0, 1)}
        </span>
        <span className="logo-lg">
          {siteName}
          <small className="sidebar-brand-role">Admin</small>
        </span>
      </Link>
    </div>
  )
}
