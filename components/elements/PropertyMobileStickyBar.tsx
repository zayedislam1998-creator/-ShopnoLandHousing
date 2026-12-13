'use client'

import { useSiteSettings } from '@/components/common/SiteSettingsProvider'
import { OPEN_ORDER_MODAL_EVENT } from './PropertyOrderActions'

export default function PropertyMobileStickyBar({
  priceText,
  actionLabel = 'Order / Book',
}: {
  priceText: string
  actionLabel?: string
}) {
  const settings = useSiteSettings()
  const phoneHref = `tel:${settings.phone.replace(/[^+\d]/g, '')}`

  const handleAction = () => {
    window.dispatchEvent(new CustomEvent(OPEN_ORDER_MODAL_EVENT))
    const el = document.getElementById('property-order-actions')
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }
  }

  return (
    <div className="d-lg-none mobile-property-sticky-bar">
      <div className="d-flex align-items-center justify-content-between gap-2">
        <div style={{ minWidth: 0 }}>
          <div className="text-muted" style={{ fontSize: 10, lineHeight: 1.1 }}>
            Asking Price
          </div>
          <div
            className="fw-bold text-dark text-truncate"
            style={{ fontSize: 15, lineHeight: 1.25 }}
          >
            {priceText}
          </div>
        </div>

        <div className="d-flex align-items-center gap-2 flex-shrink-0">
          <a
            href={phoneHref}
            className="btn btn-sm fw-semibold text-white px-3"
            style={{ background: '#0f2928', borderRadius: 10, minHeight: 40, display: 'inline-flex', alignItems: 'center' }}
          >
            <i className="fa-solid fa-phone me-1" />
            Call
          </a>
          <button
            type="button"
            onClick={handleAction}
            className="btn btn-sm fw-semibold text-white px-3"
            style={{ background: '#ff5a1f', borderRadius: 10, minHeight: 40 }}
          >
            {actionLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
