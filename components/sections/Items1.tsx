'use client';
import { useSiteSettings } from '@/components/common/SiteSettingsProvider';
import type { GadgetContent, GadgetExtraData } from '@/components/gadgets/types';
import { formatProductPrice } from '@/lib/product-display';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useRef } from 'react';
import { Settings } from 'react-slick'; // Import Settings type from react-slick

// Dynamically import Slider with SSR disabled
const Slider = dynamic(() => import('react-slick'), { ssr: false });

// Extend Settings interface to include ref
interface SliderSettings extends Settings {
	ref?: React.RefObject<any>;
}

const settings: SliderSettings = {
	slidesToScroll: 1,
	arrows: false,
	dots: false,
	autoplay: true,
	autoplaySpeed: 4000,
	speed: 2000,
	vertical: true,
	verticalSwiping: true,
	slidesToShow: 1,
	responsive: [
		{ breakpoint: 1400, settings: { slidesToShow: 1, slidesToScroll: 1, infinite: true } },
		{ breakpoint: 1024, settings: { slidesToShow: 1, slidesToScroll: 1, infinite: true } },
		{ breakpoint: 600, settings: { slidesToShow: 1, slidesToScroll: 1 } },
		{ breakpoint: 480, settings: { slidesToShow: 1, slidesToScroll: 1 } },
		{ breakpoint: 375, settings: { slidesToShow: 1, slidesToScroll: 1 } },
		{ breakpoint: 320, settings: { slidesToShow: 1, slidesToScroll: 1 } },
	],
};

export default function Items1({ content, extraData }: { content?: GadgetContent; extraData?: GadgetExtraData }) {
	const siteSettings = useSiteSettings();
	const currency = siteSettings.currencySign || '৳';
	const sliderRef = useRef<any>(null); // You can refine this type if you have Slider's type definitions
	const dynamicSlides = (extraData?.showcaseProperties ?? []).slice(0, 6).map((p) => ({
		location: [p.address, p.city].filter(Boolean).join(', ') || 'Tangail',
		title: p.title,
		price: formatProductPrice(p, currency),
		href: p.slug ? `/properties/${p.slug}` : '/properties',
	}));
	const displaySlides = dynamicSlides.length > 0
		? dynamicSlides
		: [{ location: siteSettings.address || 'Tangail', title: siteSettings.siteName, price: 'Contact for Price', href: '/properties' }];

	const handlePrev = () => {
		sliderRef.current?.slickPrev(); // Navigate to previous slide
	};

	const handleNext = () => {
		sliderRef.current?.slickNext(); // Navigate to next slide
	};

	return (
		<>
			<div
				className="items-section-area sp1"
				style={{
					backgroundColor: '#f8fafc',
				}}
			>
				<div className="container">
					<div className="row align-items-center">
						<div className="col-lg-4">
							<div className="item-header heading1">
								<h5 data-aos="fade-left" data-aos-duration={800}>
									{content?.eyebrow || 'What We Offer'}
								</h5>
								<div className="space20" />
								<h2 className="text-anime-style-3">{content?.heading || 'Featured Products & Services'}</h2>
								<div className="space16" />
								<p data-aos="fade-left" data-aos-duration={900}>
									{content?.description || siteSettings.aboutConfig?.description || siteSettings.footerText}
								</p>
								<div className="space28" />
								<div className="btn-area1" data-aos="fade-left" data-aos-duration={1000}>
									<Link href={content?.primaryCtaHref || '/properties'} className="theme-btn1">
										{content?.primaryCtaLabel || 'View All Products'}{' '}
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
						<div className="col-lg-3" />
						<div className="col-lg-4">
							<Slider ref={sliderRef} {...settings} className="box-slider">
								{displaySlides.map((slide, index) => (
									<div key={index} className="item-featured-boxarea">
										<h5>
											<span>
												<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
													<path d="M12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12C22 17.5228 17.5228 22 12 22ZM12 20C16.4183 20 20 16.4183 20 12C20 7.58172 16.4183 4 12 4C7.58172 4 4 7.58172 4 12C4 16.4183 7.58172 20 12 20ZM7 11.5L16 8L12.5 17.0021L11 13L7 11.5Z" />
												</svg>
											</span>{' '}
											{slide.location}
										</h5>
										<div className="space20" />
										<h2>{slide.title}</h2>
										<div className="space28" />
										<h3>{slide.price}</h3>
										<div className="space28" />
										<div className="btn-area1">
											<Link href={slide.href} className="theme-btn1">
												View Details{' '}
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
								))}
							</Slider>
						</div>
						<div className="col-lg-1">
							<div className="testimonial-arrows">
								<div className="prev-arrow" onClick={handlePrev}>
									<button>
										<i className="fa-solid fa-angle-up" />
									</button>
								</div>
								<div className="next-arrow" onClick={handleNext}>
									<button>
										<i className="fa-solid fa-angle-down" />
									</button>
								</div>
							</div>
						</div>
					</div>
				</div>
			</div>
		</>
	);
}