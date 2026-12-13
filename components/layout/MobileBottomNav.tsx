'use client'

import { useSiteSettings } from '@/components/common/SiteSettingsProvider'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { useMobileUI } from './MobileUIContext'

export function useModalDialogController(
  dialogRef: React.RefObject<HTMLDialogElement | null>,
  isOpen: boolean,
  onClose: () => void,
  contentRef?: React.RefObject<HTMLElement | null>,
) {
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (isOpen) {
      if (!dialog.open) {
        dialog.showModal()
      }
    } else if (dialog.open) {
      dialog.close()
    }
  }, [dialogRef, isOpen])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    const handleClose = () => onClose()
    const handleClick = (event: MouseEvent) => {
      if (contentRef?.current) {
        if (!contentRef.current.contains(event.target as Node)) {
          onClose()
        }
        return
      }
      if (!('closedBy' in HTMLDialogElement.prototype)) {
        if (event.target !== dialog) return
        const rect = dialog.getBoundingClientRect()
        const inside =
          rect.top <= event.clientY &&
          event.clientY <= rect.top + rect.height &&
          rect.left <= event.clientX &&
          event.clientX <= rect.left + rect.width
        if (!inside) onClose()
      }
    }

    dialog.addEventListener('close', handleClose)
    dialog.addEventListener('click', handleClick)
    return () => {
      dialog.removeEventListener('close', handleClose)
      dialog.removeEventListener('click', handleClick)
    }
  }, [dialogRef, contentRef, onClose])
}

