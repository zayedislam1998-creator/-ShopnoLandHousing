'use client'

import { notifyAdminNotificationsUpdated } from '@/components/common/ContentUpdateListener'
import { useSiteSettings } from '@/components/common/SiteSettingsProvider'
import type { ListingFlowConfig } from '@/lib/listing-flow'
import { Calendar, CheckCircle2, MessageSquare, Minus, Phone, Plus, ShieldCheck, ShoppingBag } from 'lucide-react'
import { useSession } from 'next-auth/react'
import Link from 'next/link'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Modal } from 'react-bootstrap'

export const OPEN_ORDER_MODAL_EVENT = 'shopno:open-order-modal'

type ModalMode = 'order' | 'inquiry'

type PropertyOrderActionsProps = {
  propertyId: string
  title: string
  sku?: string | null
  coverImage: string
  priceMin: number
  priceLabel: string
  priceUnit?: string | null
  stockQuantity?: number | null
  availabilityLabel?: string | null
  flow: ListingFlowConfig
}

export default function PropertyOrderActions({
  propertyId,
  title,
  sku,
  coverImage,
  priceMin,
  priceLabel,
  priceUnit,
  stockQuantity,
  availabilityLabel,
  flow,
}: PropertyOrderActionsProps) {
  const { data: session } = useSession()
  const settings = useSiteSettings()
  const [quantity, setQuantity] = useState(1)
  const [modalOpen, setModalOpen] = useState(false)
  const [modalMode, setModalMode] = useState<ModalMode>('order')

  const [name, setName] = useState<string | null>(null)
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState<string | null>(null)
  const [address, setAddress] = useState('')
  const [preferredDate, setPreferredDate] = useState('')
  const [note, setNote] = useState('')

  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submittedRef, setSubmittedRef] = useState<string | null>(null)

  const resolvedName = name ?? session?.user?.name ?? ''
  const resolvedEmail = email ?? session?.user?.email ?? ''

  useEffect(() => {
    const handleOpenOrder = () => {
      setSubmittedRef(null)
      setError(null)
      setModalMode(flow.isUnavailable ? 'inquiry' : 'order')
      setModalOpen(true)
    }
    window.addEventListener(OPEN_ORDER_MODAL_EVENT, handleOpenOrder)
    return () => window.removeEventListener(OPEN_ORDER_MODAL_EVENT, handleOpenOrder)
  }, [flow.isUnavailable])

  const maxQuantity = typeof stockQuantity === 'number' && stockQuantity > 0 ? stockQuantity : 999
  const currencySign = settings.currencySign ?? '৳'
  const phoneHref = `tel:${settings.phone.replace(/[^+\d]/g, '')}`

  const estimatedTotal = useMemo(() => {
    if (!flow.showsQuantity || priceMin <= 0) return null
    return `${currencySign} ${(priceMin * quantity).toLocaleString('en-US')}`
  }, [currencySign, flow.showsQuantity, priceMin, quantity])

  const openModal = (mode: ModalMode) => {
    setSubmittedRef(null)
    setError(null)
    setModalMode(mode)
    setModalOpen(true)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (submitting) return
    setError(null)

    const trimmedName = resolvedName.trim()
    const trimmedPhone = phone.trim()
    const trimmedAddress = address.trim()
    const trimmedNote = note.trim()

    if (!trimmedName || !trimmedPhone) {
      setError('Please enter your name and phone number.')
      return
    }

    if (modalMode === 'order' && flow.showsQuantity && !trimmedAddress) {
      setError('Please enter a delivery address.')
      return
    }

    if (modalMode === 'inquiry' && !trimmedNote && !preferredDate) {
      setError('Please write your question or pick a preferred visit date.')
      return
    }

    const skuPart = sku ? ` (${sku})` : ''
    let subject = ''
    const messageLines: string[] = []

    if (modalMode === 'order') {
      if (flow.kind === 'product') {
        subject = `Order [COD]: ${title}${skuPart} ×${quantity}`
        messageLines.push(`Type: Product Order (${flow.paymentTitle})`)
        messageLines.push(`Quantity: ${quantity}${priceUnit ? ` ${priceUnit}` : ''}`)
        messageLines.push(`Unit Price: ${priceLabel}`)
        if (estimatedTotal) messageLines.push(`Estimated Total: ${estimatedTotal}`)
        if (trimmedAddress) messageLines.push(`Delivery Address: ${trimmedAddress}`)
      } else {
        subject = `Booking [${flow.kind.toUpperCase()}]: ${title}${skuPart}`
        messageLines.push(`Type: ${flow.modalTitle}`)
        messageLines.push(`Payment Method: ${flow.paymentTitle}`)
        messageLines.push(`Listed Price: ${priceLabel}`)
        if (preferredDate) messageLines.push(`Preferred Date: ${preferredDate}`)
        if (trimmedAddress) messageLines.push(`Address: ${trimmedAddress}`)
      }
      if (trimmedNote) messageLines.push(`Customer Note: ${trimmedNote}`)
    } else {
      subject = `${flow.secondaryModalTitle}: ${title}${skuPart}`
      if (preferredDate) messageLines.push(`Preferred Date: ${preferredDate}`)
      if (trimmedNote) messageLines.push(trimmedNote)
    }

    setSubmitting(true)
    try {
      const response = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: trimmedName,
          phone: trimmedPhone,
          email: resolvedEmail.trim() || undefined,
          subject,
          message: messageLines.join('\n'),
          propertyId,
        }),
      })
      const data = await response.json()
      if (!response.ok) {
        setError(data?.error || 'Could not submit request. Please try again.')
        return
      }
      const refId = typeof data?.inquiry?.id === 'string' ? data.inquiry.id.slice(-8).toUpperCase() : 'CONFIRMED'
      notifyAdminNotificationsUpdated()
      setSubmittedRef(refId)
      setNote('')
    } catch {
      setError('Network error while submitting request.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div id="property-order-actions" className="mt-4 pt-3 border-top">
      {flow.showsQuantity && !flow.isUnavailable ? (
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3">
          <div className="d-flex align-items-center gap-3">
            <span className="small fw-semibold text-dark">Quantity</span>
            <div className="input-group input-group-sm" style={{ width: 124 }}>
              <button
                type="button"
                className="btn btn-outline-secondary d-inline-flex align-items-center justify-content-center"
                aria-label="Decrease quantity"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1}
              >
                <Minus size={14} />
              </button>
              <input
                type="number"
                className="form-control text-center fw-semibold bg-white"
                value={quantity}
                min={1}
                max={maxQuantity}
                aria-label="Quantity"
                onChange={(e) => {
                  const val = Number.parseInt(e.target.value, 10)
                  if (Number.isFinite(val)) setQuantity(Math.min(maxQuantity, Math.max(1, val)))
                }}
              />
              <button
                type="button"
                className="btn btn-outline-secondary d-inline-flex align-items-center justify-content-center"
                aria-label="Increase quantity"
                onClick={() => setQuantity((q) => Math.min(maxQuantity, q + 1))}
                disabled={quantity >= maxQuantity}
              >
                <Plus size={14} />
              </button>
            </div>
          </div>
          {availabilityLabel && (
            <span className="badge bg-success-subtle text-success border border-success-subtle px-2 py-1">
              {availabilityLabel}
            </span>
          )}
        </div>
      ) : null}

      <div className="d-flex flex-column flex-sm-row gap-2">
        {!flow.isUnavailable ? (
          <button
            type="button"
            className="btn btn-primary btn-lg fw-semibold flex-grow-1 d-inline-flex align-items-center justify-content-center gap-2"
            onClick={() => openModal('order')}
          >
            <ShoppingBag size={18} />
            <span>{flow.primaryLabel}</span>
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-secondary btn-lg fw-semibold flex-grow-1"
            disabled
          >
            {flow.unavailableLabel || 'Currently Unavailable'}
          </button>
        )}

        <button
          type="button"
          className="btn btn-outline-dark btn-lg fw-semibold d-inline-flex align-items-center justify-content-center gap-2"
          onClick={() => openModal('inquiry')}
        >
          {flow.kind === 'rent' || flow.kind === 'property' ? <Calendar size={17} /> : <MessageSquare size={17} />}
          <span>{flow.isUnavailable ? 'Ask About Similar Options' : flow.secondaryLabel}</span>
        </button>
      </div>

      <div className="mt-3 p-2 px-3 rounded-3 bg-light border d-flex flex-wrap align-items-center justify-content-between gap-2 small text-muted">
        <span className="d-inline-flex align-items-center gap-1 text-dark fw-medium">
          <ShieldCheck size={16} className="text-success flex-shrink-0" />
          {flow.paymentTitle}
        </span>
        <a href={phoneHref} className="text-decoration-none text-dark fw-semibold d-inline-flex align-items-center gap-1">
          <Phone size={13} />
          <span>{settings.phone}</span>
        </a>
      </div>

      <Modal show={modalOpen} onHide={() => setModalOpen(false)} centered size="lg">
        <Modal.Header closeButton className="border-bottom">
          <Modal.Title className="h5 fw-bold mb-0">
            {submittedRef
              ? flow.successTitle
              : modalMode === 'order'
                ? flow.modalTitle
                : flow.secondaryModalTitle}
          </Modal.Title>
        </Modal.Header>

        <Modal.Body className="p-3 p-md-4">
          {submittedRef ? (
            <div className="text-center py-3">
              <CheckCircle2 size={48} className="text-success mb-3" />
              <h3 className="h5 fw-bold text-dark mb-1">
                {modalMode === 'order' ? flow.successTitle : 'Request Sent Successfully!'}
              </h3>
              <p className="text-muted small mb-3">
                Reference ID: <strong className="text-dark">#{submittedRef}</strong> · Payment:{' '}
                <strong className="text-dark">{flow.paymentTitle}</strong>
              </p>
              <div className="p-3 rounded-3 bg-light border text-start small mb-4 mx-auto" style={{ maxWidth: 460 }}>
                <div className="fw-semibold text-dark">{title}</div>
                {flow.showsQuantity && modalMode === 'order' ? (
                  <div className="text-muted mt-1">
                    Quantity: {quantity} {priceUnit || ''} · Price: {estimatedTotal || priceLabel}
                  </div>
                ) : (
                  <div className="text-muted mt-1">Price: {priceLabel}</div>
                )}
                <div className="text-muted mt-1">
                  আমাদের প্রতিনিধি শীঘ্রই <strong>{phone}</strong> নম্বরে যোগাযোগ করে কনফার্ম করবেন।
                </div>
              </div>
              <div className="d-flex flex-wrap justify-content-center gap-2">
                {session?.user ? (
                  <Link href="/account?tab=inquiries" className="btn btn-primary fw-semibold" onClick={() => setModalOpen(false)}>
                    View My Requests
                  </Link>
                ) : null}
                <button type="button" className="btn btn-outline-secondary fw-semibold" onClick={() => setModalOpen(false)}>
                  Continue Browsing
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="p-3 rounded-3 bg-light border mb-3 d-flex align-items-center gap-3">
                <img
                  src={coverImage}
                  alt={title}
                  width={68}
                  height={68}
                  className="rounded border bg-white flex-shrink-0"
                  style={{ objectFit: 'contain' }}
                />
                <div className="flex-grow-1" style={{ minWidth: 0 }}>
                  <div className="fw-bold text-dark text-truncate">{title}</div>
                  {sku && <div className="small text-muted">SKU: {sku}</div>}
                  <div className="small text-primary fw-semibold mt-1">
                    {flow.showsQuantity && modalMode === 'order'
                      ? `${priceLabel} × ${quantity}${estimatedTotal ? ` = ${estimatedTotal}` : ''}`
                      : priceLabel}
                  </div>
                </div>
                {flow.showsQuantity && modalMode === 'order' ? (
                  <div className="input-group input-group-sm flex-shrink-0" style={{ width: 108 }}>
                    <button
                      type="button"
                      className="btn btn-outline-secondary px-2"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      disabled={quantity <= 1}
                    >
                      -
                    </button>
                    <input
                      type="number"
                      className="form-control text-center fw-semibold px-1 bg-white"
                      value={quantity}
                      min={1}
                      max={maxQuantity}
                      onChange={(e) => {
                        const val = Number.parseInt(e.target.value, 10)
                        if (Number.isFinite(val)) setQuantity(Math.min(maxQuantity, Math.max(1, val)))
                      }}
                    />
                    <button
                      type="button"
                      className="btn btn-outline-secondary px-2"
                      onClick={() => setQuantity((q) => Math.min(maxQuantity, q + 1))}
                      disabled={quantity >= maxQuantity}
                    >
                      +
                    </button>
                  </div>
                ) : null}
              </div>

              {modalMode === 'order' ? (
                <div className="p-3 rounded-3 border border-success bg-success-subtle mb-3">
                  <div className="d-flex align-items-center justify-content-between gap-2 mb-1">
                    <div className="d-flex align-items-center gap-2 fw-semibold text-dark">
                      <span
                        className="d-inline-flex align-items-center justify-content-center rounded-circle border border-success bg-white"
                        style={{ width: 18, height: 18 }}
                      >
                        <span className="rounded-circle bg-success" style={{ width: 10, height: 10 }} />
                      </span>
                      <span>Payment Method: {flow.paymentTitle}</span>
                    </div>
                    <span className="badge text-bg-success">Default</span>
                  </div>
                  <p className="small text-dark-emphasis mb-0">{flow.paymentSubtitle}</p>
                </div>
              ) : null}

              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label small fw-semibold text-dark">Full Name *</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="আপনার নাম"
                    value={resolvedName}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label small fw-semibold text-dark">Phone Number *</label>
                  <input
                    type="tel"
                    className="form-control"
                    placeholder="01XXXXXXXXX"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                  />
                </div>

                {modalMode === 'order' && flow.showsQuantity ? (
                  <div className="col-12">
                    <label className="form-label small fw-semibold text-dark">Delivery Address *</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="বাড়ি/রোড নং, এলাকা, জেলা"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      required
                    />
                  </div>
                ) : null}

                {modalMode === 'order' && !flow.showsQuantity ? (
                  <>
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold text-dark">
                        {flow.kind === 'rent' ? 'Preferred Move-in / Visit Date' : 'Preferred Visit / Meeting Date'}
                      </label>
                      <input
                        type="date"
                        className="form-control"
                        value={preferredDate}
                        onChange={(e) => setPreferredDate(e.target.value)}
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold text-dark">Your Address (Optional)</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="আপনার বর্তমান ঠিকানা"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                      />
                    </div>
                  </>
                ) : null}

                {modalMode === 'inquiry' && (flow.kind === 'rent' || flow.kind === 'property') ? (
                  <div className="col-12">
                    <label className="form-label small fw-semibold text-dark">Preferred Visit Date (Optional)</label>
                    <input
                      type="date"
                      className="form-control"
                      value={preferredDate}
                      onChange={(e) => setPreferredDate(e.target.value)}
                    />
                  </div>
                ) : null}

                <div className="col-12">
                  <label className="form-label small fw-semibold text-dark">
                    {modalMode === 'order' ? 'Order / Booking Note (Optional)' : 'Your Question / Message *'}
                  </label>
                  <textarea
                    rows={modalMode === 'order' ? 2 : 3}
                    className="form-control"
                    placeholder={
                      modalMode === 'order'
                        ? 'কোনো বিশেষ নির্দেশনা বা সময় জানাতে চাইলে লিখুন (ঐচ্ছিক)'
                        : 'আপনার প্রশ্ন বা ভিজিটের সময় লিখুন...'
                    }
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    required={modalMode === 'inquiry'}
                  />
                </div>
              </div>

              {error ? <div className="alert alert-danger py-2 px-3 small mt-3 mb-0">{error}</div> : null}

              <div className="d-flex justify-content-end gap-2 mt-4">
                <button
                  type="button"
                  className="btn btn-light border"
                  onClick={() => setModalOpen(false)}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary px-4 fw-semibold" disabled={submitting}>
                  {submitting
                    ? 'Submitting...'
                    : modalMode === 'order'
                      ? flow.submitLabel
                      : 'Send Request'}
                </button>
              </div>
            </form>
          )}
        </Modal.Body>
      </Modal>
    </div>
  )
}
