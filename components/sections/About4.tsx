
'use client'

import Link from 'next/link'
import { useSiteSettings } from '@/components/common/SiteSettingsProvider'
import type { GadgetContent, GadgetExtraData } from '@/components/gadgets/types'
import { BRAND_BANNER_2, BRAND_BANNER_3 } from '@/lib/brand-media'
import { DEFAULT_SITE_SETTINGS, resolveAboutStats } from '@/lib/site-settings-shared'

export default function About4({ content, extraData }: { content?: GadgetContent; extraData?: GadgetExtraData }) {
	const settings = useSiteSettings()
	const about = settings.aboutConfig || {}
	const primaryImg = content?.images?.[0] || about.primaryImage || BRAND_BANNER_2
	const secondaryImg = content?.images?.[1] || about.secondaryImage || BRAND_BANNER_3
	const eyebrow = content?.eyebrow || about.eyebrow || `About ${settings.siteName}`
	const heading = content?.heading || about.heading || DEFAULT_SITE_SETTINGS.aboutConfig.heading || settings.siteName
	const description =
		content?.description ||
		content?.subheading ||
		about.description ||
		DEFAULT_SITE_SETTINGS.aboutConfig.description ||
		settings.footerText
	const { stat1Label, stat1Value, stat2Label, stat2Value, stat3Label, stat3Value } = resolveAboutStats(
		about,
		extraData?.categories?.length,
		extraData?.productCount,
	)

	return (
		<>

			<div className="about4-section-area about4-modern sp1">
				<div className="container">
					<div className="about4-highlight-shell">
						<div className="row align-items-center g-4">
							<div className="col-lg-5">
								<div className="about-images-area">
									<div className="row g-3 align-items-center">
										<div className="col-6">
											<div className="img2 image-anime reveal">
												<img src={primaryImg} alt={settings.siteName} />
											</div>
										</div>
										<div className="col-6">
											<div className="img1 image-anime reveal">
												<img src={secondaryImg} alt={settings.siteName} />
											</div>
										</div>
									</div>
								</div>
							</div>
							<div className="col-lg-7">
								<div className="about-heading heading3">
								<h5 data-aos="fade-left" data-aos-duration={800}>{eyebrow}</h5>
								<div className="space12" />
								<h2 className="about4-heading-clean">{heading}</h2>
								<div className="space12" />
								<p data-aos="fade-left" data-aos-duration={900}>{description}</p>
								<div className="space20" />
								<div className="counter-boxes" data-aos="fade-left" data-aos-duration={1000}>
									<div className="row g-2">
										<div className="col-lg-4 col-md-4 col-4">
											<div className="counter-boxarea text-center">
												<h2>{stat1Value}</h2>
												<p>{stat1Label}</p>
											</div>
										</div>
										<div className="col-lg-4 col-md-4 col-4">
											<div className="counter-boxarea text-center">
												<h2>{stat2Value}</h2>
												<p>{stat2Label}</p>
											</div>
										</div>
										<div className="col-lg-4 col-md-4 col-4">
											<div className="counter-boxarea text-center">
												<h2>{stat3Value}</h2>
												<p>{stat3Label}</p>
											</div>
										</div>
									</div>
								</div>
								<div className="space20" />
								<div className="btn-area1" data-aos="fade-left" data-aos-duration={1200}>
									<Link href={content?.primaryCtaHref || "/properties"} className="theme-btn5">{content?.primaryCtaLabel || 'Learn More'} <span className="arrow1"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width={24} height={24} fill="currentColor">
										<path d="M12 13H4V11H12V4L20 12L12 20V13Z" />
									</svg></span><span className="arrow2"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width={24} height={24} fill="currentColor">
										<path d="M12 13H4V11H12V4L20 12L12 20V13Z" />
									</svg></span></Link>
								</div>
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>
		</>
	)
}
