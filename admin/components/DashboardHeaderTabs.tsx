'use client'

import IconifyIcon from '@admin/components/wrappers/IconifyIcon'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import styles from './DashboardHeaderTabs.module.css'

const TABS = [
  { key: 'analytics', label: 'Analytics', href: '/admin/dashboards/analytics', icon: 'ri:bar-chart-grouped-line' },
  { key: 'agent', label: 'Agent', href: '/admin/dashboards/agent', icon: 'ri:user-star-line' },
  { key: 'customer', label: 'Customer', href: '/admin/dashboards/customer', icon: 'ri:group-line' },
]

export default function DashboardHeaderTabs({
  title,
  subName = 'Dashboards',
  children,
}: {
  title: string
  subName?: string
  children: React.ReactNode
}) {
  const pathname = usePathname() || '/admin/dashboards/analytics'

  return (
    <>
      <div className={styles.headerBar}>
        <h4 className="mb-0 fw-semibold">{title}</h4>

        <nav className={styles.switcher} aria-label="Dashboard Views">
          {TABS.map((tab) => {
            const isActive = pathname.startsWith(tab.href)
            return (
              <Link
                key={tab.key}
                href={tab.href}
                className={`${styles.tabLink} ${isActive ? styles.active : ''}`}
                aria-current={isActive ? 'page' : undefined}
              >
                <IconifyIcon icon={tab.icon} width={16} height={16} />
                <span>{tab.label}</span>
              </Link>
            )
          })}
        </nav>

        <ol className="breadcrumb mb-0">
          <li className="breadcrumb-item">
            <Link href="/admin/dashboards/analytics">{subName}</Link>
          </li>
          &nbsp;
          <IconifyIcon width={22} height={21} icon="ri:arrow-drop-right-line" />
          &nbsp;
          <li className="breadcrumb-item active">{title}</li>
        </ol>
      </div>

      <div key={pathname} className={styles.contentAnimate}>
        {children}
      </div>
    </>
  )
}
