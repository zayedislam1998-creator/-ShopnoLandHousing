'use client'

import { DEFAULT_SITE_SETTINGS, type PublicSiteSettings } from '@/lib/site-settings-shared'
import { createContext, useContext } from 'react'

const SiteSettingsContext = createContext<PublicSiteSettings>(DEFAULT_SITE_SETTINGS)

export function SiteSettingsProvider({
  settings,
  children,
}: {
  settings: PublicSiteSettings
  children: React.ReactNode
}) {
  return <SiteSettingsContext.Provider value={settings}>{children}</SiteSettingsContext.Provider>
}

export function useSiteSettings(): PublicSiteSettings {
  return useContext(SiteSettingsContext)
}
