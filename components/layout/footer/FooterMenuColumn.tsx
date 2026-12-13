'use client'

import { useSiteSettings } from '@/components/common/SiteSettingsProvider'
import Link from 'next/link'

export default function FooterMenuColumn({
  columnIndex,
  wrapperClassName = 'footer-content',
  withSpace4 = true,
}: {
  columnIndex: number
  wrapperClassName?: string
  withSpace4?: boolean
}) {
  const settings = useSiteSettings()
  const columns = settings.navigation?.footerColumns ?? []
  const column = columns[columnIndex] ?? columns[0]

  if (!column) return null

  return (
    <div className={wrapperClassName}>
      <h3>{column.title}</h3>
      {withSpace4 ? <div className="space4" /> : null}
      <ul>
        {column.items.map((item) => (
          <li key={item.id}>
            <Link
              href={item.href || '#'}
              target={item.target === '_blank' ? '_blank' : undefined}
              rel={item.target === '_blank' ? 'noopener noreferrer' : undefined}
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
