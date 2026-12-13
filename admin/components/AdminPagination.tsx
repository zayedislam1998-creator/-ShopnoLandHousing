'use client'

import { Pagination } from 'react-bootstrap'

type AdminPaginationProps = {
  page: number
  totalItems: number
  pageSize?: number
  onPageChange: (nextPage: number) => void
  className?: string
}

export default function AdminPagination({
  page,
  totalItems,
  pageSize = 12,
  onPageChange,
  className = '',
}: AdminPaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
  if (totalItems <= pageSize) return null

  const safePage = Math.min(Math.max(1, page), totalPages)
  const start = (safePage - 1) * pageSize + 1
  const end = Math.min(totalItems, safePage * pageSize)

  const pages: number[] = []
  const startPage = Math.max(1, safePage - 2)
  const endPage = Math.min(totalPages, safePage + 2)
  for (let p = startPage; p <= endPage; p++) pages.push(p)

  return (
    <div className={`d-flex flex-wrap justify-content-between align-items-center gap-2 pt-3 ${className}`}>
      <div className="text-muted fs-14">
        Showing <strong>{start}</strong>–<strong>{end}</strong> of <strong>{totalItems}</strong>
      </div>
      <Pagination className="mb-0">
        <Pagination.Prev disabled={safePage <= 1} onClick={() => onPageChange(safePage - 1)} />
        {startPage > 1 && (
          <>
            <Pagination.Item onClick={() => onPageChange(1)}>1</Pagination.Item>
            {startPage > 2 && <Pagination.Ellipsis disabled />}
          </>
        )}
        {pages.map((p) => (
          <Pagination.Item key={p} active={p === safePage} onClick={() => onPageChange(p)}>
            {p}
          </Pagination.Item>
        ))}
        {endPage < totalPages && (
          <>
            {endPage < totalPages - 1 && <Pagination.Ellipsis disabled />}
            <Pagination.Item onClick={() => onPageChange(totalPages)}>{totalPages}</Pagination.Item>
          </>
        )}
        <Pagination.Next disabled={safePage >= totalPages} onClick={() => onPageChange(safePage + 1)} />
      </Pagination>
    </div>
  )
}
