'use client'

import { useSiteSettings } from '@/components/common/SiteSettingsProvider'
import FavoriteToggleButton from '@/components/elements/FavoriteToggleButton'
import type { Property } from '@/features/property/propertySlice'
import { formatProductPrice, getProductCardHighlights } from '@/lib/product-display'
import { PRODUCT_FALLBACK_IMAGE } from '@/lib/brand-media'
import { ArrowUpRight, Bath, BedDouble, CheckCircle2, MapPin, Maximize2 } from 'lucide-react'
import Link from 'next/link'
import { Autoplay, Navigation, Pagination } from 'swiper/modules'
import { Swiper, SwiperSlide } from 'swiper/react'

const swiperFade = {
  modules: [Autoplay, Pagination, Navigation],
  spaceBetween: 0,
  slidesPerView: 1,
  autoplay: { delay: 3200, disableOnInteraction: false },
  pagination: { clickable: true },
}

export default function PropertyCard({ property }: { property: Property }) {
  const settings = useSiteSettings()
  const currency = settings.currencySign || '৳'

  const imgList = Object.values(property.images ?? {}).filter(Boolean)
  const displayImgs =
    imgList.length > 0
      ? imgList
      : [property.coverImage || PRODUCT_FALLBACK_IMAGE]

  const detailHref = property.slug
    ? `/properties/${property.slug}`
    : '/properties'

  const categoryLabel = property.category?.parent?.name || property.category?.name || ''
  const statusText = categoryLabel || property.statusLabel || property.status || 'For Sale'
  const labelText = property.badgeLabel || property.label || (property.isFeatured ? 'Featured' : '')
  const locationText = [property.address, property.city].filter(Boolean).join(', ')
  const priceText = formatProductPrice(property, currency)
  const highlights = getProductCardHighlights(property)
  const isResidential = Number(property.bedrooms ?? 0) > 0 || Number(property.bathrooms ?? 0) > 0

  return (
    <article className="property-card-modern">
      <div className="property-card-media">
        <Link href={detailHref} className="property-card-media-link" aria-label={property.title || property.keyword}>
          {displayImgs.length > 1 ? (
            <Swiper {...swiperFade} className="swiper property-card-swiper">
              {displayImgs.slice(0, 3).map((src, i) => (
                <SwiperSlide key={i}>
                  <img src={src} alt={property.title || property.keyword} loading="lazy" decoding="async" />
                </SwiperSlide>
              ))}
            </Swiper>
          ) : (
            <img src={displayImgs[0]} alt={property.title || property.keyword} loading="lazy" decoding="async" />
          )}
        </Link>

        <div className="property-card-badges">
          {labelText ? (
            <span className="property-badge-featured">{labelText}</span>
          ) : null}
          <span className="property-badge-status">{statusText}</span>
        </div>

        <div className="property-card-fav">
          <FavoriteToggleButton propertyId={String(property.id)} />
        </div>
      </div>

      <div className="property-card-body">
        <h3 className="property-card-title">
          <Link href={detailHref}>{property.title || property.keyword}</Link>
        </h3>

        <p className="property-card-address">
          <MapPin size={14} aria-hidden="true" />
          <span>{locationText || 'Tangail, Bangladesh'}</span>
        </p>

        <div className="property-card-specs">
          {isResidential ? (
            <>
              <span className="property-spec-item">
                <BedDouble size={15} aria-hidden="true" />
                <strong>{property.bedrooms ?? 0}</strong> Beds
              </span>
              <span className="property-spec-item">
                <Bath size={15} aria-hidden="true" />
                <strong>{property.bathrooms ?? 0}</strong> Baths
              </span>
              <span className="property-spec-item">
                <Maximize2 size={14} aria-hidden="true" />
                <strong>{highlights[2]}</strong>
              </span>
            </>
          ) : (
            highlights.map((chip, idx) => (
              <span className="property-spec-item" key={idx}>
                <CheckCircle2 size={14} aria-hidden="true" />
                <span>{chip}</span>
              </span>
            ))
          )}
        </div>

        <div className="property-card-footer">
          <div className="property-card-price" style={{ fontSize: priceText === 'Contact for Price' ? '0.95rem' : undefined }}>
            {priceText}
          </div>
          <Link href={detailHref} className="property-card-details-btn">
            <span>Details</span>
            <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  )
}
