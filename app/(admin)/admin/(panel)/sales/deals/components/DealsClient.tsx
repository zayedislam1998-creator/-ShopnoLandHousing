'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Badge, Button, Card, CardBody, CardHeader, Col, Form, Modal, Row, Spinner } from 'react-bootstrap'
import { toast } from 'react-toastify'
import AdminPagination from '@admin/components/AdminPagination'
import { useAdminSettings } from '@admin/context/useAdminSettings'
import IconifyIcon from '@admin/components/wrappers/IconifyIcon'

type CommissionRow = {
  id: string
  level: number
  qualifyingBase: number
  calculatedAmount: number
  adjustmentAmount: number
  netAmount: number
  status: 'PENDING' | 'APPROVED' | 'PAID' | 'VOIDED'
  notes: string | null
  beneficiary: { id: string; firstName: string; lastName: string; email: string; referralCode: string | null }
  payout: { id: string; receiptNumber: string; paidAt: string } | null
}

type DealRow = {
  id: string
  dealNumber: string
  dealAmount: number
  companyIncome: number
  confirmedReceiptAmount: number
  refundedAmount: number
  status: 'DRAFT' | 'CONFIRMED' | 'CLOSED' | 'CANCELLED'
  property: { id: string; title: string; slug: string; city: string; priceMin: number } | null
  buyerUser: { id: string; firstName: string; lastName: string; email: string; referralCode: string | null } | null
  buyerName: string | null
  closingAgent: { id: string; name: string; designation: string } | null
  referrerUser: { id: string; firstName: string; lastName: string; email: string; referralCode: string | null } | null
  program: { id: string; name: string; basis: string; maxDepth: number } | null
  commissions: CommissionRow[]
  createdAt: string
}

type DealOptions = {
  properties: Array<{ id: string; title: string; city: string; priceMin: number }>
  users: Array<{ id: string; firstName: string; lastName: string; email: string; role: string; referralCode: string | null }>
  agents: Array<{ id: string; name: string; designation: string }>
  programs: Array<{ id: string; name: string; basis: string; maxDepth: number; isDefault: boolean }>
  inquiries: Array<{
    id: string
    name: string
    propertyId: string | null
    userId: string | null
    referredByUserId: string | null
    referralCode?: string | null
    property: { title: string; priceMin: number } | null
  }>
}

