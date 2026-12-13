'use client'
import IconifyIcon from '@admin/components/wrappers/IconifyIcon'
import React, { useEffect, useRef } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'
import { useLayoutContext } from '@admin/context/useLayoutContext'

const LeftSideBarToggle = () => {
  const {
    menu: { size },
    changeMenu: { size: changeMenuSize },
    toggleBackdrop,
  } = useLayoutContext()
  const pathname = usePathname() + '?' + useSearchParams().toString()
  const lastPath = useRef(pathname)

  const handleMenuSize = () => {
    if (size === 'hidden') toggleBackdrop()
    if (size === 'condensed') changeMenuSize('default')
    else if (size === 'default') changeMenuSize('condensed')
  }

  useEffect(() => {
    if (lastPath.current === pathname) return
    lastPath.current = pathname
    if (size === 'hidden' && document.documentElement.classList.contains('sidebar-enable')) toggleBackdrop()
  }, [pathname, size, toggleBackdrop])

  return (
    <div className="topbar-item">
      <button type="button" onClick={handleMenuSize} className="button-toggle-menu topbar-button">
        <IconifyIcon icon="ri:menu-2-line" width={24} height={24} className="fs-24" />
      </button>
    </div>
  )
}

export default LeftSideBarToggle
