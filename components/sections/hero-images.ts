import type { CSSProperties } from 'react'
import type { GadgetContent } from '@/components/gadgets/types'
import { BRAND_BANNERS } from '@/lib/brand-media'

export const HERO_ASPECT_OPTIONS = [
  { value: 'auto', label: 'Auto (Original Ratio · No Crop)' },
  { value: '21/9', label: '21:9 (Ultrawide Cinema)' },
  { value: '16/5', label: '16:5 (Extra Wide Banner)' },
  { value: '16/6', label: '16:6 (Slim Banner)' },
  { value: '16/7', label: '16:7 (Balanced Wide)' },
  { value: '16/9', label: '16:9 (Standard HD)' },
  { value: '3/1', label: '3:1 (Compact Ribbon)' },
] as const

const ALLOWED_RATIOS = new Set<string>(HERO_ASPECT_OPTIONS.map((o) => o.value))

export function resolveHeroImages(content?: GadgetContent): string[] {
  const images = (content?.images ?? []).filter(Boolean)
  if (images.length > 0) return images
  if (content?.backgroundImage) return [content.backgroundImage]
  return [...BRAND_BANNERS]
}

export function resolveHeroRatio(content?: GadgetContent): string {
  const raw = content?.aspectRatio
  return raw && ALLOWED_RATIOS.has(raw) ? raw : 'auto'
}

export function resolveHeroFit(content?: GadgetContent): 'contain' | 'cover' {
  return content?.imageFit === 'cover' ? 'cover' : 'contain'
}

export function getHeroSlideImgStyle(content?: GadgetContent): CSSProperties {
  const ratio = resolveHeroRatio(content)
  if (ratio === 'auto') {
    return {
      width: '100%',
      height: 'auto',
      display: 'block',
    }
  }
  return {
    width: '100%',
    height: 'auto',
    aspectRatio: ratio,
    objectFit: resolveHeroFit(content),
    display: 'block',
    backgroundColor: '#f8fafc',
  }
}
