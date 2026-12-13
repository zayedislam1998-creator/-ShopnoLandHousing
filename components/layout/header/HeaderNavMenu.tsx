'use client'

import { useSiteSettings } from '@/components/common/SiteSettingsProvider'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

function normalizePath(href?: string): string {
  if (!href) return ''
  const clean = href.split('#')[0].split('?')[0]
  if (clean.length > 1 && clean.endsWith('/')) return clean.slice(0, -1)
  return clean
}

function isRouteActive(pathname: string, href?: string): boolean {
  const target = normalizePath(href)
  if (!target || target === '#') return false
  if (target === '/') return pathname === '/'
  return pathname === target || pathname.startsWith(`${target}/`)
}

export default function HeaderNavMenu() {
  const settings = useSiteSettings()
  const pathname = usePathname() || '/'
  const items = settings.navigation?.headerItems ?? []

  return (
    <nav className="main-menu" aria-label="Primary Navigation">
      <ul>
        {items.map((item) => {
          const hasChildren = Boolean(item.children && item.children.length > 0)
          const childActive = hasChildren
            ? item.children!.some((child) => isRouteActive(pathname, child.href))
            : false
          const active = isRouteActive(pathname, item.href) || childActive
          const classes = [
            hasChildren ? 'plus' : '',
            active ? 'is-active' : '',
          ]
            .filter(Boolean)
            .join(' ')

          return (
            <li key={item.id} className={active ? 'is-active-item' : undefined}>
              <Link
                href={item.href || '#'}
                target={item.target === '_blank' ? '_blank' : undefined}
                rel={item.target === '_blank' ? 'noopener noreferrer' : undefined}
                className={classes || undefined}
                aria-current={active ? 'page' : undefined}
              >
                <span>{item.label}</span>
                {hasChildren ? (
                  <i className="fa-solid fa-angle-down" aria-hidden="true" />
                ) : null}
              </Link>
              {hasChildren ? (
                <ul className="dropdown-padding">
                  {item.children!.map((child) => {
                    const isChildActive = isRouteActive(pathname, child.href)
                    return (
                      <li key={child.id}>
                        <Link
                          href={child.href || '#'}
                          target={child.target === '_blank' ? '_blank' : undefined}
                          rel={child.target === '_blank' ? 'noopener noreferrer' : undefined}
                          className={isChildActive ? 'is-active-child' : undefined}
                          aria-current={isChildActive ? 'page' : undefined}
                        >
                          {child.label}
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              ) : null}
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
