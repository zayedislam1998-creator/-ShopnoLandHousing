'use client'

import IconifyIcon from '@admin/components/wrappers/IconifyIcon'
import { findAllParent, findMenuItem, getMenuItemFromURL } from '@admin/helpers/Manu'
import type { MenuItemType } from '@admin/types/menu'
import clsx from 'clsx'
import Link, { useLinkStatus } from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { Collapse } from 'react-bootstrap'

function NavigationStatus() {
  const { pending } = useLinkStatus()
  return pending ? <span className="spinner-border spinner-border-sm ms-auto" role="status" aria-label="Loading page" /> : null
}

export default function AppMenu({ menuItems }: { menuItems: MenuItemType[] }) {
  const pathname = usePathname()
  const tab = useSearchParams().get('tab')
  const firstTab = menuItems.flatMap(item => item.children ?? []).find(item => item.url?.startsWith(pathname + '?tab='))
  const parentRoutes: Record<string, string> = {
    '/admin/customers/grid-view': '/admin/customers/list-view',
    '/admin/customers/details': '/admin/customers/list-view',
    '/admin/agents/grid-view': '/admin/agents/list-view',
    '/admin/agents/details': '/admin/agents/list-view',
    '/admin/post/details': '/admin/post',
  }
  const route = tab && pathname.startsWith('/admin/operations/')
    ? pathname + '?tab=' + encodeURIComponent(tab)
    : firstTab?.url ?? parentRoutes[pathname] ?? pathname
  const menuRef = useRef<HTMLUListElement>(null)
  const [lastLinkKey, setLastLinkKey] = useState<string>()
  const [expanded, setExpanded] = useState<{ route: string; keys: string[] } | null>(null)

  // Two modules can link to the same page. Keep the clicked entry selected.
  const lastLink = findMenuItem(menuItems, lastLinkKey)
  const current = lastLink?.url === route ? lastLink : getMenuItemFromURL(menuItems, route)
  const parents = current ? findAllParent(menuItems, current) : []
  const openKeys = expanded?.route === route ? expanded.keys : parents

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const link = menuRef.current?.querySelector<HTMLAnchorElement>('a[aria-current="page"]')
      const panel = menuRef.current?.closest('.simplebar-content-wrapper')
      if (!link || !panel || !link.getClientRects().length) return
      const row = link.getBoundingClientRect()
      const viewport = panel.getBoundingClientRect()
      if (row.top < viewport.top || row.bottom > viewport.bottom) {
        panel.scrollTo({ top: panel.scrollTop + row.top - viewport.top - panel.clientHeight * 0.4, behavior: 'smooth' })
      }
    }, 400)
    return () => window.clearTimeout(timer)
  }, [route, current?.key])

  function renderItem(item: MenuItemType) {
    if (item.isTitle) return <li key={item.key} className="menu-title">{item.label}</li>

    const nested = Boolean(item.parentKey)
    const open = openKeys.includes(item.key)
    const selected = current?.key === item.key
    const label = <>
      {item.icon && <span className="nav-icon"><IconifyIcon icon={item.icon} /></span>}
      <span className="nav-text">{item.label}</span>
      {item.badge && <span className={`badge badge-pill text-end bg-${item.badge.variant}`}>{item.badge.text}</span>}
    </>

    return (
      <li key={item.key} className={nested ? 'sub-nav-item' : 'nav-item'}>
        {item.children ? (
          <>
            <button
              type="button"
              className={clsx('nav-link', { active: open })}
              aria-expanded={open}
              aria-controls={'sidebar-' + item.key}
              onClick={() => {
                const ancestors = findAllParent(menuItems, item)
                setExpanded({ route, keys: open ? ancestors : [item.key, ...ancestors] })
              }}
            >
              {label}
              {!item.badge && <IconifyIcon icon="bx:chevron-down" className="menu-arrow ms-auto" />}
            </button>
            <Collapse in={open}>
              <div id={'sidebar-' + item.key}>
                <ul className="nav sub-navbar-nav">{item.children.map(renderItem)}</ul>
              </div>
            </Collapse>
          </>
        ) : (
          <Link
            href={item.url ?? ''}
            target={item.target}
            prefetch={false}
            onNavigate={() => {
              setLastLinkKey(item.key)
              setExpanded(null)
            }}
            className={clsx(nested ? 'sub-nav-link' : 'nav-link', { active: selected, disabled: item.isDisabled })}
            aria-current={selected ? 'page' : undefined}
          >
            {label}
            <NavigationStatus />
          </Link>
        )}
      </li>
    )
  }

  return <ul className="navbar-nav" ref={menuRef}>{menuItems.map(renderItem)}</ul>
}
