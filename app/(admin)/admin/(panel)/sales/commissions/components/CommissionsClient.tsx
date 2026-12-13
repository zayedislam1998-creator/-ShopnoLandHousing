'use client'

import { useCallback, useMemo, useState } from 'react'
import { Badge, Button, Card, CardBody, CardHeader, Col, Form, Row, Spinner, Tab, Tabs } from 'react-bootstrap'
import { toast } from 'react-toastify'
import AdminPagination from '@admin/components/AdminPagination'
import { useAdminSettings } from '@admin/context/useAdminSettings'
import IconifyIcon from '@admin/components/wrappers/IconifyIcon'

type TierRule = {
  id?: string
  level: number
  label: string
  minQualifyingAmount: number
  maxQualifyingAmount: number | null
  rewardType: 'FLAT' | 'PERCENTAGE'
  rewardValue: number
  isActive: boolean
}

type CommissionProgram = {
  id: string
  name: string
  description: string | null
  isDefault: boolean
  isActive: boolean
  maxDepth: number
  basis: 'COMPANY_INCOME' | 'DEAL_AMOUNT' | 'BOOKING_FEE'
  maxTotalPayoutPct: number | null
  rules: TierRule[]
  _count: { deals: number }
}

type LedgerRow = {
  id: string
  level: number
  qualifyingBase: number
  calculatedAmount: number
  adjustmentAmount: number
  netAmount: number
  status: string
  notes: string | null
  deal: { id: string; dealNumber: string; confirmedReceiptAmount: number; status: string }
  beneficiary: { id: string; firstName: string; lastName: string; email: string; referralCode: string | null }
  payout: { receiptNumber: string } | null
  createdAt: string
}

type UserNode = {
  id: string
  firstName: string
  lastName: string
  email: string
  role: string
  referralCode: string | null
  referredById: string | null
  referredBy: { firstName: string; lastName: string; referralCode: string | null } | null
  _count: { referrals: number }
}

