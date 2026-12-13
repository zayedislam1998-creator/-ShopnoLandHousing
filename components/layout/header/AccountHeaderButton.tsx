'use client'

import {
  Building2,
  ChevronDown,
  Heart,
  LogOut,
  ShieldCheck,
  User,
  UserCheck,
  UserCircle2,
} from 'lucide-react'
import { signOut, useSession } from 'next-auth/react'
import Link from 'next/link'
import { useEffect, useId, useRef, useState } from 'react'

export default function AccountHeaderButton({ compact = false }: { compact?: boolean }) {
  const { data: session, status } = useSession()
  const user = session?.user as { name?: string | null; email?: string | null; role?: string } | undefined
  if (status === 'loading') return <span aria-hidden="true" className="d-inline-block" style={{ width: 92 }} />
  if (!user || status !== 'authenticated') {
    return (
      <Link href="/account/login" prefetch={false} className="account-dropdown-trigger"
        style={{ padding: compact ? '7px 12px' : '9px 14px' }}>
        <UserCircle2 size={16} aria-hidden="true" />
        Sign In
      </Link>
    )
  }
  return <SignedInMenu user={user} compact={compact} />
}

function SignedInMenu({ user, compact }: {
  user: { name?: string | null; email?: string | null; role?: string }
  compact: boolean
}) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const menuId = useId()

  const firstName = user?.name?.split(/\s+/)[0] || 'Account'
  const role = (user?.role || '').toUpperCase()
  const isAdmin = role === 'ADMIN'
  const isStaff = role === 'ADMIN' || role === 'AGENT'

  const clearCloseTimer = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
  }

  const handleMouseEnter = () => {
    clearCloseTimer()
    setOpen(true)
  }

  const handleMouseLeave = () => {
    clearCloseTimer()
    closeTimerRef.current = setTimeout(() => {
      setOpen(false)
    }, 140)
  }

  useEffect(() => {
    const onDocPointerDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDocPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      clearCloseTimer()
      document.removeEventListener('mousedown', onDocPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  const handleBlur = (e: React.FocusEvent<HTMLDivElement>) => {
    if (e.relatedTarget && !wrapRef.current?.contains(e.relatedTarget as Node)) {
      setOpen(false)
    }
  }

  return (
    <div
      ref={wrapRef}
      className={`account-dropdown-wrap${open ? ' is-open' : ''}`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onBlur={handleBlur}
    >
      <button
        type="button"
        className="account-dropdown-trigger is-signed-in"
        style={{
          padding: compact ? '7px 12px' : '9px 14px',
        }}
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((prev) => !prev)}
        title="Account & Profile Menu"
      >
        <UserCheck size={16} />
        <span>{firstName}</span>
        {isStaff ? (
          <span className="account-role-pill">{isAdmin ? 'Admin' : 'Agent'}</span>
        ) : null}
        <ChevronDown
          size={14}
          style={{
            transition: 'transform 160ms ease-out',
            transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
          }}
        />
      </button>

      <div id={menuId} className="account-dropdown-menu" role="region" aria-label="Account options">
        <div className="account-dropdown-header">
          <div className="d-flex align-items-center justify-content-between gap-2">
            <div className="account-dropdown-name">{user?.name || firstName}</div>
            {role ? <span className="account-role-pill">{role}</span> : null}
          </div>
          {user?.email ? <div className="account-dropdown-email">{user.email}</div> : null}
        </div>

        {isStaff ? (
          <Link
            href="/admin"
            className="account-dropdown-item is-admin-link"
            onClick={() => setOpen(false)}
          >
            <ShieldCheck size={16} />
            <span>Admin Panel</span>
          </Link>
        ) : null}

        {!isStaff && (
          <>
            <Link
              href="/account"
              className="account-dropdown-item"
              onClick={() => setOpen(false)}
            >
              <User size={16} />
              <span>My Profile</span>
            </Link>

            <Link
              href="/my-property"
              className="account-dropdown-item"
              onClick={() => setOpen(false)}
            >
              <Building2 size={16} />
              <span>My Properties</span>
            </Link>

            <Link
              href="/my-favorites"
              className="account-dropdown-item"
              onClick={() => setOpen(false)}
            >
              <Heart size={16} />
              <span>My Favorites</span>
            </Link>
          </>
        )}

        <button
          type="button"
          className="account-dropdown-item is-danger"
          onClick={() => {
            setOpen(false)
            signOut({ callbackUrl: '/' })
          }}
        >
          <LogOut size={16} />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  )
}
