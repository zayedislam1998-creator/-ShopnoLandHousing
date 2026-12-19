'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import type { GadgetContent, GadgetExtraData } from '@/components/gadgets/types'
import { resolveHeroFit, resolveHeroImages, resolveHeroRatio } from './hero-images'

export default function Hero3({ content, extraData }: { content?: GadgetContent; extraData?: GadgetExtraData }) {
  const router = useRouter()
  const [listingTab, setListingTab] = useState<'SALE' | 'RENT'>('SALE')
  const [category, setCategory] = useState('')
  const [query, setQuery] = useState('')

  const bgUrl = resolveHeroImages(content)[0]
  const ratio = resolveHeroRatio(content)
  const fit = resolveHeroFit(content)
  const categories = extraData?.categories ?? []

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const params = new URLSearchParams()
    params.set('status', listingTab)
    if (category) params.set('category', category)
    if (query.trim()) params.set('q', query.trim())
    router.push(`/properties?${params.toString()}`)
  }

  return (
    <div
      className="hero3-section-area"
      style={{
        backgroundColor: '#0f172a',
        backgroundImage: `linear-gradient(90deg, rgba(15, 23, 42, 0.82) 0%, rgba(15, 23, 42, 0.5) 55%, rgba(15, 23, 42, 0.25) 100%), url(${bgUrl})`,
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        backgroundSize: fit === 'contain' ? 'contain' : 'cover',
        ...(ratio !== 'auto' ? { aspectRatio: ratio, height: 'auto' } : {}),
      }}
    >
      <div className="container">
        <div className="row">
          <div className="col-lg-7">
            <div className="hero3-header">
              <h5>{content?.eyebrow || 'Discover Your Ideal Property Today!'}</h5>
              <div className="space20" />
              <h1>{content?.heading || 'Shopno Green City Ltd. — Trusted Properties & Services'}</h1>
              {(content?.subheading || content?.description) && (
                <p className="text-white-50 mt-3 mb-0" style={{ maxWidth: 620 }}>
                  {content.subheading || content.description}
                </p>
              )}
              <div className="space24" />
              <Link href={content?.primaryCtaHref || '/properties'} className="theme-btn5">
                {content?.primaryCtaLabel || 'Explore Catalog'}
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="others-section-area3">
        <div className="container">
          <div className="row">
            <div className="col-lg-12">
              <div className="property-tab-section search-filter-form">
                <div className="tab-header">
                  <button
                    type="button"
                    className={`tab-btn ${listingTab === 'SALE' ? 'active' : ''}`}
                    onClick={() => setListingTab('SALE')}
                  >
                    For Sale
                  </button>
                  <button
                    type="button"
                    className={`tab-btn ${listingTab === 'RENT' ? 'active' : ''}`}
                    onClick={() => setListingTab('RENT')}
                  >
                    For Rent
                  </button>
                </div>
                <form className="tab-content1" onSubmit={handleSearch}>
                  <div className="filters">
                    <div className="filter-group">
                      <label htmlFor="hero3-keyword">Keyword</label>
                      <input
                        id="hero3-keyword"
                        type="text"
                        placeholder="Search product or location..."
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                      />
                    </div>
                    <div className="filter-group">
                      <label htmlFor="hero3-category">Category</label>
                      <select
                        id="hero3-category"
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                      >
                        <option value="">All Categories</option>
                        {categories.map((cat) => (
                          <option key={cat.id} value={cat.slug}>
                            {cat.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="search-button">
                      <button type="submit">
                        Search{' '}
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M18.031 16.6168L22.3137 20.8995L20.8995 22.3137L16.6168 18.031C15.0769 19.263 13.124 20 11 20C6.032 20 2 15.968 2 11C2 6.032 6.032 2 11 2C15.968 2 20 6.032 20 11C20 13.124 19.263 15.0769 18.031 16.6168ZM16.0247 15.8748C17.2475 14.6146 18 12.8956 18 11C18 7.1325 14.8675 4 11 4C7.1325 4 4 7.1325 4 11C4 14.8675 7.1325 18 11 18C12.8956 18 14.6146 17.2475 15.8748 16.0247L16.0247 15.8748Z" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
