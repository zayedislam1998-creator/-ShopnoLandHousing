'use client'

import { notifyAdminNotificationsUpdated } from '@/components/common/ContentUpdateListener'
import { useSession } from 'next-auth/react'
import { useId, useState } from 'react'

type InquiryFormProps = {
  propertyId?: string
  subject?: string
  buttonClassName?: string
  buttonText?: string
  variant?: 'default' | 'product'
}

export default function InquiryForm({
  propertyId,
  subject,
  buttonClassName = 'theme-btn1',
  buttonText = 'Send Now',
  variant = 'default',
}: InquiryFormProps) {
  const { data: session } = useSession()
  const formId = useId()
  const [firstNameInput, setFirstName] = useState<string | null>(null)
  const [lastNameInput, setLastName] = useState<string | null>(null)
  const [emailInput, setEmail] = useState<string | null>(null)
  const [phone, setPhone] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [contactChannel, setContactChannel] = useState('Phone Call')
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const parts = (session?.user?.name ?? '').trim().split(/\s+/)
  const firstName = firstNameInput ?? parts[0] ?? ''
  const lastName = lastNameInput ?? parts.slice(1).join(' ')
  const email = emailInput ?? session?.user?.email ?? ''

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFeedback(null)
    setSubmitting(true)

    try {
      const fullName = `${firstName} ${lastName}`.trim() || 'Website Visitor'
      const bodyMessage =
        variant === 'product'
          ? `Request Method: Direct Contact Request\nQuantity / Units: ${quantity || '1'}\nPreferred Contact: ${contactChannel}\n\n${message.trim()}`
          : message.trim()

      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: fullName,
          email: email.trim() || null,
          phone: phone.trim(),
          subject: subject || 'Website Contact Inquiry',
          message: bodyMessage,
          propertyId: propertyId || null,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Could not send message')

      notifyAdminNotificationsUpdated()
      setFeedback({ type: 'success', text: 'Thank you! Your request has been received. Our team will contact you shortly.' })
      setFirstName('')
      setLastName('')
      setEmail('')
      setPhone('')
      setQuantity('1')
      setMessage('')
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Something went wrong. Please try again.',
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="product-inquiry-form">
      {variant === 'product' && (
        <div className="mb-3 p-2 rounded-3 border bg-light-subtle d-flex align-items-center justify-content-between gap-2">
          <div>
            <div className="fw-semibold text-dark" style={{ fontSize: 13 }}>
              Payment / Order Method
            </div>
            <div className="text-muted" style={{ fontSize: 12 }}>
              Direct Contact Request (No online payment needed)
            </div>
          </div>
          <span className="badge rounded-pill text-bg-success">Active</span>
        </div>
      )}

      <div className="row g-2">
        <div className="col-sm-6">
          <div className="input-area">
            <label htmlFor={`${formId}-first`}>First Name *</label>
            <input
              id={`${formId}-first`}
              type="text"
              placeholder="Enter first name"
              required
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
            />
          </div>
        </div>
        <div className="col-sm-6">
          <div className="input-area">
            <label htmlFor={`${formId}-last`}>Last Name</label>
            <input
              id={`${formId}-last`}
              type="text"
              placeholder="Enter last name"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
            />
          </div>
        </div>
        <div className="col-sm-6">
          <div className="input-area">
            <label htmlFor={`${formId}-phone`}>Phone Number *</label>
            <input
              id={`${formId}-phone`}
              type="tel"
              placeholder="01XXX-XXXXXX"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
        </div>
        <div className="col-sm-6">
          <div className="input-area">
            <label htmlFor={`${formId}-email`}>Email Address</label>
            <input
              id={`${formId}-email`}
              type="email"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
        </div>

        {variant === 'product' && (
          <>
            <div className="col-sm-5">
              <div className="input-area">
                <label htmlFor={`${formId}-qty`}>Quantity / Units</label>
                <input
                  id={`${formId}-qty`}
                  type="number"
                  min={1}
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                />
              </div>
            </div>
            <div className="col-sm-7">
              <div className="input-area">
                <label htmlFor={`${formId}-channel`}>Preferred Contact</label>
                <select
                  id={`${formId}-channel`}
                  value={contactChannel}
                  onChange={(e) => setContactChannel(e.target.value)}
                >
                  <option value="Phone Call">Phone Call</option>
                  <option value="WhatsApp">WhatsApp</option>
                  <option value="Email">Email</option>
                </select>
              </div>
            </div>
          </>
        )}

        <div className="col-12">
          <div className="input-area">
            <label htmlFor={`${formId}-msg`}>
              {variant === 'product' ? 'Order Note / Message *' : 'Your Message *'}
            </label>
            <textarea
              id={`${formId}-msg`}
              placeholder={
                variant === 'product'
                  ? 'Write your requirement, size, delivery location, or question...'
                  : 'Write your message...'
              }
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
          </div>
        </div>

        {feedback && (
          <div className="col-12 mb-2">
            <div className={`alert ${feedback.type === 'success' ? 'alert-success' : 'alert-danger'} py-2 mb-0 small`}>
              {feedback.text}
            </div>
          </div>
        )}

        <div className="col-12">
          <div className="input-area mb-0">
            <button type="submit" className={buttonClassName} disabled={submitting}>
              {submitting ? 'Sending...' : buttonText}{' '}
              <span className="arrow1">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width={20} height={20} fill="currentColor">
                  <path d="M12 13H4V11H12V4L20 12L12 20V13Z" />
                </svg>
              </span>
              <span className="arrow2">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width={20} height={20} fill="currentColor">
                  <path d="M12 13H4V11H12V4L20 12L12 20V13Z" />
                </svg>
              </span>
            </button>
          </div>
        </div>
      </div>
    </form>
  )
}