export default function DealsClient({ initial }: {initial: { items: DealRow[]; options: DealOptions; stats: { totalDeals:number; confirmedDeals:number; totalDealAmount:number; totalReceipts:number; totalCommissions:number } }}) {
  const { currencySign } = useAdminSettings()
  const [deals, setDeals] = useState<DealRow[]>(initial.items)
  const [stats, setStats] = useState(initial.stats)
  const [options, setOptions] = useState<DealOptions>(initial.options)
  const [loading, setLoading] = useState(false)
  const [dealPage, setDealPage] = useState(1)
  const DEAL_PAGE_SIZE = 12
  const safeDealPage = Math.min(dealPage, Math.max(1, Math.ceil(deals.length / DEAL_PAGE_SIZE)))
  const paginatedDeals = deals.slice((safeDealPage - 1) * DEAL_PAGE_SIZE, safeDealPage * DEAL_PAGE_SIZE)

  const [showNewModal, setShowNewModal] = useState(false)
  const [creating, setCreating] = useState(false)
  const [sourceInquiryId, setSourceInquiryId] = useState('')
  const [propertyId, setPropertyId] = useState('')
  const [buyerUserId, setBuyerUserId] = useState('')
  const [buyerName, setBuyerName] = useState('')
  const [closingAgentId, setClosingAgentId] = useState('')
  const [referrerUserId, setReferrerUserId] = useState('')
  const [programId, setProgramId] = useState(initial.options.programs[0]?.id || '')
  const [dealAmount, setDealAmount] = useState('0')
  const [bookingAmount, setBookingAmount] = useState('0')
  const [confirmedReceiptAmount, setConfirmedReceiptAmount] = useState('0')

  const [busyId, setBusyId] = useState<string | null>(null)
  const [expandedDealId, setExpandedDealId] = useState<string | null>(null)

  const load = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/deals')
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to load deals')
      setDeals(data.items ?? [])
      if (data.stats) setStats(data.stats)
      if (data.options) {
        setOptions(data.options)
        const defProg = data.options.programs?.find((p: { isDefault: boolean }) => p.isDefault) || data.options.programs?.[0]
        if (defProg) setProgramId((prev) => prev || defProg.id)
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load deals')
    } finally {
      setLoading(false)
    }
  }

  const handleInquiryPick = (inqId: string) => {
    setSourceInquiryId(inqId)
    const inq = options.inquiries.find((i) => i.id === inqId)
    if (!inq) return
    if (inq.propertyId) setPropertyId(inq.propertyId)
    if (inq.userId) setBuyerUserId(inq.userId)
    setBuyerName(inq.name)
    if (inq.referredByUserId) setReferrerUserId(inq.referredByUserId)
    if (inq.property?.priceMin) setDealAmount(String(inq.property.priceMin))
  }

  const handleCreateDeal = async (e: React.FormEvent) => {
    e.preventDefault()
    setCreating(true)
    try {
      const res = await fetch('/api/admin/deals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceInquiryId: sourceInquiryId || null,
          propertyId: propertyId || null,
          buyerUserId: buyerUserId || null,
          buyerName: buyerName || null,
          closingAgentId: closingAgentId || null,
          referrerUserId: referrerUserId || null,
          programId: programId || null,
          dealAmount: Number(dealAmount) || 0,
          bookingAmount: Number(bookingAmount),
          confirmedReceiptAmount: Number(confirmedReceiptAmount) || 0,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Could not create deal')
      toast.success(`Deal ${data.item.dealNumber} created`)
      setShowNewModal(false)
      setSourceInquiryId('')
      setBuyerName('')
      setConfirmedReceiptAmount('0')
      await load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create deal')
    } finally {
      setCreating(false)
    }
  }

  const handleConfirmAndCalc = async (deal: DealRow) => {
    const promptVal = window.prompt(
      `Enter verified company income (BDT) ${deal.dealNumber}:`,
      String(deal.confirmedReceiptAmount || deal.companyIncome || 0),
    )
    if (promptVal === null) return
    const amount = Math.round(Number(promptVal) || 0)
    setBusyId(deal.id)
    try {
      const res = await fetch(`/api/admin/deals/${deal.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'CONFIRM_AND_CALCULATE',
          confirmedReceiptAmount: amount,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Calculation failed')
      toast.success('Deal confirmed.')
      setExpandedDealId(deal.id)
      await load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to calculate commissions')
    } finally {
      setBusyId(null)
    }
  }

  const handleApproveCommissions = async (deal: DealRow) => {
    setBusyId(deal.id)
    try {
      const res = await fetch(`/api/admin/deals/${deal.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'APPROVE_COMMISSIONS' }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Approval failed')
      toast.success('Commissions approved and queued for Finance Payout!')
      await load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Approval failed')
    } finally {
      setBusyId(null)
    }
  }

  const handleRefund = async (deal: DealRow) => {
    const remaining = Math.max(0, deal.confirmedReceiptAmount - deal.refundedAmount)
    const val = window.prompt(`Record Refund Amount (৳, max ৳${remaining}) for ${deal.dealNumber}:`, '0')
    if (val === null) return
    const refundAmount = Math.round(Number(val) || 0)
    if (refundAmount <= 0) return
    setBusyId(deal.id)
    try {
      const res = await fetch(`/api/admin/deals/${deal.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'RECORD_REFUND', refundAmount, expectedRefundedAmount: deal.refundedAmount, eventId: crypto.randomUUID() }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Refund failed')
      toast.success('Refund & commission adjustment recorded.')
      setExpandedDealId(deal.id)
      await load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Refund failed')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <>
      <Row className="g-3 mb-3">
        {[
          { label: 'Total Deals', value: stats.totalDeals, color: 'primary', icon: 'ri:shake-hands-line' },
          { label: 'Confirmed / Closed', value: stats.confirmedDeals, color: 'success', icon: 'ri:checkbox-circle-line' },
          { label: 'Verified Net Receipts', value: `${currencySign}${stats.totalReceipts.toLocaleString('en-US')}`, color: 'info', icon: 'ri:money-dollar-circle-line' },
          { label: 'Net Commissions', value: `${currencySign}${stats.totalCommissions.toLocaleString('en-US')}`, color: 'warning', icon: 'ri:hand-coin-line' },
        ].map((s) => (
          <Col key={s.label} sm={6} xl={3}>
            <Card className="mb-0">
              <CardBody className="d-flex justify-content-between align-items-center py-3">
                <div>
                  <div className="text-muted fs-13">{s.label}</div>
                  <h3 className="mb-0 mt-1">{s.value}</h3>
                </div>
                <div className={`avatar-md rounded bg-${s.color}-subtle text-${s.color} d-flex align-items-center justify-content-center`}>
                  <IconifyIcon icon={s.icon} width={24} height={24} />
                </div>
              </CardBody>
            </Card>
          </Col>
        ))}
      </Row>

      <Card>
        <CardHeader className="d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div>
            <h5 className="mb-0">Sales Deals &amp; Commission Triggers</h5>
            <small className="text-muted">
              Record a verified receipt on a deal to calculate multi-level commissions, then approve for Finance Payout.
            </small>
          </div>
          <div className="d-flex gap-2">
            <Link href="/admin/sales/commissions" className="btn btn-sm btn-outline-secondary">
              Commission Rules
            </Link>
            <Button size="sm" onClick={() => setShowNewModal(true)}>
              <IconifyIcon icon="ri:add-line" className="me-1" />
              New Deal
            </Button>
          </div>
        </CardHeader>
        <CardBody className="p-0">
          {loading ? (
            <div className="text-center py-5">
              <Spinner animation="border" variant="primary" />
            </div>
          ) : deals.length === 0 ? (
            <div className="text-center py-5 text-muted">
              No sales deals recorded yet (0 baseline). Click &ldquo;New Deal&rdquo; to convert an inquiry or create your first deal.
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead className="bg-light-subtle">
                  <tr>
                    <th>Deal #</th>
                    <th>Property &amp; Buyer</th>
                    <th>Direct Referrer (L1)</th>
                    <th>Deal Value</th>
                    <th>Verified Income</th>
                    <th>Commissions</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedDeals.map((d) => {
                    const netCommission = d.commissions
                      .filter((c) => c.status !== 'VOIDED')
                      .reduce((s, c) => s + c.netAmount, 0)
                    const hasPending = d.commissions.some((c) => c.status === 'PENDING')
                    const netReceipt = Math.max(0, d.confirmedReceiptAmount - d.refundedAmount)

                    return (
                      <>
                        <tr key={d.id}>
                          <td className="fw-semibold">{d.dealNumber}</td>
                          <td>
                            <div className="fw-medium">{d.property?.title || 'Custom Deal'}</div>
                            <div className="text-muted fs-12">
                              Buyer: {d.buyerUser ? `${d.buyerUser.firstName} ${d.buyerUser.lastName}` : d.buyerName || '—'}
                            </div>
                          </td>
                          <td>
                            {d.referrerUser ? (
                              <>
                                <div>{d.referrerUser.firstName} {d.referrerUser.lastName}</div>
                                <code className="fs-11">{d.referrerUser.referralCode}</code>
                              </>
                            ) : (
                              <span className="text-muted">None</span>
                            )}
                          </td>
                          <td>{currencySign}{d.dealAmount.toLocaleString('en-US')}</td>
                          <td>
                            <div className="fw-semibold">{currencySign}{netReceipt.toLocaleString('en-US')}</div>
                            {d.refundedAmount > 0 ? (
                              <small className="text-danger">Refunded: {currencySign}{d.refundedAmount.toLocaleString('en-US')}</small>
                            ) : null}
                          </td>
                          <td>
                            <Button
                              size="sm"
                              variant="link"
                              className="p-0 fw-semibold"
                              onClick={() => setExpandedDealId(expandedDealId === d.id ? null : d.id)}
                            >
                              {currencySign}{netCommission.toLocaleString('en-US')} ({d.commissions.length} tiers)
                            </Button>
                          </td>
                          <td>
                            <Badge
                              bg={
                                d.status === 'CLOSED'
                                  ? 'success'
                                  : d.status === 'CONFIRMED'
                                    ? 'primary'
                                    : d.status === 'CANCELLED'
                                      ? 'danger'
                                      : 'secondary'
                              }
                            >
                              {d.status}
                            </Badge>
                          </td>
                          <td>
                            <div className="d-flex flex-wrap gap-1">
                              {d.status === 'DRAFT' ? (
                                <Button
                                  size="sm"
                                  variant="primary"
                                  disabled={busyId === d.id}
                                  onClick={() => handleConfirmAndCalc(d)}
                                >
                                  Confirm &amp; Calculate
                                </Button>
                              ) : null}
                              {(hasPending || d.status==='CONFIRMED') ? (
                                <Button
                                  size="sm"
                                  variant="success"
                                  disabled={busyId === d.id}
                                  onClick={() => handleApproveCommissions(d)}
                                >
                                  Approve Payouts
                                </Button>
                              ) : null}
                              {d.confirmedReceiptAmount > d.refundedAmount && (d.status === 'CONFIRMED' || d.status === 'CLOSED') ? (
                                <Button
                                  size="sm"
                                  variant="outline-danger"
                                  disabled={busyId === d.id}
                                  onClick={() => handleRefund(d)}
                                >
                                  Refund
                                </Button>
                              ) : null}
                            </div>
                          </td>
                        </tr>
                        {expandedDealId === d.id ? (
                          <tr key={`${d.id}-breakdown`} className="bg-light-subtle">
                            <td colSpan={8} className="p-3">
                              <div className="fw-semibold mb-2">
                                Commission Tier Breakdown ({d.program?.name || 'Program'})
                              </div>
                              {d.commissions.length === 0 ? (
                                <div className="text-muted small">
                                  No commission entries calculated yet (confirm receipt or check qualifying thresholds).
                                </div>
                              ) : (
                                <table className="table table-sm table-bordered bg-white mb-0">
                                  <thead>
                                    <tr>
                                      <th>Level</th>
                                      <th>Beneficiary</th>
                                      <th>Base</th>
                                      <th>Calculated</th>
                                      <th>Adjustment</th>
                                      <th>Net Payable</th>
                                      <th>Status</th>
                                      <th>Payout Receipt</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {d.commissions.map((c) => (
                                      <tr key={c.id}>
                                        <td>Level {c.level}</td>
                                        <td>
                                          {c.beneficiary.firstName} {c.beneficiary.lastName}{' '}
                                          <code className="fs-11">{c.beneficiary.referralCode}</code>
                                        </td>
                                        <td>{currencySign}{c.qualifyingBase.toLocaleString('en-US')}</td>
                                        <td>{currencySign}{c.calculatedAmount.toLocaleString('en-US')}</td>
                                        <td className={c.adjustmentAmount < 0 ? 'text-danger' : ''}>
                                          {c.adjustmentAmount !== 0 ? `${currencySign}${c.adjustmentAmount.toLocaleString('en-US')}` : '—'}
                                        </td>
                                        <td className="fw-bold">{currencySign}{c.netAmount.toLocaleString('en-US')}</td>
                                        <td>
                                          <Badge
                                            bg={
                                              c.status === 'PAID'
                                                ? 'success'
                                                : c.status === 'APPROVED'
                                                  ? 'info'
                                                  : c.status === 'VOIDED'
                                                    ? 'danger'
                                                    : 'warning'
                                            }
                                          >
                                            {c.status}
                                          </Badge>
                                        </td>
                                        <td>{c.payout?.receiptNumber || '—'}</td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              )}
                            </td>
                          </tr>
                        ) : null}
                      </>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
          <div className="px-3 pb-3">
            <AdminPagination page={safeDealPage} totalItems={deals.length} pageSize={12} onPageChange={setDealPage} />
          </div>
        </CardBody>
      </Card>

      <Modal show={showNewModal} onHide={() => setShowNewModal(false)} size="lg">
        <Form onSubmit={handleCreateDeal}>
          <Modal.Header closeButton>
            <Modal.Title>Create Sales Deal</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <Row className="g-3">
              <Col md={12}>
                <Form.Group>
                  <Form.Label>Convert From Web Inquiry (Optional)</Form.Label>
                  <Form.Select value={sourceInquiryId} onChange={(e) => handleInquiryPick(e.target.value)}>
                    <option value="">Create standalone deal</option>
                    {options.inquiries.map((inq) => (
                      <option key={inq.id} value={inq.id}>
                        {inq.name} — {inq.property?.title || 'General Inquiry'} {inq.referralCode ? `(Ref: ${inq.referralCode})` : ''}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Property</Form.Label>
                  <Form.Select value={propertyId} onChange={(e) => setPropertyId(e.target.value)}>
                    <option value="">Select property...</option>
                    {options.properties.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title} ({p.city}) — ৳{p.priceMin.toLocaleString('en-US')}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Commission Program</Form.Label>
                  <Form.Select value={programId} onChange={(e) => setProgramId(e.target.value)}>
                    <option value="">Select program...</option>
                    {options.programs.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.maxDepth} Levels)
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Buyer Account (Optional)</Form.Label>
                  <Form.Select value={buyerUserId} onChange={(e) => setBuyerUserId(e.target.value)}>
                    <option value="">Guest / Walk-in Buyer</option>
                    {options.users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.firstName} {u.lastName} ({u.email})
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Buyer Name (Display)</Form.Label>
                  <Form.Control value={buyerName} onChange={(e) => setBuyerName(e.target.value)} placeholder="Buyer full name" />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Direct Referrer / Link Owner (Level 1) *</Form.Label>
                  <Form.Select value={referrerUserId} onChange={(e) => setReferrerUserId(e.target.value)}>
                    <option value="">No Referrer</option>
                    {options.users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.firstName} {u.lastName} {u.referralCode ? `(${u.referralCode})` : ''}
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Closing Team Agent</Form.Label>
                  <Form.Select value={closingAgentId} onChange={(e) => setClosingAgentId(e.target.value)}>
                    <option value="">Select closing agent...</option>
                    {options.agents.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} ({a.designation})
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Total Property Deal Value (৳)</Form.Label>
                  <Form.Control type="number" min={0} value={dealAmount} onChange={(e) => setDealAmount(e.target.value)} />
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-2">
                  <Form.Label>Booking fee (BDT)</Form.Label>
                  <Form.Control type="number" min="0" value={bookingAmount} onChange={e => setBookingAmount(e.target.value)} />
                </Form.Group>
                <Form.Group>
                  <Form.Label>Initial Verified Company Income Receipt (৳)</Form.Label>
                  <Form.Control
                    type="number"
                    min={0}
                    value={confirmedReceiptAmount}
                    onChange={(e) => setConfirmedReceiptAmount(e.target.value)}
                  />
                </Form.Group>
              </Col>
            </Row>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="light" onClick={() => setShowNewModal(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={creating}>
              {creating ? 'Creating...' : 'Create Draft Deal'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </>
  )
}
