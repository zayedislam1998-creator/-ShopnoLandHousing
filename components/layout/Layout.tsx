
"use client"

import AOS from 'aos'
import 'aos/dist/aos.css'
import dynamic from "next/dynamic"
import { useEffect, useState } from "react"
import AddClassBody from '../elements/AddClassBody'
import AnimatedText from '../elements/animateText'
import BackToTop from '../elements/BackToTop'
// import { setupTabSwitcher } from '../elements/setupTabSwitcher'
import { useTabSwitcher } from '../elements/setupTabSwitcher'
import { setupToggleFilters } from '../elements/setupToggleFilters'
import useNiceSelect from '../elements/useNiceSelect'
import { useScrollHeader } from '../elements/useScrollHeader'
import { useSearchFormToggle } from '../elements/useSearchFormToggle'
import { useUIHandlers } from '../elements/useUIHandlers'
import Footer1 from './footer/Footer1'
import Footer2 from './footer/Footer2'
import Footer3 from './footer/Footer3'
import Footer4 from './footer/Footer4'
import Header1 from "./header/Header1"
import Header2 from './header/Header2'
import Header3 from './header/Header3'
import Header4 from './header/Header4'
import Header5 from './header/Header5'
import MobileMenu from './MobileMenu'
import MobileBottomNav from './MobileBottomNav'
import { MobileUIProvider } from './MobileUIContext'
import Search from './Search'
import { useSiteSettings } from '../common/SiteSettingsProvider'
const BootstrapComponents = dynamic(() => import("../elements/BootstrapComponents"), { ssr: false })

interface LayoutProps {
	headerStyle?: Number
	footerStyle?: Number
	children?: React.ReactNode
	breadcrumbTitle?: string
}


export default function Layout({ headerStyle, footerStyle, breadcrumbTitle, children }: LayoutProps) {
	const siteSettings = useSiteSettings()
	const resolvedHeaderStyle = Number(headerStyle ?? siteSettings.headerStyle ?? 4)
	const resolvedFooterStyle = Number(footerStyle ?? siteSettings.footerStyle ?? 4)
	// Mobile Menu
	const [isMobileMenu, setMobileMenu] = useState<boolean>(false)
	const handleMobileMenu = (): void => setMobileMenu(!isMobileMenu)

	useEffect(() => {
		AOS.init({ once: true })
		AOS.refreshHard()
	}, [headerStyle, footerStyle, children])
	// useRevealAnimation()
	useScrollHeader()
	useSearchFormToggle()

	useTabSwitcher()
	useUIHandlers()

	useNiceSelect()
	// BootstrapComponents()
	useEffect(() => {
		// Call the function after the component mounts
		setupToggleFilters()

		// Optional: Clean up event listeners when component unmounts
		return () => {
			// You could add cleanup code here if needed
			// For example, removing event listeners
		}
	}, [])
	// setupToggleFilters()

	return (
		<MobileUIProvider>
			<div id="top" />
			<AddClassBody headerStyle={resolvedHeaderStyle} />
			<AnimatedText />
			<BootstrapComponents />
			{resolvedHeaderStyle == 1 ? <Header1 /> : null}
			{resolvedHeaderStyle == 2 ? <Header2 /> : null}
			{resolvedHeaderStyle == 3 ? <Header3 /> : null}
			{resolvedHeaderStyle == 4 ? <Header4 /> : null}
			{resolvedHeaderStyle == 5 ? <Header5 /> : null}
			<Search />
			<MobileMenu isMobileMenu={isMobileMenu} handleMobileMenu={handleMobileMenu} />
			{children}
			{resolvedFooterStyle == 1 ? < Footer1 /> : null}
			{resolvedFooterStyle == 2 ? < Footer2 /> : null}
			{resolvedFooterStyle == 3 ? < Footer3 /> : null}
			{resolvedFooterStyle == 4 ? < Footer4 /> : null}
			<div className="d-lg-none mobile-app-safe-spacer" />
			<MobileBottomNav />
			<BackToTop target="#top" />
		</MobileUIProvider>
	)
}
