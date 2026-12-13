'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Button, Card, CardBody, CardHeader, Col, Form, Row, Spinner } from 'react-bootstrap'
import { toast } from 'react-toastify'
import MediaPickerModal from '@admin/components/media/MediaPickerModal'
import IconifyIcon from '@admin/components/wrappers/IconifyIcon'

export default function AgentFormClient() {
  const router = useRouter()
  const editId = useSearchParams().get('edit')

  const [loading, setLoading] = useState(Boolean(editId))
  const [saving, setSaving] = useState(false)
  const [showPicker, setShowPicker] = useState(false)

  const [name, setName] = useState('')
  const [designation, setDesignation] = useState('Property Advisor')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [photoUrl, setPhotoUrl] = useState('')
  const [experience, setExperience] = useState('3')
  const [sortOrder, setSortOrder] = useState('1')
  const [bio, setBio] = useState('')
  const [facebook, setFacebook] = useState('')
  const [linkedin, setLinkedin] = useState('')
  const [isActive, setIsActive] = useState(true)

  useEffect(() => {
    if (!editId) return
    ;(async () => {
      try {
        const res = await fetch(`/api/admin/agents/${editId}`)
        const data = await res.json()
        if (!res.ok) throw new Error(data.error || 'Not found')
        const a = data.item
        setName(a.name ?? '')
        setDesignation(a.designation ?? '')
        setPhone(a.phone ?? '')
        setEmail(a.email ?? '')
        setPhotoUrl(a.photoUrl ?? '')
        setExperience(String(a.experience ?? 0))
        setSortOrder(String(a.sortOrder ?? 0))
        setBio(a.bio ?? '')
        setFacebook(a.socialLinks?.facebook ?? '')
        setLinkedin(a.socialLinks?.linkedin ?? '')
        setIsActive(a.isActive !== false)
      } catch {
        toast.error('Failed to load agent')
      } finally {
        setLoading(false)
      }
    })()
  }, [editId])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await fetch(editId ? `/api/admin/agents/${editId}` : '/api/admin/agents', {
        method: editId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          designation,
          phone,
          email,
          photoUrl,
          experience: Number(experience) || 0,
          sortOrder: Number(sortOrder) || 0,
          bio,
          isActive,
          socialLinks: { facebook, linkedin },
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Save failed')
      toast.success(editId ? 'Team member updated!' : 'Team member added!')
      router.push('/admin/agents/list-view')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed')
    } finally {
      setSaving(false)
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
      <Form onSubmit={handleSubmit}>
        <Row className="g-3">
          <Col lg={8}>
            <Card>
              <CardHeader className="d-flex justify-content-between align-items-center">
                <h5 className="card-title mb-0">{editId ? 'Edit Team Member' : 'Add Team Member'}</h5>
                <Link href="/admin/agents/list-view" className="btn btn-sm btn-light">
                  Back to List
                </Link>
              </CardHeader>
              <CardBody>
                <Row className="g-3">
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>Full Name *</Form.Label>
                      <Form.Control required value={name} onChange={(e) => setName(e.target.value)} />
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>Designation *</Form.Label>
                      <Form.Control required value={designation} onChange={(e) => setDesignation(e.target.value)} />
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>Phone</Form.Label>
                      <Form.Control value={phone} onChange={(e) => setPhone(e.target.value)} />
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>Email</Form.Label>
                      <Form.Control type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>Experience (Years)</Form.Label>
                      <Form.Control type="number" value={experience} onChange={(e) => setExperience(e.target.value)} />
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>Display Order</Form.Label>
                      <Form.Control type="number" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} />
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>Facebook URL</Form.Label>
                      <Form.Control value={facebook} onChange={(e) => setFacebook(e.target.value)} />
                    </Form.Group>
                  </Col>
                  <Col md={6}>
                    <Form.Group>
                      <Form.Label>LinkedIn URL</Form.Label>
                      <Form.Control value={linkedin} onChange={(e) => setLinkedin(e.target.value)} />
                    </Form.Group>
                  </Col>
                  <Col md={12}>
                    <Form.Group>
                      <Form.Label>Short Bio</Form.Label>
                      <Form.Control as="textarea" rows={3} value={bio} onChange={(e) => setBio(e.target.value)} />
                    </Form.Group>
                  </Col>
                </Row>
              </CardBody>
            </Card>
          </Col>

          <Col lg={4}>
            <Card className="mb-3">
              <CardHeader className="d-flex justify-content-between align-items-center">
                <h5 className="card-title mb-0">Profile Photo</h5>
                <Button size="sm" variant="primary" onClick={() => setShowPicker(true)}>
                  <IconifyIcon icon="ri:folder-image-line" className="me-1" />
                  Choose
                </Button>
              </CardHeader>
              <CardBody className="text-center">
                {photoUrl ? (
                  <img
                    src={photoUrl}
                    alt={name || 'Agent'}
                    className="rounded mb-2 border"
                    style={{ width: '100%', maxHeight: 220, objectFit: 'cover' }}
                  />
                ) : (
                  <div className="py-5 bg-light rounded text-muted">No photo chosen</div>
                )}
                <Form.Check
                  type="switch"
                  id="agent-active"
                  className="text-start mt-2"
                  label="Show on Public Site"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
              </CardBody>
            </Card>

            <Button type="submit" variant="primary" size="lg" className="w-100" disabled={saving}>
              {saving ? 'Saving...' : editId ? 'Update Member' : 'Save Member'}
            </Button>
          </Col>
        </Row>
      </Form>

      <MediaPickerModal
        show={showPicker}
        onHide={() => setShowPicker(false)}
        initialFolder="team"
        onSelect={(items) => {
          if (items[0]) setPhotoUrl(items[0].url)
        }}
      />
    </>
  )
}
