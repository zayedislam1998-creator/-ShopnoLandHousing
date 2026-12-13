'use client'

import Link from 'next/link'
import { useCallback, useState } from 'react'
import { Badge, Button, Card, CardBody, CardHeader, Col, Form, InputGroup, Row, Spinner } from 'react-bootstrap'
import { toast } from 'react-toastify'
import AdminPagination from '@admin/components/AdminPagination'
import IconifyIcon from '@admin/components/wrappers/IconifyIcon'

export type CustomerRecord = {
  id: string
  email: string
  firstName: string
  lastName: string
  phone: string | null
  role: 'CUSTOMER' | 'VENDOR'
  isActive: boolean
  referralCode: string | null
  referredBy: { id: string; firstName: string; lastName: string; referralCode: string | null } | null
  createdAt: string
  _count: {
    inquiries: number
    favorites: number
    submittedProperties: number
    dealsAsBuyer: number
    referrals: number
  }
}

export default function CustomersDirectoryClient({
  initialItems,
  mode,
}: {
  initialItems: CustomerRecord[]
  mode: 'list' | 'grid'
}) {
  const [items, setItems] = useState<CustomerRecord[]>(initialItems)
  const [q, setQ] = useState('')
  const [roleFilter, setRoleFilter] = useState('ALL')
  const [loading, setLoading] = useState(false)
  const [page, setPage] = useState(1)
  const PAGE_SIZE = 12
  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paginatedItems = items.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const refresh = useCallback(async (query: string, role: string) => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (query.trim()) params.set('q', query.trim())
      if (role !== 'ALL') params.set('role', role)
      const res = await fetch(`/api/admin/customers?${params.toString()}`)
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to load customers')
      setItems(data.items ?? [])
      setPage(1)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load customers')
    } finally {
      setLoading(false)
    }
  }, [])

  const handleToggleActive = async (item: CustomerRecord) => {
    const res = await fetch(`/api/admin/customers/${item.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !item.isActive }),
    })
    if (res.ok) {
      setItems((prev) => prev.map((c) => (c.id === item.id ? { ...c, isActive: !c.isActive } : c)))
      toast.success('Account status updated')
    } else {
      toast.error('Could not update account')
    }
  }

  return (
    <Card>
      <CardHeader className="d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div className="d-flex flex-wrap align-items-center gap-2">
          <Form
            onSubmit={(e) => {
              e.preventDefault()
              refresh(q, roleFilter)
            }}
          >
            <InputGroup size="sm">
              <Form.Control
                placeholder="Search name, email, phone, ref code..."
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
              <Button type="submit" variant="primary">
                <IconifyIcon icon="ri:search-line" />
              </Button>
            </InputGroup>
          </Form>
          <Form.Select
            size="sm"
            style={{ width: 150 }}
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value)
              refresh(q, e.target.value)
            }}
          >
            <option value="ALL">All Members</option>
            <option value="CUSTOMER">Customers</option>
            <option value="VENDOR">Vendors</option>
          </Form.Select>
        </div>

        <div className="d-flex gap-2">
          <Link
            href={mode === 'list' ? '/admin/customers/grid-view' : '/admin/customers/list-view'}
            className="btn btn-sm btn-outline-secondary"
          >
            <IconifyIcon icon={mode === 'list' ? 'ri:layout-grid-line' : 'ri:list-check'} className="me-1" />
            {mode === 'list' ? 'Grid View' : 'List View'}
          </Link>
          <Link href="/admin/customers/add" className="btn btn-sm btn-primary">
            <IconifyIcon icon="ri:user-add-line" className="me-1" />
            Add Customer
          </Link>
        </div>
      </CardHeader>

      <CardBody className={mode === 'list' ? 'p-0' : ''}>
        {loading ? (
          <div className="text-center py-5">
            <Spinner animation="border" variant="primary" />
          </div>
        ) : items.length === 0 ? (
          <div className="text-center py-5 text-muted">
            No registered customers or vendors yet. Real accounts created via /account/register or Add Customer will appear here.
          </div>
        ) : mode === 'list' ? (
          <div className="table-responsive">
            <table className="table align-middle text-nowrap table-hover mb-0">
              <thead className="bg-light-subtle">
                <tr>
                  <th>Name &amp; Email</th>
                  <th>Role</th>
                  <th>Phone</th>
                  <th>Referral Code</th>
                  <th>Inquiries</th>
                  <th>Deals</th>
                  <th>Active</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {paginatedItems.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div className="fw-semibold text-dark">
                        {item.firstName} {item.lastName}
                      </div>
                      <div className="text-muted fs-12">{item.email}</div>
                    </td>
                    <td>
                      <Badge bg={item.role === 'VENDOR' ? 'warning' : 'info'} text={item.role === 'VENDOR' ? 'dark' : undefined}>
                        {item.role}
                      </Badge>
                    </td>
                    <td>{item.phone || '—'}</td>
                    <td>
                      <code>{item.referralCode || '—'}</code>
                      {item.referredBy ? (
                        <div className="text-muted fs-11">
                          By {item.referredBy.firstName} ({item.referredBy.referralCode})
                        </div>
                      ) : null}
                    </td>
                    <td>{item._count.inquiries}</td>
                    <td>{item._count.dealsAsBuyer}</td>
                    <td>
                      <Form.Check
                        type="switch"
                        checked={item.isActive}
                        onChange={() => handleToggleActive(item)}
                      />
                    </td>
                    <td>
                      <Link href={`/admin/customers/details?id=${item.id}`} className="btn btn-sm btn-soft-primary">
                        Details
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Row className="g-3">
            {paginatedItems.map((item) => (
              <Col key={item.id} md={6} xl={4}>
                <Card className="border shadow-none h-100 mb-0">
                  <CardBody>
                    <div className="d-flex justify-content-between align-items-start mb-2">
                      <div>
                        <h5 className="mb-0 fw-semibold">
                          {item.firstName} {item.lastName}
                        </h5>
                        <div className="text-muted fs-12">{item.email}</div>
                      </div>
                      <Badge bg={item.role === 'VENDOR' ? 'warning' : 'info'} text={item.role === 'VENDOR' ? 'dark' : undefined}>
                        {item.role}
                      </Badge>
                    </div>
                    <div className="small text-muted mb-2">
                      Phone: {item.phone || 'Not set'} • Ref: <code>{item.referralCode || '—'}</code>
                    </div>
                    <div className="d-flex gap-3 small mb-3">
                      <span>Inquiries: <strong>{item._count.inquiries}</strong></span>
                      <span>Deals: <strong>{item._count.dealsAsBuyer}</strong></span>
                      <span>Referrals: <strong>{item._count.referrals}</strong></span>
                    </div>
                    <Link href={`/admin/customers/details?id=${item.id}`} className="btn btn-sm btn-primary w-100">
                      View Profile &amp; History
                    </Link>
                  </CardBody>
                </Card>
              </Col>
            ))}
          </Row>
        )}
        <AdminPagination page={safePage} totalItems={items.length} pageSize={PAGE_SIZE} onPageChange={setPage} />
      </CardBody>
    </Card>
  )
}
