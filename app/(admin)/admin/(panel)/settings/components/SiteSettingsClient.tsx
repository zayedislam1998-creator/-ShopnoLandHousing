'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Button, Card, CardBody, CardHeader, Col, Form, Nav, Row, Spinner, Tab } from 'react-bootstrap'
import { toast } from 'react-toastify'
import MediaPickerModal from '@admin/components/media/MediaPickerModal'
import PhotoEditorModal from '@admin/components/media/PhotoEditorModal'
import IconifyIcon from '@admin/components/wrappers/IconifyIcon'
import type { PublicSiteSettings } from '@/lib/site-settings'

type PickerField =
  | { group: 'root'; key: 'logoUrl' | 'logoLightUrl' | 'faviconUrl' }
  | { group: 'aboutConfig'; key: 'primaryImage' | 'secondaryImage' }
  | { group: 'seoMeta'; key: 'ogImage' }
  | null

export default function SiteSettingsClient({
  initialSettings,
  isAdmin = false,
}: {
  initialSettings: PublicSiteSettings
  isAdmin?: boolean
}) {
  const router = useRouter()
  const [form, setForm] = useState<PublicSiteSettings>(initialSettings)
  const [saving, setSaving] = useState(false)
  const [pickerTarget, setPickerTarget] = useState<PickerField>(null)
  const [logoEditorKey, setLogoEditorKey] = useState<'logoUrl' | 'logoLightUrl' | 'faviconUrl' | null>(null)
  const [logoDims, setLogoDims] = useState<Record<string, string>>({})
  const [smtpForm, setSmtpForm] = useState({
    enabled: false,
    host: '',
    port: '587',
    secure: false,
    user: '',
    password: '',
    hasPassword: false,
    fromEmail: '',
    fromName: 'Shopno Green City Ltd.',
  })
  const [smtpLoaded, setSmtpLoaded] = useState(false)
  const [smtpSaving, setSmtpSaving] = useState(false)
  const [smtpTesting, setSmtpTesting] = useState(false)
  const [smtpTestRecipient, setSmtpTestRecipient] = useState('')

  useEffect(() => {
    if (!isAdmin) return
    fetch('/api/admin/settings/smtp')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data?.smtp) return
        setSmtpForm({
          enabled: Boolean(data.smtp.enabled),
          host: data.smtp.host ?? '',
          port: String(data.smtp.port ?? 587),
          secure: Boolean(data.smtp.secure),
          user: data.smtp.user ?? '',
          password: '',
          hasPassword: Boolean(data.smtp.hasPassword),
          fromEmail: data.smtp.fromEmail ?? '',
          fromName: data.smtp.fromName ?? 'Shopno Green City Ltd.',
        })
        setSmtpLoaded(true)
      })
      .catch(() => {})
  }, [isAdmin])

  const handleSaveSmtp = async () => {
    setSmtpSaving(true)
    try {
      const res = await fetch('/api/admin/settings/smtp', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          enabled: smtpForm.enabled,
          host: smtpForm.host,
          port: Number(smtpForm.port) || 587,
          secure: smtpForm.secure,
          user: smtpForm.user,
          ...(smtpForm.password ? { password: smtpForm.password } : {}),
          fromEmail: smtpForm.fromEmail,
          fromName: smtpForm.fromName,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Could not save SMTP settings')
      setSmtpForm((prev) => ({
        ...prev,
        password: '',
        hasPassword: Boolean(data.smtp?.hasPassword),
      }))
      toast.success('SMTP settings saved securely in database.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'SMTP save failed')
    } finally {
      setSmtpSaving(false)
    }
  }

  const handleTestSmtp = async () => {
    setSmtpTesting(true)
    try {
      const res = await fetch('/api/admin/settings/smtp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: smtpTestRecipient.trim() || undefined }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Test email failed')
      toast.success(`Test email sent to ${data.to}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Test email failed')
    } finally {
      setSmtpTesting(false)
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Save failed')
      if (data.settings) setForm(data.settings)

      router.refresh()
      toast.success('Site settings saved.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  const getSelectedPickerUrl = (): string[] => {
    if (!pickerTarget) return []
    if (pickerTarget.group === 'root') {
      const val = form[pickerTarget.key]
      return val ? [val] : []
    }
    if (pickerTarget.group === 'aboutConfig') {
      const val = form.aboutConfig[pickerTarget.key]
      return val ? [val] : []
    }
    const val = form.seoMeta[pickerTarget.key]
    return val ? [val] : []
  }

  return (
    <>
      <Form onSubmit={handleSave}>
        <Tab.Container defaultActiveKey="branding">
          <Card>
            <CardHeader className="d-flex flex-wrap justify-content-between align-items-center gap-2 pb-2">
              <Nav variant="pills" className="gap-1">
                <Nav.Item>
                  <Nav.Link eventKey="branding">
                    <IconifyIcon icon="ri:image-edit-line" className="me-1" />
                    Brand &amp; Logos
                  </Nav.Link>
                </Nav.Item>
                <Nav.Item>
                  <Nav.Link eventKey="contact">
                    <IconifyIcon icon="ri:phone-line" className="me-1" />
                    Contact Info
                  </Nav.Link>
                </Nav.Item>
                <Nav.Item>
                  <Nav.Link eventKey="about">
                    <IconifyIcon icon="ri:information-line" className="me-1" />
                    About Us
                  </Nav.Link>
                </Nav.Item>
                <Nav.Item>
                  <Nav.Link eventKey="layout">
                    <IconifyIcon icon="ri:layout-top-line" className="me-1" />
                    Header, Footer &amp; Socials
                  </Nav.Link>
                </Nav.Item>
                <Nav.Item>
                  <Nav.Link eventKey="seo">
                    <IconifyIcon icon="ri:search-eye-line" className="me-1" />
                    SEO &amp; Meta
                  </Nav.Link>
                </Nav.Item>
                {isAdmin && (
                  <Nav.Item>
                    <Nav.Link eventKey="smtp">
                      <IconifyIcon icon="ri:mail-settings-line" className="me-1" />
                      Email / SMTP
                    </Nav.Link>
                  </Nav.Item>
                )}
              </Nav>

              <Button type="submit" variant="primary" disabled={saving}>
                {saving ? <Spinner size="sm" animation="border" className="me-1" /> : <IconifyIcon icon="ri:save-line" className="me-1" />}
                {saving ? 'Saving...' : 'Save All Settings'}
              </Button>
            </CardHeader>

            <CardBody>
              <Tab.Content>
                {/* TAB 1: BRAND & LOGOS */}
                <Tab.Pane eventKey="branding">
                  <Row className="g-3">
                    <Col md={6}>
                      <Form.Group>
                        <Form.Label>Site / Company Name *</Form.Label>
                        <Form.Control
                          required
                          value={form.siteName}
                          onChange={(e) => setForm({ ...form, siteName: e.target.value })}
                        />
                      </Form.Group>
                    </Col>
                    <Col md={6}>
                      <Form.Group>
                        <Form.Label>Tagline / Slogan</Form.Label>
                        <Form.Control
                          value={form.tagline}
                          onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                        />
                      </Form.Group>
                    </Col>
                    <Col md={6}>
                      <Form.Group>
                        <Form.Label>Currency Code</Form.Label>
                        <Form.Select
                          value={form.currencyCode}
                          onChange={(e) => {
                            const code = e.target.value
                            setForm({
                              ...form,
                              currencyCode: code,
                              currencySign: code === 'BDT' ? '৳' : code === 'USD' ? '$' : '€',
                            })
                          }}
                        >
                          <option value="BDT">BDT (৳)</option>
                          <option value="USD">USD ($)</option>
                          <option value="EUR">EUR (€)</option>
                        </Form.Select>
                      </Form.Group>
                    </Col>
                    <Col md={6}>
                      <Form.Group>
                        <Form.Label>Currency Symbol</Form.Label>
                        <Form.Control
                          value={form.currencySign}
                          onChange={(e) => setForm({ ...form, currencySign: e.target.value })}
                        />
                      </Form.Group>
                    </Col>

                    {(
                      [
                        {
                          key: 'logoUrl',
                          label: 'Primary Logo (Header & Mobile Menu)',
                          hint: 'Loaded directly in the main navbar overlay badge & mobile drawer.',
                          recommended: 'Recommended: Square 200×200px (1:1) or 320×100px • PNG/WebP',
                        },
                        {
                          key: 'logoLightUrl',
                          label: 'Light / Footer Logo (Dark Footer)',
                          hint: 'Used on dark-background footer styles.',
                          recommended: 'Recommended: Square 200×200px (1:1) or 320×100px • Light PNG',
                        },
                        {
                          key: 'faviconUrl',
                          label: 'Browser Tab Favicon',
                          hint: 'Shown beside the site name in the admin sidebar, in browser tabs and in bookmarks.',
                          recommended: 'Recommended: 64×64px or 32×32px (1:1 Square PNG)',
                        },
                      ] as const
                    ).map(({ key, label, hint, recommended }) => (
                      <Col md={4} key={key}>
                        <div className="border rounded p-3 h-100 bg-light-subtle d-flex flex-column justify-content-between">
                          <div>
                            <div className="fw-semibold mb-1">{label}</div>
                            <div className="text-muted fs-11 mb-1">{hint}</div>
                            <div className="text-primary fw-medium fs-11 mb-2">
                              <IconifyIcon icon="ri:sparkling-line" className="me-1" />
                              {recommended}
                            </div>
                            <div
                              className="bg-white border rounded d-flex align-items-center justify-content-center p-2 mb-2 position-relative"
                              style={{ height: 76 }}
                            >
                              {form[key] ? (
                                <img
                                  src={form[key]}
                                  alt={label}
                                  style={{ maxHeight: 56, maxWidth: '100%', objectFit: 'contain' }}
                                  onLoad={(e) => {
                                    const imgEl = e.currentTarget
                                    if (imgEl.naturalWidth && imgEl.naturalHeight) {
                                      setLogoDims((prev) => ({
                                        ...prev,
                                        [key]: `${imgEl.naturalWidth}×${imgEl.naturalHeight}px`,
                                      }))
                                    }
                                  }}
                                />
                              ) : (
                                <span className="text-muted fs-12">No image</span>
                              )}
                              {logoDims[key] && (
                                <span
                                  className="badge bg-dark bg-opacity-75 position-absolute bottom-0 end-0 m-1"
                                  style={{ fontSize: 10 }}
                                >
                                  {logoDims[key]}
                                </span>
                              )}
                            </div>
                            <div className="text-muted fs-11 text-truncate mb-2">{form[key]}</div>
                          </div>
                          <div className="d-flex gap-2">
                            <Button
                              size="sm"
                              variant="outline-primary"
                              className="flex-grow-1"
                              onClick={() => setPickerTarget({ group: 'root', key })}
                            >
                              <IconifyIcon icon="ri:folder-image-line" className="me-1" />
                              Choose
                            </Button>
                            {form[key] && !form[key].toLowerCase().split('?')[0].endsWith('.svg') && form[key].startsWith('/') && (
                              <Button
                                size="sm"
                                variant="outline-secondary"
                                onClick={() => setLogoEditorKey(key)}
                                title="Crop & Resize Logo to Recommended Size"
                              >
                                <IconifyIcon icon="ri:crop-line" className="me-1" />
                                Crop / Fit
                              </Button>
                            )}
                          </div>
                        </div>
                      </Col>
                    ))}
                  </Row>
                </Tab.Pane>

                {/* TAB 2: CONTACT INFO */}
                <Tab.Pane eventKey="contact">
                  <Row className="g-3">
                    <Col md={6}>
                      <Form.Group>
                        <Form.Label>Primary Phone (Global — Header, Footer, Contact)</Form.Label>
                        <Form.Control
                          value={form.phone}
                          onChange={(e) => setForm({ ...form, phone: e.target.value })}
                          placeholder="01639-725217"
                        />
                      </Form.Group>
                    </Col>
                    <Col md={6}>
                      <Form.Group>
                        <Form.Label>Secondary Phone / WhatsApp</Form.Label>
                        <Form.Control
                          value={form.contactConfig.secondaryPhone ?? ''}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              contactConfig: { ...form.contactConfig, secondaryPhone: e.target.value },
                            })
                          }
                        />
                      </Form.Group>
                    </Col>
                    <Col md={6}>
                      <Form.Group>
                        <Form.Label>Primary Email (Global — Header, Footer, Contact)</Form.Label>
                        <Form.Control
                          type="email"
                          value={form.email}
                          onChange={(e) => setForm({ ...form, email: e.target.value })}
                        />
                      </Form.Group>
                    </Col>
                    <Col md={6}>
                      <Form.Group>
                        <Form.Label>Sales / Support Email</Form.Label>
                        <Form.Control
                          type="email"
                          value={form.contactConfig.salesEmail ?? ''}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              contactConfig: { ...form.contactConfig, salesEmail: e.target.value },
                            })
                          }
                        />
                      </Form.Group>
                    </Col>
                    <Col md={6}>
                      <Form.Group>
                        <Form.Label>Website Display Domain</Form.Label>
                        <Form.Control
                          value={form.contactConfig.websiteUrl ?? ''}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              contactConfig: { ...form.contactConfig, websiteUrl: e.target.value },
                            })
                          }
                        />
                      </Form.Group>
                    </Col>
                    <Col md={6}>
                      <Form.Group>
                        <Form.Label>Google Map Direct Link</Form.Label>
                        <Form.Control
                          value={form.contactConfig.googleMapUrl ?? ''}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              contactConfig: { ...form.contactConfig, googleMapUrl: e.target.value },
                            })
                          }
                        />
                      </Form.Group>
                    </Col>
                    <Col md={12}>
                      <Form.Group>
                        <Form.Label>Head Office Address (Global)</Form.Label>
                        <Form.Control
                          value={form.address}
                          onChange={(e) => setForm({ ...form, address: e.target.value })}
                        />
                      </Form.Group>
                    </Col>
                    <Col md={12}>
                      <Form.Group>
                        <Form.Label>Google Map Embed URL (iframe src on Contact Page)</Form.Label>
                        <Form.Control
                          value={form.contactConfig.googleMapEmbedUrl ?? ''}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              contactConfig: { ...form.contactConfig, googleMapEmbedUrl: e.target.value },
                            })
                          }
                        />
                      </Form.Group>
                    </Col>
                  </Row>
                </Tab.Pane>

                {/* TAB 3: ABOUT US */}
                <Tab.Pane eventKey="about">
                  <Row className="g-3">
                    <Col md={4}>
                      <Form.Group>
                        <Form.Label>About Eyebrow Label</Form.Label>
                        <Form.Control
                          value={form.aboutConfig.eyebrow ?? ''}
                          onChange={(e) =>
                            setForm({ ...form, aboutConfig: { ...form.aboutConfig, eyebrow: e.target.value } })
                          }
                        />
                      </Form.Group>
                    </Col>
                    <Col md={8}>
                      <Form.Group>
                        <Form.Label>About Main Heading</Form.Label>
                        <Form.Control
                          value={form.aboutConfig.heading ?? ''}
                          onChange={(e) =>
                            setForm({ ...form, aboutConfig: { ...form.aboutConfig, heading: e.target.value } })
                          }
                        />
                      </Form.Group>
                    </Col>
                    <Col md={12}>
                      <Form.Group>
                        <Form.Label>Company Story / Description</Form.Label>
                        <Form.Control
                          as="textarea"
                          rows={3}
                          value={form.aboutConfig.description ?? ''}
                          onChange={(e) =>
                            setForm({ ...form, aboutConfig: { ...form.aboutConfig, description: e.target.value } })
                          }
                        />
                      </Form.Group>
                    </Col>
                    <Col md={6}>
                      <Form.Group>
                        <Form.Label>Our Mission</Form.Label>
                        <Form.Control
                          as="textarea"
                          rows={2}
                          value={form.aboutConfig.mission ?? ''}
                          onChange={(e) =>
                            setForm({ ...form, aboutConfig: { ...form.aboutConfig, mission: e.target.value } })
                          }
                        />
                      </Form.Group>
                    </Col>
                    <Col md={6}>
                      <Form.Group>
                        <Form.Label>Our Vision</Form.Label>
                        <Form.Control
                          as="textarea"
                          rows={2}
                          value={form.aboutConfig.vision ?? ''}
                          onChange={(e) =>
                            setForm({ ...form, aboutConfig: { ...form.aboutConfig, vision: e.target.value } })
                          }
                        />
                      </Form.Group>
                    </Col>

                    <Col md={2}>
                      <Form.Group>
                        <Form.Label>Stat 1 Value</Form.Label>
                        <Form.Control
                          value={form.aboutConfig.stat1Value ?? ''}
                          onChange={(e) =>
                            setForm({ ...form, aboutConfig: { ...form.aboutConfig, stat1Value: e.target.value } })
                          }
                        />
                      </Form.Group>
                    </Col>
                    <Col md={2}>
                      <Form.Group>
                        <Form.Label>Stat 1 Label</Form.Label>
                        <Form.Control
                          value={form.aboutConfig.stat1Label ?? ''}
                          onChange={(e) =>
                            setForm({ ...form, aboutConfig: { ...form.aboutConfig, stat1Label: e.target.value } })
                          }
                        />
                      </Form.Group>
                    </Col>
                    <Col md={2}>
                      <Form.Group>
                        <Form.Label>Stat 2 Value</Form.Label>
                        <Form.Control
                          value={form.aboutConfig.stat2Value ?? ''}
                          onChange={(e) =>
                            setForm({ ...form, aboutConfig: { ...form.aboutConfig, stat2Value: e.target.value } })
                          }
                        />
                      </Form.Group>
                    </Col>
                    <Col md={2}>
                      <Form.Group>
                        <Form.Label>Stat 2 Label</Form.Label>
                        <Form.Control
                          value={form.aboutConfig.stat2Label ?? ''}
                          onChange={(e) =>
                            setForm({ ...form, aboutConfig: { ...form.aboutConfig, stat2Label: e.target.value } })
                          }
                        />
                      </Form.Group>
                    </Col>
                    <Col md={2}>
                      <Form.Group>
                        <Form.Label>Stat 3 Value</Form.Label>
                        <Form.Control
                          value={form.aboutConfig.stat3Value ?? ''}
                          onChange={(e) =>
                            setForm({ ...form, aboutConfig: { ...form.aboutConfig, stat3Value: e.target.value } })
                          }
                        />
                      </Form.Group>
                    </Col>
                    <Col md={2}>
                      <Form.Group>
                        <Form.Label>Stat 3 Label</Form.Label>
                        <Form.Control
                          value={form.aboutConfig.stat3Label ?? ''}
                          onChange={(e) =>
                            setForm({ ...form, aboutConfig: { ...form.aboutConfig, stat3Label: e.target.value } })
                          }
                        />
                      </Form.Group>
                    </Col>

                    {(['primaryImage', 'secondaryImage'] as const).map((imgKey, idx) => (
                      <Col md={6} key={imgKey}>
                        <div className="border rounded p-2 d-flex align-items-center justify-content-between bg-light-subtle">
                          <div className="d-flex align-items-center gap-2">
                            {form.aboutConfig[imgKey] && (
                              <img
                                src={form.aboutConfig[imgKey]}
                                alt={`About ${idx + 1}`}
                                style={{ width: 60, height: 45, objectFit: 'cover' }}
                                className="rounded border"
                              />
                            )}
                            <span className="fw-medium fs-13">About Image {idx + 1}</span>
                          </div>
                          <Button
                            size="sm"
                            variant="outline-primary"
                            onClick={() => setPickerTarget({ group: 'aboutConfig', key: imgKey })}
                          >
                            Choose
                          </Button>
                        </div>
                      </Col>
                    ))}
                  </Row>
                </Tab.Pane>

                {/* TAB 4: HEADER, FOOTER & SOCIALS */}
                <Tab.Pane eventKey="layout">
                  <Row className="g-3">
                    <Col md={6}>
                      <Form.Group>
                        <Form.Label>Active Header Style (HouseBox 1–5)</Form.Label>
                        <Form.Select
                          value={form.headerStyle}
                          onChange={(e) => setForm({ ...form, headerStyle: Number(e.target.value) })}
                        >
                          {[1, 2, 3, 4, 5].map((n) => (
                            <option key={n} value={n}>
                              Header Style {n} {n === 4 ? '(Default Home 4)' : ''}
                            </option>
                          ))}
                        </Form.Select>
                      </Form.Group>
                    </Col>
                    <Col md={6}>
                      <Form.Group>
                        <Form.Label>Active Footer Style (HouseBox 1–4)</Form.Label>
                        <Form.Select
                          value={form.footerStyle}
                          onChange={(e) => setForm({ ...form, footerStyle: Number(e.target.value) })}
                        >
                          {[1, 2, 3, 4].map((n) => (
                            <option key={n} value={n}>
                              Footer Style {n} {n === 4 ? '(Default Home 4)' : ''}
                            </option>
                          ))}
                        </Form.Select>
                      </Form.Group>
                    </Col>
                    <Col md={12}>
                      <Form.Group>
                        <Form.Label>Footer Short Bio / Description</Form.Label>
                        <Form.Control
                          as="textarea"
                          rows={2}
                          value={form.footerText}
                          onChange={(e) => setForm({ ...form, footerText: e.target.value })}
                        />
                      </Form.Group>
                    </Col>
                    {(['facebook', 'youtube', 'instagram', 'linkedin'] as const).map((key) => (
                      <Col md={6} key={key}>
                        <Form.Group>
                          <Form.Label className="text-capitalize">{key} URL</Form.Label>
                          <Form.Control
                            value={form.socialLinks[key] ?? ''}
                            placeholder={`https://${key}.com/...`}
                            onChange={(e) =>
                              setForm({
                                ...form,
                                socialLinks: { ...form.socialLinks, [key]: e.target.value },
                              })
                            }
                          />
                        </Form.Group>
                      </Col>
                    ))}
                  </Row>
                </Tab.Pane>

                {/* TAB 5: SEO & META */}
                <Tab.Pane eventKey="seo">
                  <Row className="g-3">
                    <Col md={12}>
                      <Form.Group>
                        <Form.Label>Default Meta Title</Form.Label>
                        <Form.Control
                          value={form.seoMeta.title ?? ''}
                          onChange={(e) =>
                            setForm({ ...form, seoMeta: { ...form.seoMeta, title: e.target.value } })
                          }
                        />
                      </Form.Group>
                    </Col>
                    <Col md={12}>
                      <Form.Group>
                        <Form.Label>Default Meta Description</Form.Label>
                        <Form.Control
                          as="textarea"
                          rows={3}
                          value={form.seoMeta.description ?? ''}
                          onChange={(e) =>
                            setForm({ ...form, seoMeta: { ...form.seoMeta, description: e.target.value } })
                          }
                        />
                      </Form.Group>
                    </Col>
                    <Col md={12}>
                      <div className="border rounded p-2 d-flex align-items-center justify-content-between bg-light-subtle">
                        <div className="d-flex align-items-center gap-2">
                          {form.seoMeta.ogImage && (
                            <img
                              src={form.seoMeta.ogImage}
                              alt="OG Share"
                              style={{ width: 64, height: 42, objectFit: 'cover' }}
                              className="rounded border"
                            />
                          )}
                          <span className="fw-medium fs-13">Social Share (OG) Image</span>
                        </div>
                        <Button
                          size="sm"
                          variant="outline-primary"
                          onClick={() => setPickerTarget({ group: 'seoMeta', key: 'ogImage' })}
                        >
                          Choose from File Manager
                        </Button>
                      </div>
                    </Col>
                  </Row>
                </Tab.Pane>

                {isAdmin && (
                  <Tab.Pane eventKey="smtp">
                    <Row className="g-3">
                      <Col md={12}>
                        <div className="alert alert-info mb-1 py-2 small">
                          SMTP credentials are stored encrypted in PostgreSQL (no <code>.env</code> keys required). Leave disabled until you are ready to enable staff password reset and system emails.
                        </div>
                      </Col>
                      <Col md={12}>
                        <Form.Check
                          type="switch"
                          id="smtp-enabled-switch"
                          label="Enable SMTP Email Delivery (Password Reset & System Emails)"
                          checked={smtpForm.enabled}
                          onChange={(e) => setSmtpForm({ ...smtpForm, enabled: e.target.checked })}
                        />
                      </Col>
                      <Col md={6}>
                        <Form.Group>
                          <Form.Label>SMTP Host</Form.Label>
                          <Form.Control
                            placeholder="smtp.hostinger.com or smtp.gmail.com"
                            value={smtpForm.host}
                            onChange={(e) => setSmtpForm({ ...smtpForm, host: e.target.value })}
                          />
                        </Form.Group>
                      </Col>
                      <Col md={3}>
                        <Form.Group>
                          <Form.Label>Port</Form.Label>
                          <Form.Control
                            type="number"
                            min={1}
                            max={65535}
                            value={smtpForm.port}
                            onChange={(e) => setSmtpForm({ ...smtpForm, port: e.target.value })}
                          />
                        </Form.Group>
                      </Col>
                      <Col md={3} className="d-flex align-items-end pb-1">
                        <Form.Check
                          type="switch"
                          id="smtp-secure-switch"
                          label="Use SSL/TLS (Port 465)"
                          checked={smtpForm.secure}
                          onChange={(e) => setSmtpForm({ ...smtpForm, secure: e.target.checked })}
                        />
                      </Col>
                      <Col md={6}>
                        <Form.Group>
                          <Form.Label>SMTP Username</Form.Label>
                          <Form.Control
                            placeholder="noreply@shopnolandhousing.com"
                            value={smtpForm.user}
                            onChange={(e) => setSmtpForm({ ...smtpForm, user: e.target.value })}
                          />
                        </Form.Group>
                      </Col>
                      <Col md={6}>
                        <Form.Group>
                          <Form.Label>
                            SMTP Password / App Password{' '}
                            {smtpForm.hasPassword && (
                              <span className="text-success small fw-normal">(Saved — leave blank to keep current)</span>
                            )}
                          </Form.Label>
                          <Form.Control
                            type="password"
                            autoComplete="new-password"
                            placeholder={smtpForm.hasPassword ? '••••••••••••' : 'Enter SMTP password'}
                            value={smtpForm.password}
                            onChange={(e) => setSmtpForm({ ...smtpForm, password: e.target.value })}
                          />
                        </Form.Group>
                      </Col>
                      <Col md={6}>
                        <Form.Group>
                          <Form.Label>Sender (From) Email</Form.Label>
                          <Form.Control
                            type="email"
                            placeholder="noreply@shopnolandhousing.com"
                            value={smtpForm.fromEmail}
                            onChange={(e) => setSmtpForm({ ...smtpForm, fromEmail: e.target.value })}
                          />
                        </Form.Group>
                      </Col>
                      <Col md={6}>
                        <Form.Group>
                          <Form.Label>Sender Display Name</Form.Label>
                          <Form.Control
                            placeholder="Shopno Green City Ltd."
                            value={smtpForm.fromName}
                            onChange={(e) => setSmtpForm({ ...smtpForm, fromName: e.target.value })}
                          />
                        </Form.Group>
                      </Col>
                      <Col md={12} className="d-flex flex-wrap align-items-center justify-content-between gap-2 pt-2 border-top">
                        <div className="d-flex align-items-center gap-2">
                          <Form.Control
                            size="sm"
                            type="email"
                            placeholder="Test email recipient (optional)"
                            style={{ width: 240 }}
                            value={smtpTestRecipient}
                            onChange={(e) => setSmtpTestRecipient(e.target.value)}
                          />
                          <Button
                            type="button"
                            size="sm"
                            variant="outline-secondary"
                            disabled={!smtpLoaded || smtpTesting || !smtpForm.host || !smtpForm.fromEmail}
                            onClick={handleTestSmtp}
                          >
                            {smtpTesting ? 'Sending...' : 'Send Test Email'}
                          </Button>
                        </div>
                        <Button type="button" variant="success" disabled={smtpSaving} onClick={handleSaveSmtp}>
                          {smtpSaving ? 'Saving SMTP...' : 'Save SMTP Settings'}
                        </Button>
                      </Col>
                    </Row>
                  </Tab.Pane>
                )}
              </Tab.Content>
            </CardBody>
          </Card>
        </Tab.Container>
      </Form>

      <MediaPickerModal
        show={pickerTarget !== null}
        onHide={() => setPickerTarget(null)}
        initialFolder={pickerTarget?.group === 'root' ? 'logo' : pickerTarget?.group === 'aboutConfig' ? 'about' : 'all'}
        selectedUrls={getSelectedPickerUrl()}
        onSelect={(selected) => {
          if (!pickerTarget || selected.length === 0) return
          const chosenUrl = selected[0].url
          if (pickerTarget.group === 'root') {
            setForm((prev) => ({ ...prev, [pickerTarget.key]: chosenUrl }))
          } else if (pickerTarget.group === 'aboutConfig') {
            setForm((prev) => ({
              ...prev,
              aboutConfig: { ...prev.aboutConfig, [pickerTarget.key]: chosenUrl },
            }))
          } else {
            setForm((prev) => ({
              ...prev,
              seoMeta: { ...prev.seoMeta, [pickerTarget.key]: chosenUrl },
            }))
          }
        }}
      />
      <PhotoEditorModal
        show={logoEditorKey !== null}
        imageUrl={logoEditorKey ? form[logoEditorKey] || '' : ''}
        initialTitle={logoEditorKey || 'brand-logo'}
        folder="logo"
        defaultAspect="1:1"
        onHide={() => setLogoEditorKey(null)}
        onSaved={(savedItem) => {
          if (!logoEditorKey) return
          setForm((prev) => ({ ...prev, [logoEditorKey]: savedItem.url }))
          toast.info('Logo updated in preview. Click "Save All Settings" to publish.')
        }}
      />
    </>
  )
}