export default function MobileBottomNav() {
  const pathname = usePathname()
  const router = useRouter()
  const settings = useSiteSettings()
  const { searchOpen, contactOpen, openDrawer, openSearch, openContact, closeAll } = useMobileUI()

  const searchDialogRef = useRef<HTMLDialogElement | null>(null)
  const searchSheetRef = useRef<HTMLDivElement | null>(null)
  const contactDialogRef = useRef<HTMLDialogElement | null>(null)
  const contactSheetRef = useRef<HTMLDivElement | null>(null)

  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState('ALL')
  const [type, setType] = useState('ALL')

  useModalDialogController(searchDialogRef, searchOpen, closeAll, searchSheetRef)
  useModalDialogController(contactDialogRef, contactOpen, closeAll, contactSheetRef)

  const isPropertyDetail =
    pathname.startsWith('/properties/') && pathname !== '/properties'

  const phoneHref = `tel:${settings.phone.replace(/[^+\d]/g, '')}`

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const params = new URLSearchParams()
    if (keyword.trim()) params.set('q', keyword.trim())
    if (status !== 'ALL') params.set('status', status)
    if (type !== 'ALL') params.set('type', type)
    closeAll()
    const query = params.toString()
    router.push(query ? `/properties?${query}` : '/properties')
  }

  return (
    <>
      {!isPropertyDetail && (
        <nav className="d-lg-none mobile-app-bottom-dock" aria-label="Mobile App Navigation">
          <div className="mobile-app-dock-grid">
            <Link href="/" className={`mobile-app-tab ${pathname === '/' ? 'is-active' : ''}`}>
              <i className="fa-solid fa-house" aria-hidden="true" />
              <span>Home</span>
            </Link>

            <Link
              href="/properties"
              className={`mobile-app-tab ${pathname.startsWith('/properties') ? 'is-active' : ''}`}
            >
              <i className="fa-solid fa-building" aria-hidden="true" />
              <span>Properties</span>
            </Link>

            <button
              type="button"
              className="mobile-app-tab-fab"
              onClick={openSearch}
              aria-label="Quick Search Properties"
              aria-expanded={searchOpen}
            >
              <span className="mobile-app-tab-fab__circle">
                <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
              </span>
              <span>Search</span>
            </button>

            <button
              type="button"
              className={`mobile-app-tab ${pathname === '/contact' || contactOpen ? 'is-active' : ''}`}
              onClick={openContact}
              aria-label="Quick Contact Options"
              aria-expanded={contactOpen}
            >
              <i className="fa-solid fa-phone-volume" aria-hidden="true" />
              <span>Contact</span>
            </button>

            <button
              type="button"
              className="mobile-app-tab"
              onClick={openDrawer}
              aria-label="Open Navigation Menu"
            >
              <i className="fa-solid fa-bars" aria-hidden="true" />
              <span>Menu</span>
            </button>
          </div>
        </nav>
      )}

      {/* Quick Search Bottom Sheet Dialog */}
      <dialog
        ref={searchDialogRef}
        className="mobile-app-dialog d-lg-none"
        aria-label="Search Properties"
        {...({ closedby: 'any' } as Record<string, string>)}
      >
        <div ref={searchSheetRef} className="mobile-app-sheet-panel">
          <div className="mobile-app-sheet-handle" />
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h5 className="mb-0 fw-bold">Find Property</h5>
            <button
              type="button"
              className="btn btn-sm btn-light rounded-circle"
              style={{ minWidth: 36, minHeight: 36 }}
              onClick={closeAll}
              aria-label="Close Search"
              autoFocus
            >
              <i className="fa-solid fa-xmark" />
            </button>
          </div>

          <form onSubmit={handleQuickSearch} className="d-flex flex-column gap-3">
            <div>
              <label className="form-label small fw-semibold mb-1">Location or Keyword</label>
              <input
                type="search"
                className="form-control"
                placeholder="e.g. Tangail, AAC Block, Residential Land..."
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
              />
            </div>

            <div className="row g-2">
              <div className="col-6">
                <label className="form-label small fw-semibold mb-1">Status</label>
                <select
                  className="form-select"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  <option value="ALL">All Status</option>
                  <option value="SALE">For Sale</option>
                  <option value="RENT">For Rent</option>
                </select>
              </div>
              <div className="col-6">
                <label className="form-label small fw-semibold mb-1">Type</label>
                <select
                  className="form-select"
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                >
                  <option value="ALL">All Types</option>
                  <option value="COMMERCIAL">Products, Hotel &amp; Clinic</option>
                  <option value="HOUSE">Housing Project</option>
                  <option value="LAND">Residential Land / Plot</option>
                  <option value="APARTMENT">Student Hostel / Room</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              className="btn w-100 fw-semibold text-white py-2"
              style={{ background: '#ff5a1f', borderRadius: 12, minHeight: 46 }}
            >
              <i className="fa-solid fa-magnifying-glass me-2" />
              Show Matching Properties
            </button>
          </form>
        </div>
      </dialog>

      {/* Quick Contact Bottom Sheet Dialog */}
      <dialog
        ref={contactDialogRef}
        className="mobile-app-dialog d-lg-none"
        aria-label="Contact Options"
        {...({ closedby: 'any' } as Record<string, string>)}
      >
        <div ref={contactSheetRef} className="mobile-app-sheet-panel">
          <div className="mobile-app-sheet-handle" />
          <div className="d-flex justify-content-between align-items-center mb-3">
            <div>
              <h5 className="mb-0 fw-bold">{settings.siteName}</h5>
              <small className="text-muted">Direct Advisory &amp; Support</small>
            </div>
            <button
              type="button"
              className="btn btn-sm btn-light rounded-circle"
              style={{ minWidth: 36, minHeight: 36 }}
              onClick={closeAll}
              aria-label="Close Contact Sheet"
              autoFocus
            >
              <i className="fa-solid fa-xmark" />
            </button>
          </div>

          <div className="row g-2 mb-3">
            <div className="col-6">
              <a
                href={phoneHref}
                className="btn w-100 text-white d-flex flex-column align-items-center py-3 rounded-3"
                style={{ background: '#0f2928' }}
              >
                <i className="fa-solid fa-phone mb-1 fs-5" />
                <span className="fw-semibold small">Call Now</span>
                <small style={{ fontSize: 11, opacity: 0.85 }}>{settings.phone}</small>
              </a>
            </div>
            <div className="col-6">
              <Link
                href="/contact"
                className="btn w-100 text-white d-flex flex-column align-items-center py-3 rounded-3"
                style={{ background: '#ff5a1f' }}
              >
                <i className="fa-solid fa-envelope-open-text mb-1 fs-5" />
                <span className="fw-semibold small">Send Inquiry</span>
                <small style={{ fontSize: 11, opacity: 0.9 }}>Message / Office Map</small>
              </Link>
            </div>
          </div>

          <div className="p-3 rounded-3 bg-light border d-flex flex-column gap-1 small">
            <div>
              <i className="fa-solid fa-location-dot me-2 text-danger" />
              {settings.address}
            </div>
            <div>
              <i className="fa-solid fa-envelope me-2 text-primary" />
              <a href={`mailto:${settings.email}`} className="text-dark text-decoration-none">
                {settings.email}
              </a>
            </div>
          </div>
        </div>
      </dialog>
    </>
  )
}
