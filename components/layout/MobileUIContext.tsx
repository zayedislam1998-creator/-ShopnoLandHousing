'use client'

import { usePathname } from 'next/navigation'
import { createContext, useCallback, useContext, useState } from 'react'

type MobileUIContextValue = {
  drawerOpen: boolean
  searchOpen: boolean
  contactOpen: boolean
  openDrawer: () => void
  openSearch: () => void
  openContact: () => void
  closeAll: () => void
}

const MobileUIContext = createContext<MobileUIContextValue>({
  drawerOpen: false,
  searchOpen: false,
  contactOpen: false,
  openDrawer: () => {},
  openSearch: () => {},
  openContact: () => {},
  closeAll: () => {},
})

export function MobileUIProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [panel, setPanel] = useState<{ path: string; kind: 'drawer' | 'search' | 'contact' } | null>(null)
  const active = panel?.path === pathname ? panel.kind : null
  if (panel && panel.path !== pathname) setPanel(null)
  const closeAll = useCallback(() => setPanel(null), [])
  const openDrawer = useCallback(() => setPanel({ path: pathname, kind: 'drawer' }), [pathname])
  const openSearch = useCallback(() => setPanel({ path: pathname, kind: 'search' }), [pathname])
  const openContact = useCallback(() => setPanel({ path: pathname, kind: 'contact' }), [pathname])

  return (
    <MobileUIContext.Provider
      value={{
        drawerOpen: active === 'drawer',
        searchOpen: active === 'search',
        contactOpen: active === 'contact',
        openDrawer,
        openSearch,
        openContact,
        closeAll,
      }}
    >
      {children}
    </MobileUIContext.Provider>
  )
}

export function useMobileUI() {
  return useContext(MobileUIContext)
}
