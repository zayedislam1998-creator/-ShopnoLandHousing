import "@/styles/plugins/bootstrap.min.css"
import "@/styles/plugins/aos.css"
import "@/styles/plugins/site-icons.css"
import "@/styles/plugins/magnific-popup.css"
import "@/styles/plugins/mobile.css"
import "@/styles/plugins/nice-select.css"
import "@/styles/plugins/owlcarousel.min.css"
import "@/styles/plugins/sidebar.css"
import "@/styles/plugins/slick-slider.css"
import "react-toastify/dist/ReactToastify.css"
import "swiper/css"
import "swiper/css/navigation"
import "swiper/css/pagination"
import "swiper/css/free-mode"
import "swiper/css/thumbs"
import "@/styles/main.css"
import "@/styles/header-modern.css"
import "@/styles/home-modern.css"
import "@/styles/mobile-app.css"
import "@/styles/portal.css"

import AuthSessionProvider from '@/components/common/AuthSessionProvider'
import ContentUpdateListener from '@/components/common/ContentUpdateListener'
import { SiteSettingsProvider } from '@/components/common/SiteSettingsProvider'
import StoreProvider from '@/features/StoreProvider'
import { getSiteIcon, getRenderSiteSettings } from '@/lib/site-settings'
import type { Metadata, Viewport } from "next"
import NextTopLoader from 'nextjs-toploader'

export const viewport: Viewport = {
	width: 'device-width',
	initialScale: 1,
	viewportFit: 'cover',
	themeColor: '#1b4d3e',
}
import { Inter } from "next/font/google"

const inter = Inter({
	weight: ['300', '400', '500', '600', '700', '800', '900'],
	subsets: ['latin'],
	display: 'swap',
})

export async function generateMetadata(): Promise<Metadata> {
	const settings = await getRenderSiteSettings()
	const icon = getSiteIcon(settings)
	return {
		title: settings.seoMeta.title || `${settings.siteName} — Real Estate & Housing`,
		description: settings.seoMeta.description || settings.tagline,
		icons: icon ? { icon } : undefined,
	}
}

export default async function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode
}>) {
	const settings = await getRenderSiteSettings()
	const styleNum = settings.headerStyle ?? 4
	const normalized = styleNum === 5 ? 1 : Math.min(4, Math.max(1, styleNum))
	const bodyClass = `homepage${normalized}-body`

	return (
		<html lang="en" data-scroll-behavior="smooth">
			<body className={`${inter.className} ${bodyClass}`}>
				<NextTopLoader color="#ff6b1e" showSpinner={false} />
				<ContentUpdateListener />
				<AuthSessionProvider>
					<StoreProvider>
						<SiteSettingsProvider settings={settings}>
							{children}
						</SiteSettingsProvider>
					</StoreProvider>
				</AuthSessionProvider>
			</body>
		</html>
	)
}
