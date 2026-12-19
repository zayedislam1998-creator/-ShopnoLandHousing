import { Suspense } from 'react'
import AccountDashboardClient from '@/components/account/AccountDashboardClient'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'My Account Portal — Shopno Green City Ltd.',
}

export default function AccountPortalPage() {
  return (
    <main className="account-page">
      <Suspense fallback={<div className="py-5 text-center">Loading portal...</div>}>
        <AccountDashboardClient />
      </Suspense>
    </main>
  )
}
