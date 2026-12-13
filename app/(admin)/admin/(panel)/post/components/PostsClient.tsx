'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Badge, Button, Card, CardHeader, Form } from 'react-bootstrap'
import { toast } from 'react-toastify'
import AdminPagination from '@admin/components/AdminPagination'
import IconifyIcon from '@admin/components/wrappers/IconifyIcon'

type PostRow = {
  id: string
  slug: string
  title: string
  category: string | null
  coverImageUrl: string | null
  isPublished: boolean
  createdAt: string
}

export default function PostsClient({ items }: { items: PostRow[] }) {
  const router = useRouter()
  const [page, setPage] = useState(1)
  const PAGE_SIZE = 12
  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paginatedItems = items.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const togglePublish = async (post: PostRow) => {
    const res = await fetch(`/api/admin/posts/${post.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isPublished: !post.isPublished }),
    })
    if (res.ok) {
      router.refresh()
      toast.success('Updated')
    }
  }

  const handleDelete = async (post: PostRow) => {
    if (!confirm(`Delete "${post.title}"?`)) return
    const res = await fetch(`/api/admin/posts/${post.id}`, { method: 'DELETE' })
    if (res.ok) {
      toast.success('Post deleted')
      router.refresh()
    }
  }

  return (
    <Card>
      <CardHeader className="d-flex justify-content-between align-items-center">
        <h5 className="card-title mb-0">Blog & News Posts ({items.length})</h5>
        <Link href="/admin/post/create" className="btn btn-sm btn-primary">
          <IconifyIcon icon="ri:article-line" className="me-1" />
          Create Post
        </Link>
      </CardHeader>
      <div className="table-responsive">
        <table className="table align-middle mb-0">
          <thead className="bg-light-subtle">
            <tr>
              <th>Article</th>
              <th>Category</th>
              <th>Published</th>
              <th>Date</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td colSpan={5} className="text-center text-muted py-5">
                  No posts yet. Click &quot;Create Post&quot; to publish news or housing guides.
                </td>
              </tr>
            ) : (
              paginatedItems.map((post) => (
                <tr key={post.id}>
                  <td>
                    <div className="d-flex align-items-center gap-2">
                      <img
                        src={post.coverImageUrl || '/uploads/hero/fd50f377-f504-4f84-8ec0-e70650cde3a6-shopno-banner-1.jpg'}
                        alt={post.title}
                        className="rounded border"
                        style={{ width: 52, height: 38, objectFit: 'cover' }}
                      />
                      <div className="fw-semibold">{post.title}</div>
                    </div>
                  </td>
                  <td>
                    <Badge bg="light" text="dark">
                      {post.category || 'News'}
                    </Badge>
                  </td>
                  <td>
                    <Form.Check type="switch" checked={post.isPublished} onChange={() => togglePublish(post)} />
                  </td>
                  <td className="fs-12 text-muted">{new Date(post.createdAt).toLocaleDateString()}</td>
                  <td>
                    <div className="d-flex gap-1">
                      <a href={`/blog/${post.slug}`} target="_blank" rel="noreferrer" className="btn btn-sm btn-light">
                        <IconifyIcon icon="ri:eye-line" />
                      </a>
                      <Link href={`/admin/post/create?edit=${post.id}`} className="btn btn-sm btn-soft-primary">
                        <IconifyIcon icon="ri:edit-line" />
                      </Link>
                      <Button size="sm" variant="soft-danger" onClick={() => handleDelete(post)}>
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
