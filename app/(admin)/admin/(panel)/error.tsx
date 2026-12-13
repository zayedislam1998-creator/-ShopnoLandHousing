'use client'

import Link from 'next/link'

export default function PanelError({ reset }: { reset: () => void }) {
  return <section className="card p-4 my-3" role="alert">
    <h2 className="h5">This page could not load</h2>
    <p>Try again or return to the dashboard. Other sections are still available.</p>
    <div className="d-flex gap-2">
      <button type="button" className="btn btn-primary" onClick={reset}>Try again</button>
      <Link href="/admin/dashboards/analytics" className="btn btn-light">Dashboard</Link>
    </div>
  </section>
}
