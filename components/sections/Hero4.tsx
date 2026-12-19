'use client'

import type { GadgetContent, GadgetExtraData } from '@/components/gadgets/types'
import { BRAND_BANNERS } from '@/lib/brand-media'
import { getHeroSlideImgStyle, resolveHeroFit, resolveHeroImages, resolveHeroRatio } from './hero-images'
import { ChevronLeft, ChevronRight, Search, SlidersHorizontal, X } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { Autoplay, Navigation, Pagination } from 'swiper/modules'
import { Swiper, SwiperSlide } from 'swiper/react'

export default function Hero4({ content, extraData }: { content?: GadgetContent; extraData?: GadgetExtraData }) {
  const router = useRouter()
  const sliderImages = resolveHeroImages(content)
  const ratio = resolveHeroRatio(content)
  const fit = resolveHeroFit(content)
  const slideImgStyle = getHeroSlideImgStyle(content)
  const categories = extraData?.categories ?? []

  const [listingTab, setListingTab] = useState<'sale' | 'rent'>('sale')
  const [status, setStatus] = useState('')
  const [category, setCategory] = useState('')
  const [propertyType, setPropertyType] = useState('')
  const [filtersOpen, setFiltersOpen] = useState(false)

  const [bedrooms, setBedrooms] = useState('')
  const [bathrooms, setBathrooms] = useState('')
  const [city, setCity] = useState('')
  const [maxPrice, setMaxPrice] = useState(2500000)

  const cardRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFiltersOpen(false)
    }
    const onMouseDown = (e: MouseEvent) => {
      if (cardRef.current && !cardRef.current.contains(e.target as Node)) {
        setFiltersOpen(false)
      }
    }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('mousedown', onMouseDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('mousedown', onMouseDown)
    }
  }, [])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const params = new URLSearchParams()
    if (status) params.set('status', status)
    else if (listingTab === 'rent') params.set('status', 'RENT')
    if (category) params.set('category', category)
    if (propertyType) params.set('type', propertyType)
    if (city) params.set('city', city)
    setFiltersOpen(false)
    const qs = params.toString()
    router.push(qs ? `/properties?${qs}` : '/properties')
  }

  const resetFilters = () => {
    setBedrooms('')
    setBathrooms('')
    setCity('')
    setMaxPrice(2500000)
  }

  return (
    <section className="hero4-hd-wrapper" aria-label={content?.heading || 'Hero Banner'}>
      <div className="container">
        <div className="hero4-section-area hero4-modern hero4-hd-area">
          <Swiper
            key={`${ratio}-${fit}-${sliderImages.join('|')}`}
            modules={[Autoplay, Navigation, Pagination]}
            slidesPerView={1}
            autoHeight={ratio === 'auto'}
            speed={650}
            autoplay={sliderImages.length > 1 ? { delay: 4500, disableOnInteraction: false } : false}
            loop={sliderImages.length > 1}
            navigation={
              sliderImages.length > 1
                ? { prevEl: '.hero4-hd-prev', nextEl: '.hero4-hd-next' }
                : false
            }
            pagination={sliderImages.length > 1 ? { el: '.hero4-hd-dots', clickable: true } : false}
            className="hero4-hd-swiper"
          >
            {sliderImages.map((imgUrl, idx) => (
              <SwiperSlide key={`${imgUrl}-${idx}`}>
                <img
                  src={imgUrl}
                  alt={content?.heading ? `${content.heading} - Slide ${idx + 1}` : `Shopno Green City Ltd. Banner ${idx + 1}`}
                  className="hero4-hd-slide-img"
                  style={slideImgStyle}
                  loading={idx === 0 ? 'eager' : 'lazy'}
                  decoding="async"
                  fetchPriority={idx === 0 ? 'high' : 'auto'}
                  onError={(e) => {
                    const img = e.currentTarget
                    if (!img.dataset.fallbackApplied) {
                      img.dataset.fallbackApplied = '1'
                      img.src = BRAND_BANNERS[0]
                    }
                  }}
                />
              </SwiperSlide>
            ))}
          </Swiper>

          {sliderImages.length > 1 && (
            <>
              <button type="button" className="hero4-hd-nav hero4-hd-prev" aria-label="Previous slide">
                <ChevronLeft size={20} />
              </button>
              <button type="button" className="hero4-hd-nav hero4-hd-next" aria-label="Next slide">
                <ChevronRight size={20} />
              </button>
              <div className="hero4-hd-dots" />
            </>
          )}
        </div>
      </div>

      <div className="container">
        <div ref={cardRef} className="hero4-overlap-dock">
          <form onSubmit={handleSearch} className="hero4-overlap-form">
            <div className="hero4-pill-switch hero4-overlap-switch" role="tablist" aria-label="Listing Type">
              <button
                type="button"
                role="tab"
                aria-selected={listingTab === 'sale'}
                className={`hero4-switch-btn${listingTab === 'sale' ? ' is-active' : ''}`}
                onClick={() => setListingTab('sale')}
              >
                For Sale
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={listingTab === 'rent'}
                className={`hero4-switch-btn${listingTab === 'rent' ? ' is-active' : ''}`}
                onClick={() => setListingTab('rent')}
              >
                For Rent
              </button>
            </div>

            <select
              data-native-select
              aria-label="Property Status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="hero4-select hero4-overlap-field"
            >
              <option value="">All Status</option>
              <option value="SALE">For Sale / Inquiry</option>
              <option value="RENT">For Rent / Monthly</option>
            </select>

            <select
              data-native-select
              aria-label="Category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="hero4-select hero4-overlap-field"
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>

            <select
              data-native-select
              aria-label="Property Type"
              value={propertyType}
              onChange={(e) => setPropertyType(e.target.value)}
              className="hero4-select hero4-overlap-field"
            >
              <option value="">All Types</option>
              <option value="COMMERCIAL">Products &amp; Services</option>
              <option value="LAND">Land / Plot</option>
              <option value="HOUSE">Housing Project</option>
              <option value="APARTMENT">Hostel / Apartment</option>
            </select>

            <div className="hero4-overlap-actions">
              <button
                type="button"
                className={`hero4-filter-btn${filtersOpen ? ' is-open' : ''}`}
                aria-expanded={filtersOpen}
                onClick={() => setFiltersOpen((prev) => !prev)}
              >
                <span>Filters</span>
                <SlidersHorizontal size={15} aria-hidden="true" />
              </button>

              <button type="submit" className="hero4-search-btn">
                <span>Search</span>
                <Search size={15} aria-hidden="true" />
              </button>
            </div>
          </form>

                {/* Compact On-Screen Side Floating Filter Popover */}
                {filtersOpen ? (
                  <div className="hero4-filter-popover" role="dialog" aria-label="Additional Filters">
                    <div className="hero4-filter-popover-head">
                      <span>Refine Search</span>
                      <button
                        type="button"
                        className="hero4-filter-close"
                        onClick={() => setFiltersOpen(false)}
                        aria-label="Close filters"
                      >
                        <X size={16} />
                      </button>
                    </div>

                    <div className="hero4-filter-grid">
                      <label className="hero4-filter-field">
                        <span>Bedrooms</span>
                        <select value={bedrooms} onChange={(e) => setBedrooms(e.target.value)}>
                          <option value="">Any</option>
                          <option value="1">1+</option>
                          <option value="2">2+</option>
                          <option value="3">3+</option>
                          <option value="4">4+</option>
                        </select>
                      </label>

                      <label className="hero4-filter-field">
                        <span>Bathrooms</span>
                        <select value={bathrooms} onChange={(e) => setBathrooms(e.target.value)}>
                          <option value="">Any</option>
                          <option value="1">1+</option>
                          <option value="2">2+</option>
                          <option value="3">3+</option>
                          <option value="4">4+</option>
                        </select>
                      </label>

                      <label className="hero4-filter-field hero4-filter-span2">
                        <span>Location / City</span>
                        <input
                          type="text"
                          placeholder="e.g. Tangail, AAC Block, Land"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                        />
                      </label>

                      <label className="hero4-filter-field hero4-filter-span2">
                        <span>
                          Max Budget: <strong>৳ {maxPrice.toLocaleString()}</strong>
                        </span>
                        <input
                          type="range"
                          min={50000}
                          max={2500000}
                          step={50000}
                          value={maxPrice}
                          onChange={(e) => setMaxPrice(Number(e.target.value))}
                        />
                      </label>
                    </div>

                    <div className="hero4-filter-popover-foot">
                      <button type="button" className="hero4-filter-reset" onClick={resetFilters}>
                        Reset
                      </button>
                      <button
                        type="button"
                        className="hero4-filter-apply"
                        onClick={() => setFiltersOpen(false)}
                      >
                        Done
                      </button>
                    </div>
                  </div>
                ) : null}
        </div>
      </div>
    </section>
  )
}
