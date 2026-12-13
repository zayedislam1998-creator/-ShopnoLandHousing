'use client'

import type { GadgetContent, GadgetExtraData } from '@/components/gadgets/types'
import { formatProductPrice, getProductCardHighlights } from '@/lib/product-display'
import { useSiteSettings } from '@/components/common/SiteSettingsProvider'
import Link from 'next/link'
import { useState } from 'react'

export default function Items3({ content, extraData }: { content?: GadgetContent; extraData?: GadgetExtraData }) {
  const settings = useSiteSettings()
  const currency = settings.currencySign || '৳'
  const [activeIndex, setActiveIndex] = useState<number>(0)
  const items = (extraData?.showcaseProperties ?? []).slice(0, 4)

  return (
    <div
      className="items3-section-area sp1"
      style={{
        backgroundImage: `url(${content?.backgroundImage || ""})`,
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        backgroundSize: 'cover',
      }}
    >
      <div className="container">
        <div className="row">
          <div className="col-lg-6 m-auto">
            <div className="heading2 space-margin60 text-center">
              <h5>{content?.eyebrow || 'Showcasing the Best'}</h5>
              <div className="space20" />
              <h2 className="text-anime-style-3">{content?.heading || 'Featured Products & Services'}</h2>
            </div>
          </div>
        </div>
        <div className="row">
          <div className="col-lg-12" data-aos="zoom-out" data-aos-duration={1200}>
            <div className="cs_case_study_1_list">
              {items.map((item, idx) => {
                const href = item.slug ? `/properties/${item.slug}` : '/properties'
                const imgSrc = content?.images?.[idx] || item.coverImage || '/product-placeholder.svg'
                const highlights = getProductCardHighlights(item)
                const priceLabel = formatProductPrice(item, currency)

                return (
                  <div
                    key={item.id}
                    className={`cs_case_study cs_style_1 cs_hover_active aos-init aos-animate ${activeIndex === idx ? 'active' : ''}`}
                    onMouseEnter={() => setActiveIndex(idx)}
                    data-aos="fade-up"
                    data-aos-duration={800 + idx * 100}
                  >
                    <Link
                      href={href}
                      className="cs_case_study_thumb cs_bg_filed"
                      style={{ backgroundImage: `url(${imgSrc})` }}
                    />
                    <div className="content-area">
                      <Link href={href} className="head">
                        {item.title}
                      </Link>
                      <div className="space16" />
                      <p>{[item.address, item.city].filter(Boolean).join(', ')}</p>
                      <div className="space24" />
                      <ul>
                        {highlights.map((chip, cIdx) => (
                          <li key={cIdx}>
                            <Link href={href}>{chip}</Link>
                          </li>
                        ))}
                      </ul>
                      <div className="space24" />
                      <div className="btn-area">
                        <div className="nm-btn">
                          <Link href={href}>{priceLabel}</Link>
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
