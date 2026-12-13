'use client'

import LoadMoreBar from '@/components/elements/LoadMoreBar'
import { useSiteSettings } from '@/components/common/SiteSettingsProvider'
import type { PublicCategoryDTO } from '@/components/gadgets/types'
import {
  buildShowcaseTabs,
  filterShowcaseProperties,
  formatProductPrice,
  getProductCardHighlights,
} from '@/lib/product-display'
import type { PropertyDTO } from '@/lib/properties'
import Link from 'next/link'
import { useMemo, useState } from 'react'
import { Autoplay, Navigation, Pagination } from 'swiper/modules'
import { Swiper, SwiperSlide } from 'swiper/react'

const swiperFade = {
  modules: [Autoplay, Pagination, Navigation],
  spaceBetween: 0,
  slidesPerView: 1,
  autoplay: { delay: 3000 },
  pagination: { el: '.swiper-pagination', clickable: true },
}

export default function ShowcasePropertyGrid({
  properties,
  categories,
}: {
  properties?: PropertyDTO[]
  categories?: PublicCategoryDTO[]
}) {
  const settings = useSiteSettings()
  const currency = settings.currencySign || '৳'
  const [activeTab, setActiveTab] = useState('ALL')
  const [visibleCount, setVisibleCount] = useState(6)

  const tabs = useMemo(
    () => buildShowcaseTabs(categories, properties),
    [categories, properties],
  )
  const filtered = useMemo(
    () => filterShowcaseProperties(properties, activeTab),
    [properties, activeTab],
  )
  const visibleItems = filtered.slice(0, visibleCount)

  return (
    <div className="row">
      <div className="col-lg-12">
        <div className="property-feature-slider">
          <div className="col-lg-12 m-auto">
            <div className="tabs-btn-area space-margin60">
              <ul className="nav nav-pills" role="tablist">
                {tabs.map((tab) => (
                  <li key={tab.key} className="nav-item" role="presentation">
                    <button
                      type="button"
                      className={`nav-link ${activeTab === tab.key ? 'active' : ''}`}
                      onClick={() => {
                        setActiveTab(tab.key)
                        setVisibleCount(6)
                      }}
                    >
                      {tab.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <div className="row">
              {filtered.length === 0 ? (
                <div className="col-12 text-center py-5 text-muted">
                  No products or properties found in this category yet.
                </div>
              ) : (
                visibleItems.map((property) => {
                  const imgList = Object.values(property.images ?? {}).filter(Boolean)
                  const displayImgs =
                    imgList.length > 0
                      ? imgList
                      : [property.coverImage || '/product-placeholder.svg']
                  const detailHref = property.slug ? `/properties/${property.slug}` : '/properties'
                  const badge = property.badgeLabel || property.label || ''
                  const categoryOrStatus =
                    property.category?.parent?.name ||
                    property.category?.name ||
                    property.statusLabel ||
                    property.status
                  const highlights = getProductCardHighlights(property)
                  const isResidential = property.bedrooms > 0 || property.bathrooms > 0
                  const priceLabel = formatProductPrice(property, currency)

                  return (
                    <div className="col-lg-4 col-md-6" key={property.id}>
                      <div className="property-single-boxarea">
                        <div className="img1 image-anime">
                          {displayImgs.length > 1 ? (
                            <Swiper {...swiperFade} className="swiper swiper-fade">
                              {displayImgs.slice(0, 3).map((src, i) => (
                                <SwiperSlide key={i}>
                                  <img src={src} alt={property.title || property.keyword} />
                                </SwiperSlide>
                              ))}
                              <div className="swiper-pagination" />
                            </Swiper>
                          ) : (
                            <img src={displayImgs[0]} alt={property.title || property.keyword} />
                          )}
                        </div>
                        <ul className="category-list">
                          {badge ? (
                            <li>
                              <Link href={detailHref}>{badge}</Link>
                            </li>
                          ) : null}
                          <li>
                            <Link href={detailHref}>{categoryOrStatus}</Link>
                          </li>
                        </ul>
                        <div className="content-area">
                          <Link href={detailHref} className="head">
                            {property.title || property.keyword}
                          </Link>
                          <div className="space16" />
                          <p>
                            {property.address}, {property.city}
                          </p>
                          <div className="space24" />
                          <ul>
                            {isResidential ? (
                              <>
                                <li>
                                  <Link href={detailHref}>
                                    <span className="icon">
                                      <img src="/assets/img/icons/bed1.svg" alt="bed" />
                                    </span>{' '}
                                    {property.bedrooms}
                                  </Link>
                                </li>
                                <li>
                                  <Link href={detailHref}>
                                    <span className="icon">
                                      <img src="/assets/img/icons/bath1.svg" alt="bath" />
                                    </span>{' '}
                                    {property.bathrooms}
                                  </Link>
                                </li>
                                <li>
                                  <Link href={detailHref}>
                                    <span className="icon">
                                      <img src="/assets/img/icons/sqare1.svg" alt="size" />
                                    </span>{' '}
                                    {highlights[2]}
                                  </Link>
                                </li>
                              </>
                            ) : (
                              highlights.map((chip, idx) => (
                                <li key={idx}>
                                  <Link href={detailHref}>{chip}</Link>
                                </li>
                              ))
                            )}
                          </ul>
                          <div className="space24" />
                          <div className="btn-area">
                            <div className="nm-btn">
                              <Link href={detailHref}>{priceLabel}</Link>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
            <LoadMoreBar
              visibleCount={visibleItems.length}
              totalCount={filtered.length}
              step={6}
              onShowMore={() => setVisibleCount((c) => c + 6)}
              onReset={() => setVisibleCount(6)}
              viewAllHref="/properties"
              viewAllLabel="Browse Full Catalog"
            />
          </div>
        </div>
      </div>
    </div>
  )
}
