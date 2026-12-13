'use client'

import SiteLogo from '@/components/common/SiteLogo'
import { useSiteSettings } from '@/components/common/SiteSettingsProvider'
import { useSession } from 'next-auth/react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useRef, useState } from 'react'
import { useModalDialogController } from './MobileBottomNav'
import { useMobileUI } from './MobileUIContext'

export default function MobileMenu(_props: any) {
  const settings = useSiteSettings()
  const { data: session, status } = useSession()
  const role = (session?.user as { role?: string } | undefined)?.role
  const isStaff = role === 'ADMIN' || role === 'AGENT'
  const signedIn = status === 'authenticated' && Boolean(session?.user)
  const pathname = usePathname()
  const { drawerOpen, openDrawer, openSearch, closeAll } = useMobileUI()
  const [openAccordionId, setOpenAccordionId] = useState<string | null>(null)

  const drawerDialogRef = useRef<HTMLDialogElement | null>(null)
  const drawerPanelRef = useRef<HTMLDivElement | null>(null)

  useModalDialogController(drawerDialogRef, drawerOpen, closeAll, drawerPanelRef)

  const phoneHref = `tel:${settings.phone.replace(/[^+\d]/g, '')}`
  const menuItems = settings.navigation?.headerItems ?? []
  const ctaLabel = settings.navigation?.headerCtaLabel || 'View Properties'
  const ctaHref = settings.navigation?.headerCtaHref || '/properties'

  return (
    <>
      {/* Sticky Native-Style Mobile Top App Bar */}
      <div className="mobile-header mobile-app-topbar d-block d-lg-none">
        <div className="container-fluid px-3">
          <div className="mobile-header-elements">
            <div className="mobile-logo text-truncate" style={{ minWidth: 0 }}>
              <Link href="/" className="d-inline-flex align-items-center mw-100">
                <SiteLogo />
              </Link>
            </div>

            <div className="d-flex align-items-center gap-2 flex-shrink-0">
              {status !== 'loading' && !signedIn && !drawerOpen && (
                <Link href="/account/login" prefetch={false} className="btn btn-sm btn-dark rounded-pill text-nowrap">
                  Sign In
                </Link>
              )}
              <button
                type="button"
                className="mobile-app-icon-btn"
                onClick={openSearch}
                aria-label="Search Properties"
              >
                <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
              </button>

              <a
                href={phoneHref}
                className="mobile-app-icon-btn"
                aria-label={`Call ${settings.phone}`}
              >
                <i className="fa-solid fa-phone" aria-hidden="true" />
              </a>

              <button
                type="button"
                className="mobile-app-icon-btn mobile-app-icon-btn--accent"
                onClick={openDrawer}
                aria-label="Open Navigation Menu"
                aria-expanded={drawerOpen}
                aria-controls="mobile-app-drawer"
              >
                <i className="fa-solid fa-bars" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Modal Top-Layer Slide Navigation Drawer */}
      <dialog
        id="mobile-app-drawer"
        ref={drawerDialogRef}
        className="mobile-app-dialog d-lg-none"
        aria-label="Mobile Navigation Drawer"
        {...({ closedby: 'any' } as Record<string, string>)}
      >
        <nav ref={drawerPanelRef} className="mobile-app-drawer-panel" aria-label="Primary Mobile Menu">
          <div className="d-flex justify-content-between align-items-center pb-3 mb-3 border-bottom">
            <Link href="/" onClick={closeAll} className="d-inline-flex align-items-center">
              <SiteLogo maxHeight={38} />
            </Link>
            <button
              type="button"
              className="btn btn-sm btn-light rounded-circle border"
              style={{ minWidth: 38, minHeight: 38 }}
              onClick={closeAll}
              aria-label="Close Menu"
              autoFocus
            >
              <i className="fa-solid fa-xmark" aria-hidden="true" />
            </button>
          </div>

          {status !== 'loading' && (
            <div className="p-3 rounded-3 border bg-light mb-3 d-flex align-items-center justify-content-between gap-2">
              {signedIn && <span className="fw-bold text-dark">{session?.user?.name}</span>}
              <Link
                href={signedIn ? (isStaff ? '/admin' : '/account') : '/account/login'}
                prefetch={false}
                onClick={closeAll}
                className="btn btn-sm btn-dark fw-semibold px-3"
                style={{ borderRadius: 999, fontSize: 12.5, whiteSpace: 'nowrap' }}
              >
                {signedIn ? (isStaff ? 'Dashboard' : 'My Account') : 'Sign In'}
              </Link>
            </div>
          )}

          <ul className="list-unstyled d-flex flex-column gap-1 mb-4">
            {menuItems.map((item) => {
              const hasChildren = Boolean(item.children && item.children.length > 0)
              const isExpanded = openAccordionId === item.id
              const isActive =
                pathname === item.href ||
                (item.href && item.href !== '/' && pathname.startsWith(item.href))

              return (
                <li key={item.id} className="border-bottom pb-1">
                  <div className="d-flex align-items-center justify-content-between">
                    <Link
                      href={item.href || '#'}
                      target={item.target === '_blank' ? '_blank' : undefined}
                      rel={item.target === '_blank' ? 'noopener noreferrer' : undefined}
                      onClick={closeAll}
                      className={`py-2 px-1 flex-grow-1 text-decoration-none fw-semibold ${
                        isActive ? 'text-danger' : 'text-dark'
                      }`}
                      style={{ fontSize: 15 }}
                    >
                      {item.label}
                    </Link>
                    {hasChildren && (
                      <button
                        type="button"
                        className="btn btn-sm btn-light border-0"
                        style={{ minWidth: 40, minHeight: 40 }}
                        onClick={() => setOpenAccordionId(isExpanded ? null : item.id)}
                        aria-expanded={isExpanded}
                        aria-label={`Toggle ${item.label} submenu`}
                      >
                        <i
                          className={`fa-solid ${isExpanded ? 'fa-chevron-up' : 'fa-chevron-down'}`}
                          style={{ fontSize: 12 }}
                        />
                      </button>
                    )}
                  </div>

                  {hasChildren && isExpanded && (
                    <ul className="list-unstyled ps-3 pb-2 d-flex flex-column gap-1">
                      {item.children!.map((child) => (
                        <li key={child.id}>
                          <Link
                            href={child.href || '#'}
                            target={child.target === '_blank' ? '_blank' : undefined}
                            rel={child.target === '_blank' ? 'noopener noreferrer' : undefined}
                            onClick={closeAll}
                            className="d-block py-2 text-decoration-none text-secondary"
                            style={{ fontSize: 14 }}
                          >
                            • {child.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              )
            })}
          </ul>

          <Link
            href={ctaHref}
            onClick={closeAll}
            className="btn w-100 text-white fw-semibold py-2 mb-4"
            style={{ background: '#ff5a1f', borderRadius: 10, minHeight: 44 }}
          >
            {ctaLabel} →
          </Link>

          <div className="mt-auto p-3 rounded-3 bg-light border d-flex flex-column gap-2 small">
            <div className="fw-bold text-dark">Contact Info</div>
            <a href={phoneHref} className="text-decoration-none text-dark d-flex align-items-center gap-2">
              <i className="fa-solid fa-phone text-success" />
              <span>{settings.phone}</span>
            </a>
            <a href={`mailto:${settings.email}`} className="text-decoration-none text-dark d-flex align-items-center gap-2">
              <i className="fa-solid fa-envelope text-primary" />
              <span>{settings.email}</span>
            </a>
            <div className="text-muted d-flex align-items-start gap-2">
              <i className="fa-solid fa-location-dot text-danger mt-1" />
              <span>{settings.address}</span>
            </div>

            <div className="d-flex gap-2 pt-2">
              {settings.socialLinks.facebook && (
                <a
                  href={settings.socialLinks.facebook}
                  target="_blank"
                  rel="noreferrer"
                  className="mobile-app-icon-btn text-decoration-none"
                  aria-label="Facebook"
                >
                  <i className="fa-brands fa-facebook-f" />
                </a>
              )}
              {settings.socialLinks.instagram && (
                <a
                  href={settings.socialLinks.instagram}
                  target="_blank"
                  rel="noreferrer"
                  className="mobile-app-icon-btn text-decoration-none"
                  aria-label="Instagram"
                >
                  <i className="fa-brands fa-instagram" />
                </a>
              )}
              {settings.socialLinks.linkedin && (
                <a
                  href={settings.socialLinks.linkedin}
                  target="_blank"
                  rel="noreferrer"
                  className="mobile-app-icon-btn text-decoration-none"
                  aria-label="LinkedIn"
                >
                  <i className="fa-brands fa-linkedin-in" />
                </a>
              )}
              {settings.socialLinks.youtube && (
                <a
                  href={settings.socialLinks.youtube}
                  target="_blank"
                  rel="noreferrer"
                  className="mobile-app-icon-btn text-decoration-none"
                  aria-label="YouTube"
                >
                  <i className="fa-brands fa-youtube" />
                </a>
              )}
            </div>
          </div>
        </nav>
      </dialog>
    </>
  )
}
