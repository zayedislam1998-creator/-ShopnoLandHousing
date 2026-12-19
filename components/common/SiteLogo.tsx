'use client'

import { useState } from 'react'
import { useSiteSettings } from './SiteSettingsProvider'

export default function SiteLogo({ light = false, maxHeight }: { light?: boolean; maxHeight?: number }) {
  const { siteName, logoUrl, logoLightUrl, faviconUrl } = useSiteSettings()
  const src = (light && logoLightUrl) || logoUrl || logoLightUrl || faviconUrl

  const [failedSrc, setFailedSrc] = useState('')

  return src && src !== failedSrc
    ? <img key={src} src={src} alt={siteName}
        ref={image => {
          if (image?.complete && !image.naturalWidth) setFailedSrc(src)
        }}
        onError={() => setFailedSrc(src)}
        style={{ maxHeight, maxWidth: '100%', width: 'auto', height: 'auto', objectFit: 'contain' }} />
    : <span>{siteName}</span>
}
