'use client'

import ShowcasePropertyGrid from '@/components/elements/ShowcasePropertyGrid'
import type { GadgetContent, GadgetExtraData } from '@/components/gadgets/types'

export default function Properties1({ content, extraData }: { content?: GadgetContent; extraData?: GadgetExtraData }) {
  const bgUrl = content?.backgroundImage || ""

  return (
    <div
      className="properties-section-area sp2"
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
          <div className="col-lg-6 m-auto">
            <div className="property-heading heading1 text-center space-margin60">
              <h5>{content?.eyebrow || 'Featured Listings'}</h5>
              <div className="space20" />
              <h2 className="text-anime-style-3">{content?.heading || 'Our Products & Properties'}</h2>
            </div>
          </div>
        </div>
        <ShowcasePropertyGrid properties={extraData?.showcaseProperties} categories={extraData?.categories} />
      </div>
    </div>
  )
}
