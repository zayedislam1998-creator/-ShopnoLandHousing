'use client'

import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  FileImage,
  ShieldCheck,
  UploadCloud,
  UserCheck,
} from 'lucide-react'
import { notifyAdminNotificationsUpdated } from '@/components/common/ContentUpdateListener'
import Link from 'next/link'
import { useEffect, useState, type FormEvent } from 'react'
import { KYC_IMAGE_LIMIT, KYC_STATUS_LABEL, type KycSummary } from '@/lib/kyc-shared'

type KycState = { application: KycSummary | null; acceptingSubmissions: boolean }
type LocationItem = { id: string; name: string; nameBn: string; kind?: 'upazila' | 'thana' }
type KycStep = 1 | 2 | 3

const BUSINESS_TYPES = [
  'Real Estate & Housing',
  'Construction Materials',
  'Hotel & Hospitality',
  'Restaurant & Food',
  'Student Hostel',
  'Healthcare & Diagnostic',
  'Contractor / Engineering',
  'General Trading / Retail',
  'Other',
]

export function useAccountKyc(enabled: boolean) {
  const [record, setRecord] = useState<KycState | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [reload, setReload] = useState(0)

  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    const refresh = async () => {
      try {
        const response = await fetch('/api/account/kyc', { cache: 'no-store', signal: controller.signal })
        if (!response.ok) throw new Error('Status unavailable')
        setRecord(await response.json())
        setLoadError(false)
      } catch {
        if (!controller.signal.aborted) setLoadError(true)
      }
    }
    void refresh()
    return () => {
      controller.abort()
    }
  }, [enabled, reload])

  return {
    record: enabled ? record : null,
    loadError,
    refresh: () => setReload((value) => value + 1),
    onSubmitted: (application: KycSummary) => {
      setRecord({ application, acceptingSubmissions: true })
      setLoadError(false)
    },
  }
}

export function AccountKycBadge({ application }: { application: KycSummary | null }) {
  if (application?.status === 'APPROVED') return <span className="badge rounded-pill text-bg-success">Identity verified</span>
  if (application?.status === 'PENDING') return <span className="badge rounded-pill text-bg-warning">KYC under review</span>
  if (application?.status === 'CHANGES_REQUESTED') return <span className="badge rounded-pill text-bg-warning">KYC needs changes</span>
  return <span className="badge rounded-pill text-bg-light border text-dark">Identity not verified</span>
}

function useLocationList(url: string) {
  const [items, setItems] = useState<LocationItem[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!url) return
    const controller = new AbortController()
    const load = async () => {
      try {
        const res = await fetch(url, { signal: controller.signal })
        if (!res.ok) throw new Error('Failed')
        const data = await res.json()
        if (!controller.signal.aborted) {
          setItems(Array.isArray(data.items) ? data.items : [])
          setFailed(false)
        }
      } catch {
        if (!controller.signal.aborted) {
          setItems([])
          setFailed(true)
        }
      }
    }
    void load()
    return () => controller.abort()
  }, [url, attempt])

  const loading = Boolean(url) && items === null
  return {
    items: url ? (items ?? []) : [],
    loading,
    failed,
    retry: () => {
      setItems(null)
      setFailed(false)
      setAttempt((v) => v + 1)
    },
  }
}

function normalizeDigits(raw: string): string {
  return raw
    .replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x09e6))
    .replace(/[\s-]/g, '')
}

function formatMb(size: number): string {
  if (size >= 1024 * 1024) return `${(size / (1024 * 1024)).toFixed(2)} MB`
  return `${Math.max(1, Math.round(size / 1024))} KB`
}

