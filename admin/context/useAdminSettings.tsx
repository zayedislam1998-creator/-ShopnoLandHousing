'use client'

import { createContext, useContext, useMemo, type ReactNode } from 'react'

export type AdminCurrencySettings = {
  currencyCode: string
  currencySign: string
}

const AdminSettingsContext = createContext<AdminCurrencySettings>({
  currencyCode: 'BDT',
  currencySign: '৳',
})

export function AdminSettingsProvider({
  initialCurrencyCode,
  initialCurrencySign,
  children,
}: {
  initialCurrencyCode: string
  initialCurrencySign: string
  children: ReactNode
}) {
  const settings = useMemo<AdminCurrencySettings>(
    () => ({
      currencyCode: initialCurrencyCode || 'BDT',
      currencySign: initialCurrencySign || '৳',
    }),
    [initialCurrencyCode, initialCurrencySign],
  )

  return <AdminSettingsContext.Provider value={settings}>{children}</AdminSettingsContext.Provider>
}

export function useAdminSettings(): AdminCurrencySettings {
  return useContext(AdminSettingsContext)
}
