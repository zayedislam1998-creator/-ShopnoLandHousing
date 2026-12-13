import AppProvidersWrapper from '@admin/components/wrappers/AppProvidersWrapper'
import type { Metadata } from 'next'
import { Figtree } from 'next/font/google'
import NextTopLoader from 'nextjs-toploader'
import 'choices.js/public/assets/styles/choices.min.css'
import '@admin/assets/scss/app.scss'
import 'react-toastify/dist/ReactToastify.css'
import '@/styles/admin-modern.css'
import { SiteSettingsProvider } from '@/components/common/SiteSettingsProvider'
import { getSiteIcon, getRenderSiteSettings } from '@/lib/site-settings'
import { AdminSettingsProvider } from '@admin/context/useAdminSettings'

const figtree = Figtree({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700', '800', '900'],
  display: 'swap',
})

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getRenderSiteSettings()
  const icon = getSiteIcon(settings)
  return {
    title: {
      template: '%s | ' + settings.siteName + ' Admin',
      default: settings.siteName + ' | Admin Dashboard',
    },
    description: settings.siteName + ' Real Estate Management Admin Panel',
    icons: icon ? { icon } : undefined,
  }
}

export default async function AdminRootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const settings = await getRenderSiteSettings()
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body className={figtree.className}>
        <NextTopLoader color="#ff6b1e" showSpinner={false} />
        <SiteSettingsProvider settings={settings}>
          <AdminSettingsProvider initialCurrencyCode={settings.currencyCode} initialCurrencySign={settings.currencySign}>
            <AppProvidersWrapper>{children}</AppProvidersWrapper>
          </AdminSettingsProvider>
        </SiteSettingsProvider>
      </body>
    </html>
  )
}
