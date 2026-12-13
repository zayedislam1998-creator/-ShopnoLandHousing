'use client'

import { useEffect, useState } from 'react'

type Location = { id: string; name: string; nameBn: string; kind?: 'upazila' | 'thana' }
type LocationFieldProps = {
  label: string
  name: string
  url: string
  onChange?: (id: string) => void
}

function LocationField({ label, name, url, onChange }: LocationFieldProps) {
  const [items, setItems] = useState<Location[] | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!url) return
    const controller = new AbortController()
    async function load() {
      try {
        const response = await fetch(url, { signal: controller.signal })
        if (!response.ok) throw new Error()
        const result = await response.json()
        if (!controller.signal.aborted) setItems(result.items)
      } catch {
        if (!controller.signal.aborted) setItems([])
      }
    }
    void load()
    return () => controller.abort()
  }, [url, attempt])

  const loading = Boolean(url) && items === null
  const unavailable = items?.length === 0
  return (
    <div className="portal-form-field">
      <label htmlFor={name}>{label}</label>
      <select id={name} name={name} data-native-select required defaultValue=""
        className="portal-input form-select" disabled={!items?.length} aria-busy={loading}
        onChange={e => onChange?.(e.target.value)}>
        <option value="" disabled>{loading ? 'Loading…' : 'Select ' + label.toLowerCase()}</option>
        {items?.map(item => (
          <option key={item.id} value={item.id}>
            {item.name} · {item.nameBn}{item.kind === 'upazila' ? ' (উপজেলা)' : ''}
          </option>
        ))}
      </select>
      {unavailable && (
        <div role="alert" className="text-danger small">
          Could not load {label.toLowerCase()} options.{' '}
          <button type="button" className="btn btn-link p-0" onClick={() => {
            setItems(null)
            setAttempt(value => value + 1)
          }}>Retry</button>
        </div>
      )}
    </div>
  )
}

export default function RegistrationLocation() {
  const [division, setDivision] = useState('')
  const [district, setDistrict] = useState('')
  return (
    <>
      <LocationField label="Division" name="divisionId" url="/api/locations/divisions"
        onChange={id => { setDivision(id); setDistrict('') }} />
      <LocationField key={'district-' + division} label="District" name="districtId"
        url={division ? '/api/locations/districts?divisionId=' + encodeURIComponent(division) : ''}
        onChange={setDistrict} />
      <LocationField key={'thana-' + district} label="Thana" name="thanaId"
        url={district ? '/api/locations/thanas?districtId=' + encodeURIComponent(district) : ''} />
    </>
  )
}
