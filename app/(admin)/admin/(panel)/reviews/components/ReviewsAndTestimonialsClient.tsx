'use client'

import { useEffect, useState } from 'react'
import { Badge, Button, Card, CardBody, CardHeader, Col, Form, Modal, Nav, Row, Spinner, Tab } from 'react-bootstrap'
import { toast } from 'react-toastify'
import AdminPagination from '@admin/components/AdminPagination'
import MediaPickerModal from '@admin/components/media/MediaPickerModal'
import IconifyIcon from '@admin/components/wrappers/IconifyIcon'

type TestimonialRow = {
  id: string
  clientName: string
  clientRole: string | null
  quote: string
  rating: number
  avatarUrl: string | null
  isActive: boolean
}

type ReviewRow = {
  id: string
  authorName: string
  authorEmail: string | null
  rating: number
  comment: string
  status: 'PENDING' | 'PUBLISHED' | 'REJECTED'
  createdAt: string
  property: { id: string; title: string; slug: string }
}

export default function ReviewsAndTestimonialsClient() {
  const [testimonials, setTestimonials] = useState<TestimonialRow[]>([])
  const [reviews, setReviews] = useState<ReviewRow[]>([])
  const [loading, setLoading] = useState(true)
  const [testimonialPage, setTestimonialPage] = useState(1)
  const [reviewPage, setReviewPage] = useState(1)
  const PAGE_SIZE = 12
  const safeTestimonialPage = Math.min(testimonialPage, Math.max(1, Math.ceil(testimonials.length / PAGE_SIZE)))
  const safeReviewPage = Math.min(reviewPage, Math.max(1, Math.ceil(reviews.length / PAGE_SIZE)))
  const paginatedTestimonials = testimonials.slice((safeTestimonialPage - 1) * PAGE_SIZE, safeTestimonialPage * PAGE_SIZE)
  const paginatedReviews = reviews.slice((safeReviewPage - 1) * PAGE_SIZE, safeReviewPage * PAGE_SIZE)

  const [showAdd, setShowAdd] = useState(false)
  const [showPicker, setShowPicker] = useState(false)
  const [clientName, setClientName] = useState('')
  const [clientRole, setClientRole] = useState('Homeowner')
  const [quote, setQuote] = useState('')
  const [rating, setRating] = useState('5')
  const [avatarUrl, setAvatarUrl] = useState('')
  const [saving, setSaving] = useState(false)

  const loadAll = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/reviews')
      const data = await res.json()
      if (!res.ok) throw new Error('Failed')
      setTestimonials(data.testimonials ?? [])
      setReviews(data.reviews ?? [])
    } catch {
      toast.error('Could not load testimonials & reviews')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Fetch reviews and testimonials on entry.
    loadAll()
  }, [])

  const handleCreateTestimonial = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await fetch('/api/admin/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientName,
          clientRole,
          quote,
          rating: Number(rating) || 5,
          avatarUrl,
        }),
      })
      if (!res.ok) throw new Error('Failed')
      toast.success('Testimonial added!')
      setShowAdd(false)
      setClientName('')
      setQuote('')
      setAvatarUrl('')
      loadAll()
    } catch {
      toast.error('Failed to add testimonial')
    } finally {
      setSaving(false)
    }
  }

  const toggleTestimonial = async (row: TestimonialRow) => {
    const res = await fetch(`/api/admin/reviews/${row.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !row.isActive }),
    })
    if (res.ok) {
      setTestimonials((prev) => prev.map((t) => (t.id === row.id ? { ...t, isActive: !t.isActive } : t)))
      toast.success('Updated')
    }
  }

  const deleteTestimonial = async (id: string) => {
    if (!confirm('Delete this testimonial?')) return
    const res = await fetch(`/api/admin/reviews/${id}`, { method: 'DELETE' })
    if (res.ok) {
      toast.success('Deleted')
      loadAll()
    }
  }

  const updateReviewStatus = async (id: string, status: ReviewRow['status']) => {
    const res = await fetch(`/api/admin/reviews/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind: 'review', status }),
    })
    if (res.ok) {
      setReviews((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)))
      toast.success('Review status updated')
    }
  }

  const deleteReview = async (id: string) => {
    if (!confirm('Delete this review?')) return
    const res = await fetch(`/api/admin/reviews/${id}?kind=review`, { method: 'DELETE' })
    if (res.ok) {
      toast.success('Deleted')
      loadAll()
    }
  }

  if (loading) {
    return (
      <div className="text-center py-5">
        <Spinner animation="border" variant="primary" />
      </div>
    )
  }

  return (
    <>
      <Tab.Container defaultActiveKey="testimonials">
        <Card>
          <CardHeader className="d-flex flex-wrap justify-content-between align-items-center gap-2">
            <Nav variant="pills">
              <Nav.Item>
                <Nav.Link eventKey="testimonials">Homepage Testimonials ({testimonials.length})</Nav.Link>
              </Nav.Item>
              <Nav.Item>
                <Nav.Link eventKey="reviews">Property Reviews ({reviews.length})</Nav.Link>
              </Nav.Item>
            </Nav>
            <Button size="sm" variant="primary" onClick={() => setShowAdd(true)}>
              <IconifyIcon icon="ri:add-line" className="me-1" />
              Add Testimonial
            </Button>
          </CardHeader>

          <CardBody>
            <Tab.Content>
              <Tab.Pane eventKey="testimonials">
                {testimonials.length === 0 ? (
                  <div className="text-center text-muted py-4">No custom testimonials yet.</div>
                ) : (
                  <Row className="g-3">
                    {paginatedTestimonials.map((item) => (
                      <Col key={item.id} md={6} xl={4}>
                        <div className="border rounded p-3 h-100 d-flex flex-column justify-content-between">
                          <div>
                            <div className="d-flex align-items-center gap-2 mb-2">
                              <img
                                src={item.avatarUrl || '/uploads/hero/fd50f377-f504-4f84-8ec0-e70650cde3a6-shopno-banner-1.jpg'}
                                alt={item.clientName}
                                className="rounded-circle border"
                                style={{ width: 42, height: 42, objectFit: 'cover' }}
                              />
                              <div>
                                <div className="fw-semibold">{item.clientName}</div>
                                <div className="text-muted fs-12">{item.clientRole || 'Client'}</div>
                              </div>
                              <Badge bg="warning" text="dark" className="ms-auto">
                                ★ {item.rating}
                              </Badge>
                            </div>
                            <p className="fs-13 text-muted mb-2">{item.quote}</p>
                          </div>
                          <div className="d-flex justify-content-between align-items-center pt-2 border-top">
                            <Form.Check
                              type="switch"
                              label="Active"
                              checked={item.isActive}
                              onChange={() => toggleTestimonial(item)}
                            />
                            <Button size="sm" variant="soft-danger" onClick={() => deleteTestimonial(item.id)}>
                              <IconifyIcon icon="ri:delete-bin-line" />
                            </Button>
                          </div>
                        </div>
                      </Col>
                    ))}
                  </Row>
                )}
                <AdminPagination page={safeTestimonialPage} totalItems={testimonials.length} pageSize={12} onPageChange={setTestimonialPage} />
              </Tab.Pane>

              <Tab.Pane eventKey="reviews">
                {reviews.length === 0 ? (
                  <div className="text-center text-muted py-4">No property reviews submitted yet.</div>
                ) : (
                  <div className="table-responsive">
                    <table className="table align-middle mb-0">
                      <thead>
                        <tr>
                          <th>Author</th>
                          <th>Property</th>
                          <th>Rating</th>
                          <th>Comment</th>
                          <th>Status</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {paginatedReviews.map((rev) => (
                          <tr key={rev.id}>
                            <td>{rev.authorName}</td>
                            <td>{rev.property.title}</td>
                            <td>★ {rev.rating}</td>
                            <td style={{ maxWidth: 280 }}>{rev.comment}</td>
                            <td>
                              <Form.Select
                                size="sm"
                                value={rev.status}
                                onChange={(e) => updateReviewStatus(rev.id, e.target.value as ReviewRow['status'])}
                              >
                                <option value="PENDING">PENDING</option>
                                <option value="PUBLISHED">PUBLISHED</option>
                                <option value="REJECTED">REJECTED</option>
                              </Form.Select>
                            </td>
                            <td>
                              <Button size="sm" variant="soft-danger" onClick={() => deleteReview(rev.id)}>
                                <IconifyIcon icon="ri:delete-bin-line" />
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                <AdminPagination page={safeReviewPage} totalItems={reviews.length} pageSize={12} onPageChange={setReviewPage} />
              </Tab.Pane>
            </Tab.Content>
          </CardBody>
        </Card>
      </Tab.Container>

      <Modal show={showAdd} onHide={() => setShowAdd(false)} centered>
        <Form onSubmit={handleCreateTestimonial}>
          <Modal.Header closeButton>
            <Modal.Title>Add Client Testimonial</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <Form.Group className="mb-2">
              <Form.Label>Client Name *</Form.Label>
              <Form.Control required value={clientName} onChange={(e) => setClientName(e.target.value)} />
            </Form.Group>
            <Row className="g-2 mb-2">
              <Col xs={8}>
                <Form.Group>
                  <Form.Label>Role / City</Form.Label>
                  <Form.Control value={clientRole} onChange={(e) => setClientRole(e.target.value)} />
                </Form.Group>
              </Col>
              <Col xs={4}>
                <Form.Group>
                  <Form.Label>Rating</Form.Label>
                  <Form.Select value={rating} onChange={(e) => setRating(e.target.value)}>
                    {[5, 4, 3, 2, 1].map((r) => (
                      <option key={r} value={r}>
                        {r} Stars
                      </option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </Col>
            </Row>
            <Form.Group className="mb-2">
              <Form.Label>Feedback Quote *</Form.Label>
              <Form.Control as="textarea" rows={3} required value={quote} onChange={(e) => setQuote(e.target.value)} />
            </Form.Group>
            <div className="d-flex align-items-center gap-2 mt-2">
              {avatarUrl && (
                <img src={avatarUrl} alt="Avatar" className="rounded-circle" style={{ width: 38, height: 38, objectFit: 'cover' }} />
              )}
              <Button size="sm" variant="outline-primary" onClick={() => setShowPicker(true)}>
                Choose Avatar from File Manager
              </Button>
            </div>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="light" onClick={() => setShowAdd(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Testimonial'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      <MediaPickerModal
        show={showPicker}
        onHide={() => setShowPicker(false)}
        initialFolder="testimonial"
        onSelect={(items) => {
          if (items[0]) setAvatarUrl(items[0].url)
        }}
      />
    </>
  )
}
