'use client'

import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'

export default function KycDecisionForm({ id, revision }: { id: string; revision: number }) {
  const router = useRouter()
  const [status, setStatus] = useState<'APPROVED' | 'CHANGES_REQUESTED' | ''>('')
  const [result, setResult] = useState<{ error: boolean; text: string } | null>(null)
  const [saving, setSaving] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!status) return
    const form = new FormData(event.currentTarget)
    setSaving(true)
    setResult(null)
    try {
      const response = await fetch(`/api/admin/kyc/${id}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json', 'X-KYC-Request': '1' },
        body: JSON.stringify({ status, revision, confirmed: form.get('confirmed') === 'on', reason: form.get('reason') }),
      })
      const data = await response.json().catch(() => null)
      if (!response.ok) throw new Error(data?.error ?? 'The review could not be saved.')
      setResult({ error: false, text: 'Review saved.' })
      router.refresh()
    } catch (error) {
      setResult({ error: true, text: error instanceof Error ? error.message : 'The review could not be saved.' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="border-top pt-3 mt-3">
      <h2 className="h5">Record a decision</h2>
      <div className="mb-3" style={{ maxWidth: 400 }}>
        <label className="form-label" htmlFor="kyc-review-decision">Decision</label>
        <select className="form-select" id="kyc-review-decision" value={status} required onChange={(event) => {
          setStatus(event.target.value === 'APPROVED' ? 'APPROVED' : event.target.value === 'CHANGES_REQUESTED' ? 'CHANGES_REQUESTED' : '')
        }}>
          <option value="">Choose a decision</option>
          <option value="APPROVED">Approve and verify identity</option>
          <option value="CHANGES_REQUESTED">Request corrections</option>
        </select>
      </div>
      {status === 'APPROVED' ? <label className="d-flex align-items-start gap-2 mb-3"><input className="form-check-input" type="checkbox" name="confirmed" required /> I reviewed both sides of the NID and checked the name, NID number, date of birth and address details.</label> : null}
      {status === 'CHANGES_REQUESTED' ? <div className="mb-3" style={{ maxWidth: 540 }}>
        <label className="form-label" htmlFor="kyc-review-reason">What should the applicant correct?</label>
        <textarea className="form-control" id="kyc-review-reason" name="reason" rows={3} minLength={5} maxLength={400} required aria-describedby="kyc-reason-help" />
        <div className="form-text" id="kyc-reason-help">The applicant will see this message. Leave out ID numbers and other private details.</div>
      </div> : null}
      {result ? <p className={`alert ${result.error ? 'alert-danger' : 'alert-success'}`} role={result.error ? 'alert' : 'status'}>{result.text}</p> : null}
      <button className="btn btn-primary" type="submit" disabled={!status || saving || result?.error === false}>{saving ? 'Saving…' : 'Save decision'}</button>
    </form>
  )
}
