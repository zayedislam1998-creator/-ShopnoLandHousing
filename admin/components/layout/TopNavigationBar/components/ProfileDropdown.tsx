'use client'

import IconifyIcon from '@admin/components/wrappers/IconifyIcon'
import type { SessionUser } from '@/lib/auth'
import { signOut } from 'next-auth/react'
import Link from 'next/link'
import { Dropdown, DropdownHeader, DropdownItem, DropdownMenu, DropdownToggle } from 'react-bootstrap'

const ProfileDropdown = ({ user }: { user: Pick<SessionUser, 'name' | 'email' | 'role'> }) => {
  const userName = user.name || 'Administrator'
  const userEmail = user.email
  const userRole = user.role
  const initial = userName.charAt(0).toUpperCase() || 'A'

  return (
    <Dropdown className="topbar-item" drop="down">
      <DropdownToggle
        as="a"
        type="button"
        className="topbar-button content-none"
        id="page-header-user-dropdown"
        data-bs-toggle="dropdown"
        aria-haspopup="true"
        aria-expanded="false"
      >
        <span
          className="d-inline-flex align-items-center justify-content-center rounded-circle bg-primary text-white fw-bold"
          style={{ width: 32, height: 32, fontSize: 13 }}
          title={userName}
        >
          {initial}
        </span>
      </DropdownToggle>
      <DropdownMenu className="dropdown-menu-end">
        <DropdownHeader as="div" className="dropdown-header">
          <div className="fw-semibold text-dark">{userName}</div>
          <div className="text-muted fs-11">
            {userRole} {userEmail ? `• ${userEmail}` : ''}
          </div>
        </DropdownHeader>
        <DropdownItem as={Link} href="/admin/dashboards/analytics">
          <IconifyIcon icon="ri:dashboard-2-line" className="align-middle me-2 fs-16" />
          <span className="align-middle">Dashboard Overview</span>
        </DropdownItem>
        <DropdownItem as={Link} href="/admin/settings">
          <IconifyIcon icon="ri:settings-3-line" className="align-middle me-2 fs-16" />
          <span className="align-middle">Site Settings</span>
        </DropdownItem>
        <DropdownItem as={Link} href="/account">
          <IconifyIcon icon="ri:user-line" className="align-middle me-2 fs-16" />
          <span className="align-middle">Public Portal</span>
        </DropdownItem>
        <DropdownItem as={Link} href="/" target="_blank">
          <IconifyIcon icon="ri:external-link-line" className="align-middle me-2 fs-16" />
          <span className="align-middle">View Live Website</span>
        </DropdownItem>
        <div className="dropdown-divider my-1" />
        <DropdownItem
          as="button"
          type="button"
          className="text-danger"
          onClick={() => signOut({ callbackUrl: '/admin/auth/sign-in' })}
        >
          <IconifyIcon icon="ri:logout-box-r-line" className="align-middle me-2 fs-16" />
          <span className="align-middle">Logout</span>
        </DropdownItem>
      </DropdownMenu>
    </Dropdown>
  )
}

export default ProfileDropdown
