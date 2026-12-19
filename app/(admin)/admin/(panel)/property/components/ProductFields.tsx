'use client'

import { useState } from 'react'
import { Button, Col, Form, Row } from 'react-bootstrap'

type Specs = Record<string, unknown>
function entries(value: unknown): Specs {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Specs : {}
}

export function readProductFields(form: HTMLFormElement, initial: Specs) {
  const data = new FormData(form)
  const specs = { ...initial }
  for (const key of ['priceUnit', 'priceNote', 'shareholderBenefits']) {
    if (data.has(key)) specs[key] = String(data.get(key)).trim() || null
  }
  const original = entries(initial.specifications)
  if (initial.specifications != null && original !== initial.specifications) return specs
  const rows = new Map(Object.entries(original).filter(([,v]) => typeof v !== 'string' && typeof v !== 'number'))
  const values = data.getAll('specValue')
  data.getAll('specName').forEach((name, index) => {
    const key = String(name).trim()
    const value = String(values[index] ?? '').trim()
    if (!key && !value) return
    if (!key || !value || rows.has(key)) throw Error('Each specification needs a unique name and a value.')
    rows.set(key, typeof original[key] === 'number' && Number.isFinite(Number(value)) ? Number(value) : value)
  })
  specs.specifications = Object.fromEntries(rows)
  return specs
}

export default function ProductFields({ initial, onChange }: { initial: Specs; onChange?: () => void }) {
  const [rows, setRows] = useState(() => Object.entries(entries(initial.specifications))
    .filter(([,v]) => typeof v === 'string' || typeof v === 'number')
    .map(([name, value], i) => ({ id: String(i), name, value: String(value) })))
  const text = (key: string) => typeof initial[key] === 'string' ? initial[key] : ''
  return <details className="border rounded-3 p-3" onInput={onChange}>
    <summary className="fw-semibold">Pricing notes &amp; specifications ({rows.length})</summary>
    <Row className="g-2 mt-1">
      <Col sm={4}><label className="w-100">Price unit<Form.Control name="priceUnit" defaultValue={text('priceUnit')} placeholder="piece, month, sqft" /></label></Col>
      <Col sm={8}><label className="w-100">Pricing note<Form.Control name="priceNote" defaultValue={text('priceNote')} /></label></Col>
      <Col xs={12}><label className="w-100">Shareholder benefits<Form.Control as="textarea" rows={2} name="shareholderBenefits" defaultValue={text('shareholderBenefits')} /></label></Col>
    </Row>
    {rows.map(({id,name,value}) => <div className="d-flex gap-2 my-2" key={id}>
      <Form.Control style={{minWidth:0}} name="specName" aria-label="Specification name" placeholder="Name" defaultValue={name} />
      <Form.Control style={{minWidth:0}} name="specValue" aria-label="Specification value" placeholder="Value" defaultValue={value} />
      <Button type="button" size="sm" variant="outline-danger" aria-label="Remove specification" onClick={() => {
        setRows(rows.filter(row => row.id !== id)); onChange?.()
      }}>×</Button>
    </div>)}
    <Button type="button" className="mt-2" variant="outline-secondary" size="sm" onClick={() => {
      setRows([...rows, { id: crypto.randomUUID(), name: '', value: '' }]); onChange?.()
    }}>+ Add specification</Button>
  </details>
}
