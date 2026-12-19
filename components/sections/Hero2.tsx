'use client'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import type { GadgetContent } from '@/components/gadgets/types'
import { resolveHeroFit, resolveHeroImages, resolveHeroRatio } from './hero-images'

const Slider = dynamic(() => import('react-slick'), { ssr: false })

export default function Hero2({ content }: { content?: GadgetContent }) {
	const images = resolveHeroImages(content)
	const ratio = resolveHeroRatio(content)
	const fit = resolveHeroFit(content)
	const eyebrow = content?.eyebrow || 'Shopno Green City Ltd.'
	const heading = content?.heading || 'Construction, Housing, Hospitality & Healthcare'
	const ctaLabel = content?.primaryCtaLabel || 'Explore Our Catalog'
	const ctaHref = content?.primaryCtaHref || '/properties'

	const settings1 = {
		autoplay: images.length > 1,
		autoplaySpeed: 3500,
		speed: 1200,
		slidesToShow: 1,
		slidesToScroll: 1,
		pauseOnHover: false,
		dots: false,
		arrows: false,
		cssEase: 'linear',
		fade: true,
		draggable: images.length > 1,
	}

	return (
		<div>
			<Slider {...settings1} className="hero2-slider-sectionarea">
				{images.map((imgUrl, idx) => (
					<div key={`${imgUrl}-${idx}`} className="hero2-slider-area" style={ratio !== 'auto' ? { aspectRatio: ratio } : undefined}>
						<div className="img1">
							<img src={imgUrl} alt={heading} style={{ objectFit: fit }} loading="eager" decoding="async" />
						</div>
						<div className="container">
							<div className="row">
								<div className="col-lg-5">
									<div className="hero2-header">
										<h5>{eyebrow}</h5>
										<div className="space20" />
										<h1>{heading}</h1>
										<div className="space20" />
										<div className="btn-area1">
											<Link href={ctaHref} className="theme-btn3">
												{ctaLabel}{' '}
												<span className="arrow1">
													<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width={24} height={24} fill="currentColor">
														<path d="M12 13H4V11H12V4L20 12L12 20V13Z" />
													</svg>
												</span>
												<span className="arrow2">
													<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width={24} height={24} fill="currentColor">
														<path d="M12 13H4V11H12V4L20 12L12 20V13Z" />
													</svg>
												</span>
											</Link>
										</div>
									</div>
								</div>
							</div>
						</div>
					</div>
				))}
			</Slider>
		</div>
	)
}
