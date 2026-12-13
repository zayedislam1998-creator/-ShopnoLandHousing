'use client'

import FeaturedProductSlider from '@/components/elements/FeaturedProductSlider'
import type { GadgetContent, GadgetExtraData } from '@/components/gadgets/types'

export default function Items2({ content, extraData }: { content?: GadgetContent; extraData?: GadgetExtraData }) {
  return (
    <FeaturedProductSlider
      sectionClassName="items2-section-area sp1"
      defaultBg=""
      content={content}
      extraData={extraData}
    />
  )
}
