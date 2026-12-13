'use client'

import { Heart } from 'lucide-react'
import { useState } from 'react'
import { useAccountFavorites } from '@/components/common/AuthSessionProvider'

type FavoriteToggleButtonProps = {
  propertyId: string
  className?: string
  showLabel?: boolean
}

export default function FavoriteToggleButton({
  propertyId,
  className = '',
  showLabel = false,
}: FavoriteToggleButtonProps) {
  const { isFavorite, toggleFavorite } = useAccountFavorites()
  const [busy, setBusy] = useState(false)
  const saved = isFavorite(propertyId)

  const handleClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault()
    e.stopPropagation()
    if (busy) return
    setBusy(true)
    try {
      await toggleFavorite(propertyId)
    } finally {
      setBusy(false)
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={busy}
      aria-pressed={saved}
      aria-label={saved ? 'Remove from saved properties' : 'Save property to favorites'}
      title={saved ? 'Saved in My Account' : 'Save Property'}
      className={`portal-fav-btn ${saved ? 'is-saved' : ''} ${className}`.trim()}
    >
      <Heart size={16} fill={saved ? 'currentColor' : 'none'} strokeWidth={2.2} aria-hidden="true" />
      {showLabel ? <span>{saved ? 'Saved' : 'Save'}</span> : null}
    </button>
  )
}
