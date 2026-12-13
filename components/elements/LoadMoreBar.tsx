'use client'

import { ArrowRight, ChevronDown, ChevronUp } from 'lucide-react'
import Link from 'next/link'

export default function LoadMoreBar({
  visibleCount,
  totalCount,
  step = 6,
  onShowMore,
  onReset,
  viewAllHref,
  viewAllLabel = 'View All',
}: {
  visibleCount: number
  totalCount: number
  step?: number
  onShowMore: () => void
  onReset?: () => void
  viewAllHref?: string
  viewAllLabel?: string
}) {
  if (totalCount <= step && !viewAllHref) return null

  const remaining = Math.max(0, totalCount - visibleCount)
  const showingAll = remaining === 0 && totalCount > step

  return (
    <div className="d-flex flex-wrap align-items-center justify-content-center gap-2 mt-4">
      {remaining > 0 ? (
        <button
          type="button"
          onClick={onShowMore}
          className="btn btn-dark btn-sm px-4 py-2 fw-semibold rounded-pill d-inline-flex align-items-center gap-2"
        >
          <span>Load Next {Math.min(step, remaining)} ({remaining} more)</span>
          <ChevronDown size={15} />
        </button>
      ) : showingAll && onReset ? (
        <button
          type="button"
          onClick={onReset}
          className="btn btn-outline-secondary btn-sm px-4 py-2 fw-semibold rounded-pill d-inline-flex align-items-center gap-2"
        >
          <span>Show Less</span>
          <ChevronUp size={15} />
        </button>
      ) : null}

      {viewAllHref ? (
        <Link
          href={viewAllHref}
          className="btn btn-outline-primary btn-sm px-4 py-2 fw-semibold rounded-pill d-inline-flex align-items-center gap-2"
        >
          <span>{viewAllLabel}</span>
          <ArrowRight size={15} />
        </Link>
      ) : null}
    </div>
  )
}