export default function AccountKyc({
  record,
  loadError,
  refresh,
  onSubmitted,
  fullName,
}: ReturnType<typeof useAccountKyc> & { fullName: string }) {
  const application = record?.application
  const canSubmit = record?.acceptingSubmissions && (!application || application.status === 'CHANGES_REQUESTED')

  const [step, setStep] = useState<KycStep>(1)
  const [legalName, setLegalName] = useState(fullName)
  const [dateOfBirth, setDateOfBirth] = useState('')
  const [nidNumber, setNidNumber] = useState('')
  const [divisionId, setDivisionId] = useState('')
  const [districtId, setDistrictId] = useState('')
  const [thanaId, setThanaId] = useState('')
  const [presentAddress, setPresentAddress] = useState('')
  const [sameAddress, setSameAddress] = useState(true)
  const [permanentAddress, setPermanentAddress] = useState('')

  // Optional Business / Merchant Info
  const [businessName, setBusinessName] = useState('')
  const [businessType, setBusinessType] = useState('')
  const [tradeLicenseNo, setTradeLicenseNo] = useState('')
  const [tinBin, setTinBin] = useState('')
  const [businessPhone, setBusinessPhone] = useState('')
  const [businessAddress, setBusinessAddress] = useState('')

  // NID Photos & Confirmation
  const [nidFront, setNidFront] = useState<File | null>(null)
  const [nidBack, setNidBack] = useState<File | null>(null)
  const [frontPreview, setFrontPreview] = useState<string | null>(null)
  const [backPreview, setBackPreview] = useState<string | null>(null)
  const [disclosure, setDisclosure] = useState(false)

  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const divisions = useLocationList(canSubmit ? '/api/locations/divisions' : '')
  const districts = useLocationList(
    canSubmit && divisionId ? `/api/locations/districts?divisionId=${encodeURIComponent(divisionId)}` : '',
  )
  const thanas = useLocationList(
    canSubmit && districtId ? `/api/locations/thanas?districtId=${encodeURIComponent(districtId)}` : '',
  )

  useEffect(() => {
    return () => {
      if (frontPreview) URL.revokeObjectURL(frontPreview)
    }
  }, [frontPreview])

  useEffect(() => {
    return () => {
      if (backPreview) URL.revokeObjectURL(backPreview)
    }
  }, [backPreview])

  const selectedDivision = divisions.items.find((d) => d.id === divisionId)
  const selectedDistrict = districts.items.find((d) => d.id === districtId)
  const selectedThana = thanas.items.find((t) => t.id === thanaId)
  const maxDob = new Date().toISOString().slice(0, 10)

  const validateStepOne = (): string | null => {
    if (legalName.trim().length < 2) return 'Enter your full name as shown on your NID.'
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth) || dateOfBirth < '1900-01-01' || dateOfBirth >= maxDob) {
      return 'Enter a valid date of birth.'
    }
    const cleanNid = normalizeDigits(nidNumber)
    if (!/^(?:\d{10}|\d{13}|\d{17})$/.test(cleanNid)) {
      return 'Enter the 10-, 13-, or 17-digit NID number shown on your card.'
    }
    if (!divisionId || !districtId || !thanaId) {
      return 'Select your division, district, and thana from the dropdowns.'
    }
    if (presentAddress.trim().length < 5) {
      return 'Enter your present address (at least 5 characters).'
    }
    if (!sameAddress && permanentAddress.trim().length < 5) {
      return 'Enter your permanent address (at least 5 characters).'
    }
    return null
  }

  const goToStep = (next: KycStep) => {
    setError('')
    if (next > 1) {
      const stepOneError = validateStepOne()
      if (stepOneError) {
        setError(stepOneError)
        setStep(1)
        return
      }
    }
    setStep(next)
  }

  const pickFile = (side: 'front' | 'back', file: File | null) => {
    setError('')
    if (file && !['image/jpeg', 'image/png'].includes(file.type)) {
      setError('Only JPEG or PNG images are supported.')
      return
    }
    if (file && file.size > KYC_IMAGE_LIMIT) {
      setError('Each image must be 3 MB or smaller.')
      return
    }
    if (side === 'front') {
      setNidFront(file)
      setFrontPreview(file ? URL.createObjectURL(file) : null)
    } else {
      setNidBack(file)
      setBackPreview(file ? URL.createObjectURL(file) : null)
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    const stepOneError = validateStepOne()
    if (stepOneError) {
      setError(stepOneError)
      setStep(1)
      return
    }
    if (!nidFront || !nidBack) {
      setError('Upload both the front and back sides of your NID (JPEG or PNG, up to 3 MB each).')
      return
    }
    if (!disclosure) {
      setError('Please confirm the verification declaration checkbox.')
      return
    }

    const body = new FormData()
    body.set('revision', String(application?.revision ?? 0))
    body.set('legalName', legalName.trim())
    body.set('dateOfBirth', dateOfBirth)
    body.set('nidNumber', nidNumber.trim())
    body.set('divisionId', divisionId)
    body.set('districtId', districtId)
    body.set('thanaId', thanaId)
    body.set('presentAddress', presentAddress.trim())
    if (sameAddress) {
      body.set('sameAddress', 'on')
    } else {
      body.set('permanentAddress', permanentAddress.trim())
    }

    if (businessName.trim()) body.set('businessName', businessName.trim())
    if (businessType.trim()) body.set('businessType', businessType.trim())
    if (tradeLicenseNo.trim()) body.set('tradeLicenseNo', tradeLicenseNo.trim())
    if (tinBin.trim()) body.set('tinBin', tinBin.trim())
    if (businessPhone.trim()) body.set('businessPhone', businessPhone.trim())
    if (businessAddress.trim()) body.set('businessAddress', businessAddress.trim())

    body.set('nidFront', nidFront)
    body.set('nidBack', nidBack)
    body.set('disclosure', 'on')

    setSaving(true)
    try {
      const response = await fetch('/api/account/kyc', { method: 'POST', headers: { 'X-KYC-Request': '1' }, body })
      const data = await response.json().catch(() => null)
      if (!response.ok) {
        if (response.status === 409) refresh()
        throw new Error(
          data?.error ??
            (response.status === 413
              ? 'The images are too large. Choose smaller images.'
              : 'Could not submit your documents. Please try again.'),
        )
      }
      notifyAdminNotificationsUpdated()
      onSubmitted(data.application)
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not submit your documents. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const wizardSteps: Array<{ num: KycStep; label: string; sub: string; icon: typeof UserCheck }> = [
    { num: 1, label: 'Personal & Location', sub: 'NID & BD address', icon: UserCheck },
    { num: 2, label: 'Business Info', sub: 'Optional', icon: Briefcase },
    { num: 3, label: 'NID Upload', sub: 'Review & submit', icon: UploadCloud },
  ]

  return (
    <section className="portal-card p-3 p-md-4 mb-4" id="identity-verification" aria-labelledby="kyc-heading">
      <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-2">
        <h3 className="h5 mb-0 fw-bold d-flex align-items-center gap-2" id="kyc-heading">
          <ShieldCheck size={20} className="text-success" />
          Identity &amp; Business Verification (KYC)
        </h3>
        {record ? <AccountKycBadge application={record.application} /> : null}
      </div>

      <div role="status" aria-live="polite">
        {!record && !loadError ? <p className="text-muted mb-0">Checking verification status…</p> : null}
        {application?.status === 'PENDING' ? (
          <div className="alert alert-warning py-2 px-3 small mb-2">
            Identity documents received. Our team will review them manually shortly.
          </div>
        ) : null}
        {application?.status === 'APPROVED' ? (
          <div className="alert alert-success py-2 px-3 small mb-0">
            ShopnoLand approved your identity verification
            {application.reviewedAt ? ` on ${new Date(application.reviewedAt).toLocaleDateString('en-BD')}` : ''}.
          </div>
        ) : null}
        {application?.status === 'CHANGES_REQUESTED' ? (
          <div className="alert alert-warning py-2 px-3 small mb-3">
            <strong>{KYC_STATUS_LABEL.CHANGES_REQUESTED}.</strong> {application.reason} Please update your details and
            re-upload both NID photos.
          </div>
        ) : null}
      </div>

      {loadError ? <p className="text-danger mb-2">The current verification status could not be loaded.</p> : null}
      {loadError || application?.status === 'PENDING' ? (
        <button type="button" className="btn btn-sm btn-outline-secondary" onClick={refresh}>
          Refresh verification status
        </button>
      ) : null}
      {record && !record.acceptingSubmissions && application?.status !== 'APPROVED' && application?.status !== 'PENDING' ? (
        <p className="text-muted mb-0">Verification submissions are temporarily unavailable.</p>
      ) : null}

      {canSubmit ? (
        <>
          <p className="text-muted small mb-3">
            Complete the 3 quick steps below. Division, District, and Thana load directly from our database; business
            fields are completely optional.
          </p>

          {/* 3-Step Visual Stepper */}
          <div className="row g-2 mb-4">
            {wizardSteps.map((s) => {
              const Icon = s.icon
              const isActive = step === s.num
              const isDone = step > s.num
              return (
                <div key={s.num} className="col-4">
                  <button
                    type="button"
                    onClick={() => {
                      if (s.num <= step) setStep(s.num)
                      else goToStep(s.num)
                    }}
                    className={`w-100 text-start p-2 p-md-3 rounded-3 border d-flex align-items-center gap-2 transition ${
                      isActive
                        ? 'border-success bg-success-subtle text-dark shadow-sm'
                        : isDone
                          ? 'border-success-subtle bg-light text-dark'
                          : 'bg-white text-muted'
                    }`}
                  >
                    <span
                      className={`rounded-circle d-inline-flex align-items-center justify-content-center flex-shrink-0 ${
                        isActive
                          ? 'bg-success text-white'
                          : isDone
                            ? 'bg-success-subtle text-success border border-success'
                            : 'bg-light text-secondary border'
                      }`}
                      style={{ width: 32, height: 32 }}
                    >
                      {isDone ? <CheckCircle2 size={16} /> : <Icon size={16} />}
                    </span>
                    <span className="min-w-0 d-none d-sm-block">
                      <span className="d-block small fw-bold text-truncate" style={{ lineHeight: 1.2 }}>
                        {s.num}. {s.label}
                      </span>
                      <span className="d-block text-muted" style={{ fontSize: 11 }}>
                        {s.sub}
                      </span>
                    </span>
                    <span className="d-sm-none small fw-bold">{s.num}</span>
                  </button>
                </div>
              )
            })}
          </div>

          <form onSubmit={submit} autoComplete="off" noValidate>
            {/* STEP 1: PERSONAL & BD LOCATION */}
            {step === 1 ? (
              <div className="row g-3">
                <div className="col-md-6 portal-form-field mb-0">
                  <label htmlFor="kyc-name">Full name on NID *</label>
                  <input
                    className="portal-input"
                    id="kyc-name"
                    value={legalName}
                    onChange={(e) => setLegalName(e.target.value)}
                    placeholder="e.g. MD. ZAYEDUL ISLAM"
                  />
                </div>
                <div className="col-md-6 portal-form-field mb-0">
                  <label htmlFor="kyc-dob">Date of birth *</label>
                  <input
                    className="portal-input"
                    id="kyc-dob"
                    type="date"
                    min="1900-01-01"
                    max={maxDob}
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                  />
                </div>
                <div className="col-md-6 portal-form-field mb-0">
                  <label htmlFor="kyc-nid">National ID number *</label>
                  <input
                    className="portal-input"
                    id="kyc-nid"
                    inputMode="numeric"
                    value={nidNumber}
                    onChange={(e) => setNidNumber(e.target.value)}
                    placeholder="10-, 13-, or 17-digit NID"
                  />
                </div>

                {/* Database Cascading Location Dropdowns */}
                <div className="col-md-6 portal-form-field mb-0">
                  <label htmlFor="kyc-division">Division (বিভাগ) *</label>
                  <select
                    id="kyc-division"
                    data-native-select
                    className="portal-input form-select"
                    value={divisionId}
                    disabled={divisions.loading || divisions.items.length === 0}
                    onChange={(e) => {
                      setDivisionId(e.target.value)
                      setDistrictId('')
                      setThanaId('')
                    }}
                  >
                    <option value="">{divisions.loading ? 'Loading divisions…' : 'Select division'}</option>
                    {divisions.items.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name} · {item.nameBn}
                      </option>
                    ))}
                  </select>
                  {divisions.failed ? (
                    <button type="button" className="btn btn-link btn-sm p-0 text-danger" onClick={divisions.retry}>
                      Retry loading divisions
                    </button>
                  ) : null}
                </div>

                <div className="col-md-6 portal-form-field mb-0">
                  <label htmlFor="kyc-district">District (জেলা) *</label>
                  <select
                    id="kyc-district"
                    data-native-select
                    className="portal-input form-select"
                    value={districtId}
                    disabled={!divisionId || districts.loading || districts.items.length === 0}
                    onChange={(e) => {
                      setDistrictId(e.target.value)
                      setThanaId('')
                    }}
                  >
                    <option value="">
                      {!divisionId
                        ? 'Select division first'
                        : districts.loading
                          ? 'Loading districts…'
                          : 'Select district'}
                    </option>
                    {districts.items.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name} · {item.nameBn}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-6 portal-form-field mb-0">
                  <label htmlFor="kyc-thana">Thana / Upazila (থানা / উপজেলা) *</label>
                  <select
                    id="kyc-thana"
                    data-native-select
                    className="portal-input form-select"
                    value={thanaId}
                    disabled={!districtId || thanas.loading || thanas.items.length === 0}
                    onChange={(e) => setThanaId(e.target.value)}
                  >
                    <option value="">
                      {!districtId
                        ? 'Select district first'
                        : thanas.loading
                          ? 'Loading thanas…'
                          : 'Select thana'}
                    </option>
                    {thanas.items.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name} · {item.nameBn}
                        {item.kind === 'upazila' ? ' (উপজেলা)' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-12 portal-form-field mb-0">
                  <label htmlFor="kyc-present">Present address *</label>
                  <textarea
                    className="portal-input"
                    id="kyc-present"
                    rows={2}
                    placeholder="House / Holding, Road / Village, Post Office"
                    value={presentAddress}
                    onChange={(e) => setPresentAddress(e.target.value)}
                  />
                </div>

                <div className="col-12">
                  <label className="d-flex align-items-center gap-2 small fw-medium">
                    <input
                      className="form-check-input mt-0"
                      type="checkbox"
                      checked={sameAddress}
                      onChange={(event) => setSameAddress(event.target.checked)}
                    />
                    Permanent address is the same as present address
                  </label>
                </div>

                {!sameAddress ? (
                  <div className="col-12 portal-form-field mb-0">
                    <label htmlFor="kyc-permanent">Permanent address *</label>
                    <textarea
                      className="portal-input"
                      id="kyc-permanent"
                      rows={2}
                      placeholder="Permanent house / village / union address"
                      value={permanentAddress}
                      onChange={(e) => setPermanentAddress(e.target.value)}
                    />
                  </div>
                ) : null}

                {error ? (
                  <div className="col-12">
                    <p className="alert alert-danger py-2 px-3 small mb-0" role="alert">
                      {error}
                    </p>
                  </div>
                ) : null}

                <div className="col-12 d-flex justify-content-end pt-2">
                  <button
                    type="button"
                    className="btn btn-primary px-4 fw-semibold d-inline-flex align-items-center gap-2"
                    onClick={() => goToStep(2)}
                  >
                    <span>Next: Business Info</span>
                    <ArrowRight size={16} />
                  </button>
                </div>
              </div>
            ) : null}

            {/* STEP 2: OPTIONAL BUSINESS INFO */}
            {step === 2 ? (
              <div className="row g-3">
                <div className="col-12">
                  <div className="p-3 rounded-3 bg-light border d-flex flex-wrap align-items-center justify-content-between gap-2">
                    <div>
                      <div className="small fw-bold text-dark">Business / Company Information (All Optional)</div>
                      <div className="text-muted" style={{ fontSize: 12 }}>
                        ব্যক্তিগত অ্যাকাউন্ট হলে এই ধাপটি খালি রেখে সরাসরি Skip / Next করতে পারেন। ব্যবসায়ী বা ভেন্ডর হলে তথ্য দিতে পারেন।
                      </div>
                    </div>
                    <span className="badge bg-secondary-subtle text-dark border">Optional Step</span>
                  </div>
                </div>

                <div className="col-md-6 portal-form-field mb-0">
                  <label htmlFor="kyc-biz-name">
                    Business / Company Name <span className="text-muted fw-normal">(Optional)</span>
                  </label>
                  <input
                    className="portal-input"
                    id="kyc-biz-name"
                    placeholder="e.g. Rahman Builders / Store"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                  />
                </div>

                <div className="col-md-6 portal-form-field mb-0">
                  <label htmlFor="kyc-biz-type">
                    Business Category <span className="text-muted fw-normal">(Optional)</span>
                  </label>
                  <select
                    id="kyc-biz-type"
                    data-native-select
                    className="portal-input form-select"
                    value={businessType}
                    onChange={(e) => setBusinessType(e.target.value)}
                  >
                    <option value="">Select business category (optional)</option>
                    {BUSINESS_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-6 portal-form-field mb-0">
                  <label htmlFor="kyc-trade">
                    Trade License No. <span className="text-muted fw-normal">(Optional)</span>
                  </label>
                  <input
                    className="portal-input"
                    id="kyc-trade"
                    placeholder="Optional trade license number"
                    value={tradeLicenseNo}
                    onChange={(e) => setTradeLicenseNo(e.target.value)}
                  />
                </div>

                <div className="col-md-6 portal-form-field mb-0">
                  <label htmlFor="kyc-tin">
                    TIN / BIN Number <span className="text-muted fw-normal">(Optional)</span>
                  </label>
                  <input
                    className="portal-input"
                    id="kyc-tin"
                    placeholder="Optional e-TIN or BIN"
                    value={tinBin}
                    onChange={(e) => setTinBin(e.target.value)}
                  />
                </div>

                <div className="col-md-6 portal-form-field mb-0">
                  <label htmlFor="kyc-biz-phone">
                    Business Phone <span className="text-muted fw-normal">(Optional)</span>
                  </label>
                  <input
                    className="portal-input"
                    id="kyc-biz-phone"
                    type="tel"
                    placeholder="+880 1XXX-XXXXXX"
                    value={businessPhone}
                    onChange={(e) => setBusinessPhone(e.target.value)}
                  />
                </div>

                <div className="col-md-6 portal-form-field mb-0">
                  <label htmlFor="kyc-biz-addr">
                    Office / Shop Address <span className="text-muted fw-normal">(Optional)</span>
                  </label>
                  <input
                    className="portal-input"
                    id="kyc-biz-addr"
                    placeholder="Optional shop or office location"
                    value={businessAddress}
                    onChange={(e) => setBusinessAddress(e.target.value)}
                  />
                </div>

                <div className="col-12 d-flex flex-wrap justify-content-between gap-2 pt-2">
                  <button
                    type="button"
                    className="btn btn-light border d-inline-flex align-items-center gap-1"
                    onClick={() => setStep(1)}
                  >
                    <ArrowLeft size={15} />
                    <span>Back</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary px-4 fw-semibold d-inline-flex align-items-center gap-2"
                    onClick={() => goToStep(3)}
                  >
                    <span>{businessName ? 'Next: Upload NID' : 'Skip & Upload NID'}</span>
                    <ArrowRight size={16} />
                  </button>
                </div>
              </div>
            ) : null}

            {/* STEP 3: NID PHOTOS & REVIEW */}
            {step === 3 ? (
              <div className="row g-3">
                {/* Summary Preview Card */}
                <div className="col-12">
                  <div className="p-3 rounded-3 bg-light border small">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <span className="fw-bold text-dark">Verification Summary</span>
                      <button type="button" className="btn btn-link btn-sm p-0" onClick={() => setStep(1)}>
                        Edit details
                      </button>
                    </div>
                    <div className="row g-2 text-muted">
                      <div className="col-sm-6">
                        <strong className="text-dark">Name:</strong> {legalName}
                      </div>
                      <div className="col-sm-6">
                        <strong className="text-dark">NID:</strong> {nidNumber}
                      </div>
                      <div className="col-sm-6">
                        <strong className="text-dark">Location:</strong>{' '}
                        {[selectedDivision?.name, selectedDistrict?.name, selectedThana?.name]
                          .filter(Boolean)
                          .join(' › ')}
                      </div>
                      <div className="col-sm-6">
                        <strong className="text-dark">DOB:</strong> {dateOfBirth}
                      </div>
                      {businessName ? (
                        <div className="col-12">
                          <strong className="text-dark">Business:</strong> {businessName}
                          {businessType ? ` (${businessType})` : ''}
                        </div>
                      ) : null}
                    </div>
                  </div>
                </div>

                <div className="col-12">
                  <p className="mb-0 text-muted small" id="kyc-photo-help">
                    Upload clear photos of both sides of your NID with all four corners visible (JPEG or PNG, max 3 MB each).
                  </p>
                </div>

                <div className="col-md-6">
                  <label
                    htmlFor="kyc-front"
                    className="d-block p-3 rounded-3 border bg-white text-center"
                    style={{ cursor: 'pointer', borderStyle: 'dashed' }}
                  >
                    <div className="small fw-bold text-dark mb-2">NID Front Side *</div>
                    {frontPreview ? (
                      <img
                        src={frontPreview}
                        alt="NID front preview"
                        className="rounded border mb-2"
                        style={{ maxHeight: 130, maxWidth: '100%', objectFit: 'contain' }}
                      />
                    ) : (
                      <FileImage size={34} className="text-muted mb-2" />
                    )}
                    <div className="small text-primary fw-semibold">
                      {nidFront ? `${nidFront.name} (${formatMb(nidFront.size)})` : 'Choose Front Image'}
                    </div>
                    <input
                      id="kyc-front"
                      type="file"
                      accept="image/jpeg,image/png"
                      hidden
                      onChange={(e) => pickFile('front', e.target.files?.[0] ?? null)}
                    />
                  </label>
                </div>

                <div className="col-md-6">
                  <label
                    htmlFor="kyc-back"
                    className="d-block p-3 rounded-3 border bg-white text-center"
                    style={{ cursor: 'pointer', borderStyle: 'dashed' }}
                  >
                    <div className="small fw-bold text-dark mb-2">NID Back Side *</div>
                    {backPreview ? (
                      <img
                        src={backPreview}
                        alt="NID back preview"
                        className="rounded border mb-2"
                        style={{ maxHeight: 130, maxWidth: '100%', objectFit: 'contain' }}
                      />
                    ) : (
                      <FileImage size={34} className="text-muted mb-2" />
                    )}
                    <div className="small text-primary fw-semibold">
                      {nidBack ? `${nidBack.name} (${formatMb(nidBack.size)})` : 'Choose Back Image'}
                    </div>
                    <input
                      id="kyc-back"
                      type="file"
                      accept="image/jpeg,image/png"
                      hidden
                      onChange={(e) => pickFile('back', e.target.files?.[0] ?? null)}
                    />
                  </label>
                </div>

                <div className="col-12">
                  <label className="d-flex align-items-start gap-2 small">
                    <input
                      className="form-check-input mt-1"
                      type="checkbox"
                      checked={disclosure}
                      onChange={(e) => setDisclosure(e.target.checked)}
                    />
                    <span>
                      I confirm these documents are mine and allow authorized ShopnoLand administrators to review them
                      for account identity verification.{' '}
                      <Link href="/privacy-policy#identity-verification" target="_blank" rel="noopener noreferrer">
                        How we use verification data
                      </Link>
                    </span>
                  </label>
                </div>

                {error ? (
                  <div className="col-12">
                    <p className="alert alert-danger py-2 px-3 small mb-0" role="alert">
                      {error}
                    </p>
                  </div>
                ) : null}

                <div className="col-12 d-flex flex-wrap justify-content-between gap-2 pt-2">
                  <button
                    type="button"
                    className="btn btn-light border d-inline-flex align-items-center gap-1"
                    onClick={() => setStep(2)}
                    disabled={saving}
                  >
                    <ArrowLeft size={15} />
                    <span>Back</span>
                  </button>
                  <button className="btn btn-success px-4 fw-semibold" type="submit" disabled={saving}>
                    {saving ? 'Submitting…' : application ? 'Resubmit for review' : 'Submit for review'}
                  </button>
                </div>
              </div>
            ) : null}
          </form>
        </>
      ) : null}
    </section>
  )
}
