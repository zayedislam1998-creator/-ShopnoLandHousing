'use client'

import Link from 'next/link'
import { useCallback, useMemo, useState } from 'react'
import { Badge, Button, Card, CardBody, CardHeader, Col, Form, Modal, Row, Spinner } from 'react-bootstrap'
import { toast } from 'react-toastify'
import AdminPagination from '@admin/components/AdminPagination'
import { useAdminSettings } from '@admin/context/useAdminSettings'
import IconifyIcon from '@admin/components/wrappers/IconifyIcon'

type ApprovedLedgerItem = {
  id: string
  level: number
  netAmount: number
  adjustmentAmount: number
  beneficiary: { id: string; firstName: string; lastName: string; email: string; phone: string | null; referralCode: string | null }
  deal: { id: string; dealNumber: string; confirmedReceiptAmount: number; refundedAmount: number }
}

type PayoutReceipt = {
  id: string
  receiptNumber: string
  amount: number
  paymentMethod: string
  referenceNo: string | null
  notes: string | null
  paidAt: string
  beneficiary: { id: string; firstName: string; lastName: string; email: string; referralCode: string | null }
  commissions: Array<{ id: string; level: number; netAmount: number; paidAmount:number|null; deal: { dealNumber: string } }>
}

export default function FinancePayoutsClient({ initial }: {initial: { approvedLedgers:ApprovedLedgerItem[]; payouts:PayoutReceipt[]; totals:{pendingAmount:number;approvedPayableAmount:number;paidAmount:number;refundAdjustmentsTotal:number} }}) {
  const { currencySign } = useAdminSettings()
  const [approvedLedgers, setApprovedLedgers] = useState<ApprovedLedgerItem[]>(initial.approvedLedgers)
  const [payouts, setPayouts] = useState<PayoutReceipt[]>(initial.payouts)
  const [totals, setTotals] = useState(initial.totals)
  const [loading, setLoading] = useState(false)
  const [payoutPage, setPayoutPage] = useState(1)
  const PAYOUT_PAGE_SIZE = 12
  const safePayoutPage = Math.min(payoutPage, Math.max(1, Math.ceil(payouts.length / PAYOUT_PAGE_SIZE)))
  const paginatedPayouts = payouts.slice((safePayoutPage - 1) * PAYOUT_PAGE_SIZE, safePayoutPage * PAYOUT_PAGE_SIZE)

  const [payModalBeneficiary, setPayModalBeneficiary] = useState<{
    beneficiaryId: string
    name: string
    email: string
    amount: number
    ledgerIds: string[]
  } | null>(null)
  const [paymentMethod, setPaymentMethod] = useState('BANK_TRANSFER')
  const [referenceNo, setReferenceNo] = useState('')
  const [notes, setNotes] = useState('')
  const [issuing, setIssuing] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/finance/payouts')
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to load finance payouts')
      setApprovedLedgers(data.approvedLedgers ?? [])
      setPayouts(data.payouts ?? [])
      if (data.totals) setTotals(data.totals)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load payouts')
    } finally {
      setLoading(false)
    }
  }, [])


  // Group approved unpaid ledgers by beneficiary for clean batch disbursement
  const groupedPayables = useMemo(() => {
    const map = new Map<
      string,
      {
        beneficiary: ApprovedLedgerItem['beneficiary']
        totalPayable: number
        entries: ApprovedLedgerItem[]
      }
    >()
    for (const row of approvedLedgers) {
      const existing = map.get(row.beneficiary.id)
      if (existing) {
        existing.totalPayable += row.netAmount
        existing.entries.push(row)
      } else {
        map.set(row.beneficiary.id, {
          beneficiary: row.beneficiary,
          totalPayable: row.netAmount,
          entries: [row],
        })
      }
    }
    return Array.from(map.values())
  }, [approvedLedgers])

  const handleIssuePayout = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!payModalBeneficiary || issuing) return
    setIssuing(true)
    try {
      const res = await fetch('/api/admin/finance/payouts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          beneficiaryUserId: payModalBeneficiary.beneficiaryId,
          ledgerIds: payModalBeneficiary.ledgerIds,
          paymentMethod,
          referenceNo,
          notes,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to issue payout')
      toast.success(`Payout Receipt ${data.payout.receiptNumber} issued!`)
      setPayModalBeneficiary(null)
      setReferenceNo('')
      setNotes('')
      await load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Payout failed')
    } finally {
      setIssuing(false)
    }
  }

  return (
    <>
      <Row className="g-3 mb-3">
        {[
          { label: 'Approved & Payable Now', value: `${currencySign}${totals.approvedPayableAmount.toLocaleString('en-US')}`, color: 'info', icon: 'ri:wallet-3-line' },
          { label: 'Total Paid Out', value: `${currencySign}${totals.paidAmount.toLocaleString('en-US')}`, color: 'success', icon: 'ri:check-double-line' },
          { label: 'Pending Approval (Sales)', value: `${currencySign}${totals.pendingAmount.toLocaleString('en-US')}`, color: 'warning', icon: 'ri:time-line' },
          { label: 'Refund Adjustments', value: `${currencySign}${totals.refundAdjustmentsTotal.toLocaleString('en-US')}`, color: 'danger', icon: 'ri:refund-2-line' },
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

      <Card className="mb-3">
        <CardHeader className="d-flex flex-wrap justify-content-between align-items-center gap-2">
          <div>
            <h5 className="mb-0">Approved Commission Payout Queue</h5>
            <small className="text-muted">Only APPROVED ledger entries from verified Deals appear here.</small>
          </div>
          <Link href="/admin/sales/deals" className="btn btn-sm btn-outline-primary">
            Open Sales Deals
          </Link>
        </CardHeader>
        <CardBody className="p-0">
          {loading ? (
            <div className="text-center py-4">
              <Spinner animation="border" variant="primary" />
            </div>
          ) : groupedPayables.length === 0 ? (
            <div className="text-center py-4 text-muted">
              No approved unpaid commissions due right now ({currencySign}0 payable).
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead className="bg-light-subtle">
                  <tr>
                    <th>Beneficiary</th>
                    <th>Qualifying Deals &amp; Tiers</th>
                    <th>Payable Balance</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {groupedPayables.map((g) => (
                    <tr key={g.beneficiary.id}>
                      <td>
                        <div className="fw-semibold">{g.beneficiary.firstName} {g.beneficiary.lastName}</div>
                        <small className="text-muted">{g.beneficiary.email}</small>
                      </td>
                      <td>
                        {g.entries.map((e) => (
                          <div key={e.id} className="small">
                            <strong>{e.deal.dealNumber}</strong> • Level {e.level} • {currencySign}{e.netAmount.toLocaleString('en-US')}
                          </div>
                        ))}
                      </td>
                      <td className="fw-bold text-primary">{currencySign}{g.totalPayable.toLocaleString('en-US')}</td>
                      <td>
                        <Button
                          size="sm"
                          variant="success"
                          onClick={() =>
                            setPayModalBeneficiary({
                              beneficiaryId: g.beneficiary.id,
                              name: `${g.beneficiary.firstName} ${g.beneficiary.lastName}`.trim(),
                              email: g.beneficiary.email,
                              amount: g.totalPayable,
                              ledgerIds: g.entries.map((e) => e.id),
                            })
                          }
                        >
                          Issue Payout Receipt
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader><h5 className="mb-0">Disbursed Payout Receipts History ({payouts.length})</h5></CardHeader>
        <CardBody className="p-0">
          <div className="table-responsive">
            <table className="table align-middle mb-0">
              <thead className="bg-light-subtle">
                <tr>
                  <th>Receipt #</th>
                  <th>Beneficiary</th>
                  <th>Method &amp; Reference</th>
                  <th>Deals Covered</th>
                  <th>Paid Amount</th>
                  <th>Paid Date</th>
                </tr>
              </thead>
              <tbody>
                {payouts.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-4 text-muted">
                      0 payout receipts issued yet.
                    </td>
                  </tr>
                ) : (
                  paginatedPayouts.map((p) => (
                    <tr key={p.id}>
                      <td className="fw-semibold"><Link href={`/admin/finance/commissions/receipt/${p.id}`}>{p.receiptNumber}</Link></td>
                      <td>
                        <div>{p.beneficiary.firstName} {p.beneficiary.lastName}</div>
                        <small className="text-muted">{p.beneficiary.email}</small>
                      </td>
                      <td>
                        <Badge bg="light" text="dark">{p.paymentMethod}</Badge>
                        {p.referenceNo ? <div className="small text-muted">Ref: {p.referenceNo}</div> : null}
                      </td>
                      <td>
                        {p.commissions.map((c) => (
                          <div key={c.id} className="small">
                            {c.deal.dealNumber} (L{c.level}{c.paidAmount!=null?` · ${currencySign}`+c.paidAmount.toLocaleString('en-US'):''})
                          </div>
                        ))}
                      </td>
                      <td className="fw-bold text-success">{currencySign}{p.amount.toLocaleString('en-US')}</td>
                      <td className="small text-muted">{new Date(p.paidAt).toLocaleString('en-US')}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="px-3 pb-3">
            <AdminPagination page={safePayoutPage} totalItems={payouts.length} pageSize={12} onPageChange={setPayoutPage} />
          </div>
        </CardBody>
      </Card>

      <Modal show={Boolean(payModalBeneficiary)} onHide={() => setPayModalBeneficiary(null)}>
        <Form onSubmit={handleIssuePayout}>
          <Modal.Header closeButton>
            <Modal.Title>Issue Commission Payout Receipt</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            {payModalBeneficiary ? (
              <>
                <div className="p-3 rounded bg-light border mb-3">
                  <div><strong>Beneficiary:</strong> {payModalBeneficiary.name}</div>
                  <div><strong>Total Disbursement:</strong> ৳{payModalBeneficiary.amount.toLocaleString('en-US')}</div>
                </div>
                <Form.Group className="mb-3">
                  <Form.Label>Payment Method</Form.Label>
                  <Form.Select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                    <option value="BANK_TRANSFER">Bank Transfer</option>
                    <option value="BKASH">bKash</option>
                    <option value="NAGAD">Nagad</option>
                    <option value="CASH">Cash Voucher</option>
                    <option value="CHEQUE">Cheque</option>
                  </Form.Select>
                </Form.Group>
                <Form.Group className="mb-3">
                  <Form.Label>Transaction / Bank Reference No.</Form.Label>
                  <Form.Control value={referenceNo} onChange={(e) => setReferenceNo(e.target.value)} placeholder="e.g. TXN-987654" />
                </Form.Group>
                <Form.Group>
                  <Form.Label>Notes (Optional)</Form.Label>
                  <Form.Control value={notes} onChange={(e) => setNotes(e.target.value)} />
                </Form.Group>
              </>
            ) : null}
          </Modal.Body>
          <Modal.Footer>
            <Button variant="light" onClick={() => setPayModalBeneficiary(null)}>Cancel</Button>
            <Button type="submit" variant="success" disabled={issuing}>
              {issuing ? 'Recording...' : 'Confirm & Record Payout'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </>
  )
}
