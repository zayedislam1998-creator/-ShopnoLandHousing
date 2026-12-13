'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Button, Card, CardBody, CardHeader, Col, Form, Row } from 'react-bootstrap'
import { toast } from 'react-toastify'

type ReferrerOption = {
  id: string
  name: string
  referralCode: string | null
}

export default function AddCustomerClient({ referrers }: { referrers: ReferrerOption[] }) {
  const router = useRouter()
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [role, setRole] = useState<'CUSTOMER' | 'VENDOR'>('CUSTOMER')
  const [password, setPassword] = useState('')
  const [referredById, setReferredById] = useState('')
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await fetch('/api/admin/customers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName,
          lastName,
          email,
          phone,
          role,
          password: password || undefined,
          referredById: referredById || null,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Could not create customer')
      toast.success('Member created with referral code!')
      router.push('/admin/customers/list-view')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create customer')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card>
      <CardHeader className="d-flex justify-content-between align-items-center">
        <h4 className="mb-0">Add Customer or Vendor</h4>
        <Link href="/admin/customers/list-view" className="btn btn-sm btn-outline-secondary">
          Back to List
        </Link>
      </CardHeader>
      <CardBody>
        <Form onSubmit={handleSubmit}>
          <Row className="g-3">
            <Col md={6}>
              <Form.Group>
                <Form.Label>First Name *</Form.Label>
                <Form.Control required value={firstName} onChange={(e) => setFirstName(e.target.value)} />
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group>
                <Form.Label>Last Name</Form.Label>
                <Form.Control value={lastName} onChange={(e) => setLastName(e.target.value)} />
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group>
                <Form.Label>Email *</Form.Label>
                <Form.Control type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group>
                <Form.Label>Phone</Form.Label>
                <Form.Control value={phone} onChange={(e) => setPhone(e.target.value)} />
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group>
                <Form.Label>Account Role</Form.Label>
                <Form.Select value={role} onChange={(e) => setRole(e.target.value as 'CUSTOMER' | 'VENDOR')}>
                  <option value="CUSTOMER">Customer (Buyer / Renter)</option>
                  <option value="VENDOR">Vendor (Property Owner)</option>
                </Form.Select>
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group>
                <Form.Label>Referred By (Upline)</Form.Label>
                <Form.Select value={referredById} onChange={(e) => setReferredById(e.target.value)}>
                  <option value="">None (Direct)</option>
                  {referrers.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} {r.referralCode ? `(${r.referralCode})` : ''}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group>
                <Form.Label>Initial Password (Optional)</Form.Label>
                <Form.Control
                  type="password"
                  placeholder="Min 6 chars (or auto default)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </Form.Group>
            </Col>
          </Row>
          <div className="mt-4">
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Create Account'}
            </Button>
          </div>
        </Form>
      </CardBody>
    </Card>
  )
}
