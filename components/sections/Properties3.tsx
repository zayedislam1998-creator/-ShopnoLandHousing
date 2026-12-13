'use client'

import ShowcasePropertyGrid from '@/components/elements/ShowcasePropertyGrid'
import type { GadgetContent, GadgetExtraData } from '@/components/gadgets/types'
import Link from 'next/link'

export default function Properties3({ content, extraData }: { content?: GadgetContent; extraData?: GadgetExtraData }) {
  const bgUrl = content?.backgroundImage || ""

  return (
    <div
      className="properties3-section-area sp2"
      style={
        bgUrl
          ? {
              backgroundImage: `url(${bgUrl})`,
              backgroundPosition: 'center',
              backgroundRepeat: 'no-repeat',
              backgroundSize: 'cover',
            }
          : { backgroundColor: '#f8fafc' }
      }
    >
      <div className="container">
        <div className="row">
          <div className="col-lg-12">
            <div className="property-heading heading2 space-margin60">
              <div className="hedaing1">
                <h5 data-aos="fade-left" data-aos-duration={800}>
                  {content?.eyebrow || 'Featured Listings'}
                </h5>
                <div className="space20" />
                <h2 className="text-anime-style-3">
                  {content?.heading || 'Our Products & Properties'}
                </h2>
              </div>
              <div className="btn-area1">
                <Link href={content?.primaryCtaHref === '/sidebar-grid' ? '/properties' : (content?.primaryCtaHref || '/properties')} className="theme-btn4">
                  {content?.primaryCtaLabel || 'View All Products'}{' '}
                  <span className="arrow1">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width={24} height={24} fill="currentColor">
                      <path d="M12 13H4V11H12V4L20 12L12 20V13Z" />
                    </svg>
                  </span>
                  <span className="arrow2">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width={24} height={24} fill="currentColor">
                      <path d="M12 13H4V11H12V4L20 12L12 20V13Z" />
                    </svg>
                  </span>
                </Link>
              </div>
            </div>
          </div>
        </div>
        <ShowcasePropertyGrid properties={extraData?.showcaseProperties} categories={extraData?.categories} />
      </div>
    </div>
  )
}
