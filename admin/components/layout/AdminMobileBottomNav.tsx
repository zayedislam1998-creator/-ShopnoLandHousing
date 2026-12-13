'use client'

import IconifyIcon from '@admin/components/wrappers/IconifyIcon'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const ADMIN_MOBILE_TABS = [
  { key: 'dash', label: 'Dashboard', href: '/admin/dashboards/analytics', match: '/admin/dashboards', icon: 'ri:dashboard-2-line' },
  { key: 'props', label: 'Properties', href: '/admin/property/list', match: '/admin/property/list', icon: 'ri:community-line' },
  { key: 'builder', label: 'Builder', href: '/admin/property/smart-builder', match: '/admin/property/smart-builder', icon: 'ri:add-circle-fill', isCenter: true },
  { key: 'msgs', label: 'Inquiries', href: '/admin/messages', match: '/admin/messages', icon: 'ri:discuss-line' },
  { key: 'settings', label: 'Settings', href: '/admin/settings', match: '/admin/settings', icon: 'ri:settings-3-line' },
]

export default function AdminMobileBottomNav() {
  const pathname = usePathname() || ''

  return (
    <nav className="admin-mobile-dock d-lg-none" aria-label="Admin Mobile Navigation">
      <div className="admin-mobile-dock-grid">
        {ADMIN_MOBILE_TABS.map((tab) => {
          const isActive = pathname.startsWith(tab.match)
          return (
            <Link
              key={tab.key}
              href={tab.href}
              prefetch={false}
              className={`admin-mobile-tab${isActive ? ' is-active' : ''}${tab.isCenter ? ' is-center' : ''}`}
              aria-current={isActive ? 'page' : undefined}
            >
              <span className="admin-mobile-tab-icon">
                <IconifyIcon icon={tab.icon} width={tab.isCenter ? 24 : 20} height={tab.isCenter ? 24 : 20} />
              </span>
              <span className="admin-mobile-tab-label">{tab.label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
