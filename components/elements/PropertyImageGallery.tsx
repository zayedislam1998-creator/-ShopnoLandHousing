'use client'

import { PRODUCT_FALLBACK_IMAGE } from '@/lib/brand-media'
import { useState } from 'react'

type GalleryImage = {
  id: string
  url: string
}

export default function PropertyImageGallery({
  images,
  title,
}: {
  images: GalleryImage[]
  title: string
}) {
  const list = images.length > 0 ? images : [{ id: 'fallback', url: PRODUCT_FALLBACK_IMAGE }]
  const [activeIndex, setActiveIndex] = useState(0)
  const current = list[activeIndex] ?? list[0]

  return (
    <div className="product-gallery-shell">
      <div className="product-gallery-stage border rounded-4 bg-light overflow-hidden d-flex align-items-center justify-content-center">
        <img
          src={current.url}
          alt={title}
          className="product-gallery-main-img"
          loading="eager"
          decoding="async"
        />
      </div>

      {list.length > 1 && (
        <div className="d-flex flex-wrap gap-2 mt-3" role="list" aria-label="Product thumbnails">
          {list.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={`btn p-1 rounded-3 border bg-white ${
                idx === activeIndex ? 'border-primary border-2 shadow-sm' : ''
              }`}
              style={{ width: 84, height: 84 }}
              aria-label={`View image ${idx + 1}`}
              aria-current={idx === activeIndex ? 'true' : undefined}
            >
              <img
                src={item.url}
                alt={`${title} thumbnail ${idx + 1}`}
                style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
                loading="lazy"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