export default function CommissionsClient({ initial }: {initial: { programs:CommissionProgram[]; ledger:LedgerRow[]; users:UserNode[] }}) {
  const { currencySign } = useAdminSettings()
  const [programs, setPrograms] = useState<CommissionProgram[]>(initial.programs)
  const [ledger, setLedger] = useState<LedgerRow[]>(initial.ledger)
  const [users, setUsers] = useState<UserNode[]>(initial.users)
  const [loading, setLoading] = useState(false)
  const [ledgerPage, setLedgerPage] = useState(1)
  const [networkPage, setNetworkPage] = useState(1)
  const TABLE_PAGE_SIZE = 15
  const safeLedgerPage = Math.min(ledgerPage, Math.max(1, Math.ceil(ledger.length / TABLE_PAGE_SIZE)))
  const safeNetworkPage = Math.min(networkPage, Math.max(1, Math.ceil(users.length / TABLE_PAGE_SIZE)))
  const paginatedLedger = ledger.slice((safeLedgerPage - 1) * TABLE_PAGE_SIZE, safeLedgerPage * TABLE_PAGE_SIZE)
  const paginatedUsers = users.slice((safeNetworkPage - 1) * TABLE_PAGE_SIZE, safeNetworkPage * TABLE_PAGE_SIZE)

  // Program Editor State
  const [editingId, setEditingId] = useState<string | null>(null)
  const [progName, setProgName] = useState('')
  const [progDesc, setProgDesc] = useState('')
  const [maxDepth, setMaxDepth] = useState(5)
  const [basis, setBasis] = useState<'COMPANY_INCOME' | 'DEAL_AMOUNT' | 'BOOKING_FEE'>('COMPANY_INCOME')
  const [maxTotalPayoutPct, setMaxTotalPayoutPct] = useState('50')
  const [isDefault, setIsDefault] = useState(true)
  const [rules, setRules] = useState<TierRule[]>([])
  const [savingProg, setSavingProg] = useState(false)

  // Simulator State
  const [simProgramId, setSimProgramId] = useState(initial.programs[0]?.id || '')
  const [simUserId, setSimUserId] = useState(initial.users[0]?.id || '')
  const [simAmount, setSimAmount] = useState('5000')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/commissions/programs')
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to load commission data')
      setPrograms(data.programs ?? [])
      setLedger(data.ledger ?? [])
      setUsers(data.users ?? [])
      if (data.programs?.[0]) {
        setSimProgramId((prev) => prev || data.programs[0].id)
      }
      if (data.users?.[0]) {
        setSimUserId((prev) => prev || data.users[0].id)
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load commissions')
    } finally {
      setLoading(false)
    }
  }, [])


  const loadPresetTemplate = () => {
    setProgName((prev) => prev || '5-Level Referral Plan')
    setMaxDepth(5)
    setBasis('COMPANY_INCOME')
    setMaxTotalPayoutPct('50')
    setRules([
      { level: 1, label: 'Direct Referrer Bonus', minQualifyingAmount: 5000, maxQualifyingAmount: null, rewardType: 'FLAT', rewardValue: 500, isActive: true },
      { level: 2, label: '2nd Tier (5k-9.9k)', minQualifyingAmount: 5000, maxQualifyingAmount: 9999, rewardType: 'FLAT', rewardValue: 250, isActive: true },
      { level: 2, label: '2nd Tier (10k+)', minQualifyingAmount: 10000, maxQualifyingAmount: null, rewardType: 'FLAT', rewardValue: 600, isActive: true },
      { level: 3, label: '3rd Tier Override', minQualifyingAmount: 5000, maxQualifyingAmount: null, rewardType: 'FLAT', rewardValue: 150, isActive: true },
      { level: 4, label: '4th Tier Override', minQualifyingAmount: 10000, maxQualifyingAmount: null, rewardType: 'FLAT', rewardValue: 100, isActive: true },
      { level: 5, label: '5th Tier Override', minQualifyingAmount: 10000, maxQualifyingAmount: null, rewardType: 'FLAT', rewardValue: 100, isActive: true },
    ])
  }

  const startEditProgram = (p: CommissionProgram) => {
    setEditingId(p.id)
    setProgName(p.name)
    setProgDesc(p.description || '')
    setMaxDepth(p.maxDepth)
    setBasis(p.basis)
    setMaxTotalPayoutPct(p.maxTotalPayoutPct != null ? String(p.maxTotalPayoutPct) : '')
    setIsDefault(p.isDefault)
    setRules(
      p.rules.map((r) => ({
        level: r.level,
        label: r.label || '',
        minQualifyingAmount: r.minQualifyingAmount,
        maxQualifyingAmount: r.maxQualifyingAmount,
        rewardType: r.rewardType,
        rewardValue: r.rewardValue,
        isActive: r.isActive,
      })),
    )
  }

  const addRuleRow = () => {
    setRules((prev) => [
      ...prev,
      {
        level: Math.min(maxDepth, prev.length + 1),
        label: `Tier ${prev.length + 1}`,
        minQualifyingAmount: 5000,
        maxQualifyingAmount: null,
        rewardType: 'FLAT',
        rewardValue: 500,
        isActive: true,
      },
    ])
  }

  const handleSaveProgram = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingProg(true)
    try {
      const payload = {
        ...(editingId ? { id: editingId } : {}),
        name: progName,
        description: progDesc,
        maxDepth,
        basis,
        maxTotalPayoutPct: maxTotalPayoutPct ? Number(maxTotalPayoutPct) : null,
        isDefault,
        rules,
      }
      const res = await fetch('/api/admin/commissions/programs', {
        method: editingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Could not save program')
      toast.success(editingId ? 'Commission program updated' : 'Commission program created')
      setEditingId(null)
      setProgName('')
      setProgDesc('')
      setRules([])
      await load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed')
    } finally {
      setSavingProg(false)
    }
  }

  // Client-side exact preview simulator matching server math
  const simPreview = useMemo(() => {
    const prog = programs.find((p) => p.id === simProgramId)
    if (!prog || !simUserId) return { chain: [], total: 0, capLimit: null as number | null, capExceeded: false }
    const base = Math.max(0, Math.round(Number(simAmount) || 0))
    const userMap = new Map(users.map((u) => [u.id, u]))
    const chainRows: Array<{ level: number; user: UserNode; amount: number; ruleLabel: string | null }> = []
    const visited = new Set<string>()
    let cursor: string | null = simUserId
    let total = 0

    for (let lvl = 1; lvl <= prog.maxDepth && cursor; lvl++) {
      if (visited.has(cursor)) break
      visited.add(cursor)
      const u = userMap.get(cursor)
      if (!u) break

      const matching = prog.rules.filter(
        (r) =>
          r.isActive &&
          r.level === lvl &&
          base >= r.minQualifyingAmount &&
          (r.maxQualifyingAmount == null || base <= r.maxQualifyingAmount),
      )
      matching.sort((a, b) => b.minQualifyingAmount - a.minQualifyingAmount)
      const chosen = matching[0]
      const amt = base > 0 && chosen
        ? Math.round(chosen.rewardType === 'PERCENTAGE' ? (base * chosen.rewardValue) / 100 : chosen.rewardValue)
        : 0

      chainRows.push({ level: lvl, user: u, amount: amt, ruleLabel: chosen?.label || null })
      total += amt
      cursor = u.referredById
    }

    const capLimit = prog.maxTotalPayoutPct != null ? Math.floor((base * prog.maxTotalPayoutPct) / 100) : null
    return {
      chain: chainRows,
      total,
      capLimit,
      capExceeded: capLimit !== null && total > capLimit,
    }
  }, [programs, simProgramId, simUserId, simAmount, users])

  if (loading) {
    return (
      <div className="text-center py-5">
        <Spinner animation="border" variant="primary" />
      </div>
    )
  }

  return (
    <Tabs defaultActiveKey="rules" className="mb-3">
      <Tab eventKey="rules" title={`Programs & Rules (${programs.length})`}>
        <Row className="g-3">
          <Col lg={5}>
            <Card>
              <CardHeader className="d-flex justify-content-between align-items-center">
                <h5 className="mb-0">{editingId ? 'Edit Commission Program' : 'New Commission Program'}</h5>
                <Button size="sm" variant="outline-primary" onClick={loadPresetTemplate}>
                  Load Example 5-Level Rules
                </Button>
              </CardHeader>
              <CardBody>
                <Form onSubmit={handleSaveProgram}>
                  <Form.Group className="mb-2">
                    <Form.Label className="fs-12">Program Name *</Form.Label>
                    <Form.Control required value={progName} onChange={(e) => setProgName(e.target.value)} placeholder="e.g. Standard Referral Commission Plan" />
                  </Form.Group>
                  <Row className="g-2 mb-2">
                    <Col xs={4}>
                      <Form.Label className="fs-12">Levels (1–10)</Form.Label>
                      <Form.Control type="number" min={1} max={10} value={maxDepth} onChange={(e) => setMaxDepth(Number(e.target.value) || 5)} />
                    </Col>
                    <Col xs={4}>
                      <Form.Label className="fs-12">Basis</Form.Label>
                      <Form.Select value={basis} onChange={(e) => setBasis(e.target.value as 'COMPANY_INCOME' | 'DEAL_AMOUNT' | 'BOOKING_FEE')}>
                        <option value="COMPANY_INCOME">Company Income</option>
                        <option value="BOOKING_FEE">Booking Fee</option>
                        <option value="DEAL_AMOUNT">Total Deal Value</option>
                      </Form.Select>
                    </Col>
                    <Col xs={4}>
                      <Form.Label className="fs-12">Safety Cap (%)</Form.Label>
                      <Form.Control type="number" min={1} max={100} value={maxTotalPayoutPct} onChange={(e) => setMaxTotalPayoutPct(e.target.value)} />
                    </Col>
                  </Row>
                  <Form.Check
                    type="switch"
                    id="prog-default"
                    className="mb-3"
                    label="Set as Default Program for New Deals"
                    checked={isDefault}
                    onChange={(e) => setIsDefault(e.target.checked)}
                  />

                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <strong>Tier Rules</strong>
                    <Button size="sm" variant="light" onClick={addRuleRow}>
                      + Add Tier Rule
                    </Button>
                  </div>

                  {rules.map((rule, idx) => (
                    <div key={idx} className="border rounded p-2 mb-2 bg-light-subtle">
                      <Row className="g-2 align-items-end">
                        <Col xs={3}>
                          <Form.Label className="fs-11 mb-0">Level</Form.Label>
                          <Form.Control
                            size="sm"
                            type="number"
                            min={1}
                            max={maxDepth}
                            value={rule.level}
                            onChange={(e) =>
                              setRules((prev) => prev.map((r, i) => (i === idx ? { ...r, level: Number(e.target.value) || 1 } : r)))
                            }
                          />
                        </Col>
                        <Col xs={4}>
                          <Form.Label className="fs-11 mb-0">Min Base (৳)</Form.Label>
                          <Form.Control
                            size="sm"
                            type="number"
                            min={0}
                            value={rule.minQualifyingAmount}
                            onChange={(e) =>
                              setRules((prev) =>
                                prev.map((r, i) => (i === idx ? { ...r, minQualifyingAmount: Number(e.target.value) || 0 } : r)),
                              )
                            }
                          />
                        </Col>
                        <Col xs={5}>
                          <Form.Label className="fs-11 mb-0">Max Base (Opt)</Form.Label>
                          <Form.Control
                            size="sm"
                            type="number"
                            min={0}
                            placeholder="No limit"
                            value={rule.maxQualifyingAmount ?? ''}
                            onChange={(e) =>
                              setRules((prev) =>
                                prev.map((r, i) =>
                                  i === idx
                                    ? { ...r, maxQualifyingAmount: e.target.value ? Number(e.target.value) : null }
                                    : r,
                                ),
                              )
                            }
                          />
                        </Col>
                        <Col xs={5}>
                          <Form.Label className="fs-11 mb-0">Reward Type</Form.Label>
                          <Form.Select
                            size="sm"
                            value={rule.rewardType}
                            onChange={(e) =>
                              setRules((prev) =>
                                prev.map((r, i) => (i === idx ? { ...r, rewardType: e.target.value as 'FLAT' | 'PERCENTAGE' } : r)),
                              )
                            }
                          >
                            <option value="FLAT">Flat (৳)</option>
                            <option value="PERCENTAGE">Percent (%)</option>
                          </Form.Select>
                        </Col>
                        <Col xs={5}>
                          <Form.Label className="fs-11 mb-0">Amount</Form.Label>
                          <Form.Control
                            size="sm"
                            type="number"
                            min={0}
                            step="0.1"
                            value={rule.rewardValue}
                            onChange={(e) =>
                              setRules((prev) =>
                                prev.map((r, i) => (i === idx ? { ...r, rewardValue: Number(e.target.value) || 0 } : r)),
                              )
                            }
                          />
                        </Col>
                        <Col xs={2}>
                          <Button
                            size="sm"
                            variant="soft-danger"
                            onClick={() => setRules((prev) => prev.filter((_, i) => i !== idx))}
                          >
                            <IconifyIcon icon="ri:delete-bin-line" />
                          </Button>
                        </Col>
                      </Row>
                    </div>
                  ))}

                  <div className="d-flex gap-2 mt-3">
                    <Button type="submit" disabled={savingProg}>
                      {savingProg ? 'Saving...' : editingId ? 'Update Program' : 'Save Program'}
                    </Button>
                    {editingId ? (
                      <Button
                        variant="light"
                        onClick={() => {
                          setEditingId(null)
                          setProgName('')
                          setRules([])
                        }}
                      >
                        Cancel
                      </Button>
                    ) : null}
                  </div>
                </Form>
              </CardBody>
            </Card>
          </Col>

          <Col lg={7}>
            <Card>
              <CardHeader><h5 className="mb-0">Configured Commission Programs</h5></CardHeader>
              <CardBody>
                {programs.length === 0 ? (
                  <p className="text-muted mb-0">
                    No commission programs created yet. Create a custom rule plan on the left (up to 10 levels).
                  </p>
                ) : (
                  programs.map((p) => (
                    <div key={p.id} className="border rounded p-3 mb-3">
                      <div className="d-flex justify-content-between align-items-start mb-2">
                        <div>
                          <h5 className="mb-0">
                            {p.name}{' '}
                            {p.isDefault ? <Badge bg="success" className="ms-1">Default</Badge> : null}
                          </h5>
                          <small className="text-muted">
                            Max {p.maxDepth} Levels • Basis: {p.basis} • Cap: {p.maxTotalPayoutPct ?? 'None'}% • Used in {p._count.deals} deals
                          </small>
                        </div>
                        <Button size="sm" variant="outline-primary" onClick={() => startEditProgram(p)}>
                          Edit Rules
                        </Button>
                      </div>
                      <div className="table-responsive">
                        <table className="table table-sm mb-0">
                          <thead><tr><th>Level</th><th>Min Qualifying</th><th>Max</th><th>Reward</th></tr></thead>
                          <tbody>
                            {p.rules.map((r, i) => (
                              <tr key={r.id ?? i}>
                                <td>Level {r.level} {r.label ? `(${r.label})` : ''}</td>
                                <td>৳{r.minQualifyingAmount.toLocaleString('en-US')}</td>
                                <td>{r.maxQualifyingAmount ? `৳${r.maxQualifyingAmount.toLocaleString('en-US')}` : 'Unlimited'}</td>
                                <td className="fw-semibold">
                                  {r.rewardType === 'FLAT' ? `৳${r.rewardValue}` : `${r.rewardValue}%`}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))
                )}
              </CardBody>
            </Card>
          </Col>
        </Row>
      </Tab>

      <Tab eventKey="simulator" title="Live Commission Simulator">
        <Card>
          <CardHeader><h5 className="mb-0">Test Multi-Level Rules Before Closing a Deal</h5></CardHeader>
          <CardBody>
            <Row className="g-3 mb-3">
              <Col md={4}>
                <Form.Label>Commission Program</Form.Label>
                <Form.Select value={simProgramId} onChange={(e) => setSimProgramId(e.target.value)}>
                  <option value="">Select program...</option>
                  {programs.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </Form.Select>
              </Col>
              <Col md={4}>
                <Form.Label>Direct Link Owner (Level 1 User)</Form.Label>
                <Form.Select value={simUserId} onChange={(e) => setSimUserId(e.target.value)}>
                  <option value="">Select user...</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.firstName} {u.lastName} ({u.referralCode || u.role})
                    </option>
                  ))}
                </Form.Select>
              </Col>
              <Col md={4}>
                <Form.Label>Test Qualifying Income (৳)</Form.Label>
                <Form.Control type="number" min={0} value={simAmount} onChange={(e) => setSimAmount(e.target.value)} />
              </Col>
            </Row>

            <div className="mb-3 d-flex flex-wrap gap-2">
              {['4999', '5000', '10000'].map((preset) => (
                <Button key={preset} size="sm" variant="outline-secondary" onClick={() => setSimAmount(preset)}>
                  Test ৳{Number(preset).toLocaleString('en-US')}
                </Button>
              ))}
            </div>

            {simPreview.capExceeded ? (
              <div className="alert alert-danger py-2 small">
                Warning: Simulated total ৳{simPreview.total.toLocaleString('en-US')} exceeds safety cap (৳{simPreview.capLimit?.toLocaleString('en-US')}).
              </div>
            ) : null}

            <table className="table table-bordered mb-0">
              <thead><tr><th>Tier Level</th><th>Beneficiary</th><th>Matched Rule</th><th>Calculated Reward</th></tr></thead>
              <tbody>
                {simPreview.chain.length === 0 ? (
                  <tr><td colSpan={4} className="text-center text-muted">Select a program and user to simulate.</td></tr>
                ) : (
                  simPreview.chain.map((row) => (
                    <tr key={row.level}>
                      <td>Level {row.level}</td>
                      <td>{row.user.firstName} {row.user.lastName} ({row.user.email})</td>
                      <td>{row.ruleLabel || 'Below minimum threshold / No rule'}</td>
                      <td className="fw-bold">৳{row.amount.toLocaleString('en-US')}</td>
                    </tr>
                  ))
                )}
              </tbody>
              <tfoot>
                <tr>
                  <th colSpan={3} className="text-end">Total Commission Payout Across Chain</th>
                  <th>৳{simPreview.total.toLocaleString('en-US')}</th>
                </tr>
              </tfoot>
            </table>
          </CardBody>
        </Card>
      </Tab>

      <Tab eventKey="ledger" title={`Commission Ledger (${ledger.length})`}>
        <Card>
          <CardBody className="p-0">
            <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead className="bg-light-subtle">
                  <tr>
                    <th>Deal #</th>
                    <th>Level</th>
                    <th>Beneficiary</th>
                    <th>Base Income</th>
                    <th>Calculated</th>
                    <th>Adjustment</th>
                    <th>Net Payable</th>
                    <th>Status</th>
                    <th>Receipt</th>
                  </tr>
                </thead>
                <tbody>
                  {ledger.length === 0 ? (
                    <tr><td colSpan={9} className="text-center py-5 text-muted">0 commission ledger entries recorded yet.</td></tr>
                  ) : (
                    paginatedLedger.map((l) => (
                      <tr key={l.id}>
                        <td className="fw-semibold">{l.deal.dealNumber}</td>
                        <td>Level {l.level}</td>
                        <td>{l.beneficiary.firstName} {l.beneficiary.lastName}</td>
                        <td>{currencySign}{l.qualifyingBase.toLocaleString('en-US')}</td>
                        <td>{currencySign}{l.calculatedAmount.toLocaleString('en-US')}</td>
                        <td>{l.adjustmentAmount !== 0 ? `${currencySign}${l.adjustmentAmount.toLocaleString('en-US')}` : '—'}</td>
                        <td className="fw-bold">{currencySign}{l.netAmount.toLocaleString('en-US')}</td>
                        <td><Badge bg={l.status === 'PAID' ? 'success' : l.status === 'APPROVED' ? 'info' : 'warning'}>{l.status}</Badge></td>
                        <td>{l.payout?.receiptNumber || '—'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div className="px-3 pb-3">
              <AdminPagination page={safeLedgerPage} totalItems={ledger.length} pageSize={15} onPageChange={setLedgerPage} />
            </div>
          </CardBody>
        </Card>
      </Tab>

      <Tab eventKey="network" title={`Referral Network (${users.length})`}>
        <Card>
          <CardBody className="p-0">
            <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead className="bg-light-subtle">
                  <tr><th>User</th><th>Role</th><th>Personal Ref Code</th><th>Referred By (Upline)</th><th>Direct Referrals</th></tr>
                </thead>
                <tbody>
                  {paginatedUsers.map((u) => (
                    <tr key={u.id}>
                      <td>
                        <div className="fw-semibold">{u.firstName} {u.lastName}</div>
                        <small className="text-muted">{u.email}</small>
                      </td>
                      <td><Badge bg="secondary">{u.role}</Badge></td>
                      <td><code>{u.referralCode || '—'}</code></td>
                      <td>
                        {u.referredBy ? `${u.referredBy.firstName} ${u.referredBy.lastName} (${u.referredBy.referralCode || ''})` : 'Direct / Root'}
                      </td>
                      <td>{u._count.referrals}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="px-3 pb-3">
              <AdminPagination page={safeNetworkPage} totalItems={users.length} pageSize={15} onPageChange={setNetworkPage} />
            </div>
          </CardBody>
        </Card>
      </Tab>
    </Tabs>
  )
}
