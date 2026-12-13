'use client'

import { useCallback, useState } from 'react'
import { Badge, Button, Card, CardHeader, Form, Spinner } from 'react-bootstrap'
import { toast } from 'react-toastify'
import AdminPagination from '@admin/components/AdminPagination'
import IconifyIcon from '@admin/components/wrappers/IconifyIcon'

export type InquiryRow = {
  id: string
  name: string
  phone: string
  email: string | null
  subject: string | null
  message: string
  status: 'NEW' | 'CONTACTED' | 'VISITED' | 'CLOSED'
  createdAt: string
  property?: { id: string; title: string; slug: string } | null
}

const STATUS_BADGE: Record<InquiryRow['status'], string> = {
  NEW: 'danger',
  CONTACTED: 'info',
  VISITED: 'warning',
  CLOSED: 'success',
}

export default function InquiriesClient({ initialItems }: { initialItems: InquiryRow[] }) {
  const [items, setItems] = useState<InquiryRow[]>(initialItems)
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [loading, setLoading] = useState(false)
  const [page, setPage] = useState(1)
  const PAGE_SIZE = 15
  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paginatedItems = items.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const loadInquiries = useCallback(async (status: string) => {
    setLoading(true)
    try {
      const res = await fetch(`/api/admin/inquiries?status=${status}`)
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed')
      setItems(data.items ?? [])
      setPage(1)
    } catch {
      toast.error('Could not load inquiries')
    } finally {
      setLoading(false)
    }
  }, [])

  const handleStatusChange = async (id: string, nextStatus: InquiryRow['status']) => {
    try {
      const res = await fetch(`/api/admin/inquiries/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      })
      if (!res.ok) {
        toast.error('Failed to update status')
        return
      }

      setItems((prev) => {
        if (statusFilter !== 'ALL' && statusFilter !== nextStatus) {
          return prev.filter((row) => row.id !== id)
        }
        return prev.map((row) => (row.id === id ? { ...row, status: nextStatus } : row))
      })
      toast.success('Inquiry status updated')
    } catch {
      toast.error('Could not update inquiry status')
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this inquiry?')) return
    const res = await fetch(`/api/admin/inquiries/${id}`, { method: 'DELETE' })
    if (!res.ok) {
      toast.error('Delete failed')
      return
    }
    toast.success('Inquiry deleted')
    loadInquiries(statusFilter)
  }

  return (
    <Card>
      <CardHeader className="d-flex justify-content-between align-items-center">
        <h5 className="card-title mb-0">Customer Inquiries & Leads ({items.length})</h5>
        <Form.Select
          size="sm"
          style={{ width: 160 }}
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value)
            loadInquiries(e.target.value)
          }}
        >
          <option value="ALL">All Inquiries</option>
          <option value="NEW">New</option>
          <option value="CONTACTED">Contacted</option>
          <option value="VISITED">Visited</option>
          <option value="CLOSED">Closed</option>
        </Form.Select>
      </CardHeader>

      <div className="table-responsive">
        <table className="table align-middle mb-0">
          <thead className="bg-light-subtle">
            <tr>
              <th>Client</th>
              <th>Property / Subject</th>
              <th>Message</th>
              <th>Status</th>
              <th>Date</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="text-center py-5">
                  <Spinner animation="border" variant="primary" />
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-center text-muted py-5">
                  No inquiries yet.
                </td>
              </tr>
            ) : (
              paginatedItems.map((row) => (
                <tr key={row.id}>
                  <td>
                    <div className="fw-semibold">{row.name}</div>
                    <div className="fs-12 text-muted">{row.phone}</div>
                    {row.email && <div className="fs-11 text-muted">{row.email}</div>}
                  </td>
                  <td>
                    {row.property ? (
                      <a href={`/properties/${row.property.slug}`} target="_blank" rel="noreferrer" className="fw-medium">
                        {row.property.title}
                      </a>
                    ) : (
                      <span>{row.subject || 'General Inquiry'}</span>
                    )}
                  </td>
                  <td style={{ maxWidth: 320 }}>
                    <div className="fs-13 text-wrap">{row.message}</div>
                  </td>
                  <td>
                    <div className="d-flex align-items-center gap-2">
                      <Badge bg={STATUS_BADGE[row.status]}>{row.status}</Badge>
                      <Form.Select
                        size="sm"
                        style={{ width: 125 }}
                        value={row.status}
                        onChange={(e) => handleStatusChange(row.id, e.target.value as InquiryRow['status'])}
                      >
                        <option value="NEW">NEW</option>
                        <option value="CONTACTED">CONTACTED</option>
                        <option value="VISITED">VISITED</option>
                        <option value="CLOSED">CLOSED</option>
                      </Form.Select>
                    </div>
                  </td>
                  <td className="fs-12 text-muted">{new Date(row.createdAt).toLocaleDateString()}</td>
                  <td>
                    <Button size="sm" variant="soft-danger" onClick={() => handleDelete(row.id)}>
                      <IconifyIcon icon="ri:delete-bin-line" />
                    </Button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <div className="px-3 pb-3">
        <AdminPagination page={safePage} totalItems={items.length} pageSize={15} onPageChange={setPage} />
      </div>
    </Card>
  )
}
