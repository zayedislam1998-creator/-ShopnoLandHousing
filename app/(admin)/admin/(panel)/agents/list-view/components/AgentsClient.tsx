'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Badge, Button, Card, CardHeader, Form } from 'react-bootstrap'
import { toast } from 'react-toastify'
import AdminPagination from '@admin/components/AdminPagination'
import IconifyIcon from '@admin/components/wrappers/IconifyIcon'

type AgentRow = {
  id: string
  name: string
  designation: string
  phone: string | null
  email: string | null
  photoUrl: string | null
  experience: number
  isActive: boolean
  sortOrder: number
  _count?: { properties: number }
}

export default function AgentsClient({ items }: { items: AgentRow[] }) {
  const router = useRouter()
  const [page, setPage] = useState(1)
  const PAGE_SIZE = 12
  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paginatedItems = items.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const toggleActive = async (item: AgentRow) => {
    const res = await fetch(`/api/admin/agents/${item.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !item.isActive }),
    })
    if (res.ok) {
      router.refresh()
      toast.success('Updated')
    }
  }

  const handleDelete = async (item: AgentRow) => {
    if (!confirm(`Delete "${item.name}"?`)) return
    const res = await fetch(`/api/admin/agents/${item.id}`, { method: 'DELETE' })
    if (res.ok) {
      toast.success('Removed')
      router.refresh()
    }
  }

  return (
    <Card>
      <CardHeader className="d-flex justify-content-between align-items-center">
        <h5 className="card-title mb-0">Agents & Team Members ({items.length})</h5>
        <Link href="/admin/agents/add" className="btn btn-sm btn-primary">
          <IconifyIcon icon="ri:user-add-line" className="me-1" />
          Add Team Member
        </Link>
      </CardHeader>
      <div className="table-responsive">
        <table className="table align-middle mb-0">
          <thead className="bg-light-subtle">
            <tr>
              <th>Member</th>
              <th>Contact</th>
              <th>Experience</th>
              <th>Active</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={5} className="text-center text-muted py-5">
                  No team members added yet.
                </td>
              </tr>
            ) : (
              paginatedItems.map((item) => (
                <tr key={item.id}>
                  <td>
                    <div className="d-flex align-items-center gap-2">
                      <img
                        src={item.photoUrl || '/uploads/logo/a2ddcf21-4307-4793-bdc1-e96b995bb547-shopno-land-logo.jpg'}
                        alt={item.name}
                        className="rounded-circle border"
                        style={{ width: 42, height: 42, objectFit: 'cover' }}
                      />
                      <div>
                        <div className="fw-semibold">{item.name}</div>
                        <div className="text-muted fs-12">{item.designation}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div className="fs-13">{item.phone || '—'}</div>
                    <div className="fs-12 text-muted">{item.email || ''}</div>
                  </td>
                  <td>
                    <Badge bg="light" text="dark">
                      {item.experience} yrs
                    </Badge>
                  </td>
                  <td>
                    <Form.Check type="switch" checked={item.isActive} onChange={() => toggleActive(item)} />
                  </td>
                  <td>
                    <div className="d-flex gap-1">
                      <Link href={`/admin/agents/add?edit=${item.id}`} className="btn btn-sm btn-soft-primary">
                        <IconifyIcon icon="ri:edit-line" />
                      </Link>
                      <Button size="sm" variant="soft-danger" onClick={() => handleDelete(item)}>
                        <IconifyIcon icon="ri:delete-bin-line" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <div className="px-3 pb-3">
        <AdminPagination page={safePage} totalItems={items.length} pageSize={12} onPageChange={setPage} />
      </div>
    </Card>
  )
}
