'use client'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import type { GadgetContent } from '@/components/gadgets/types'
import { resolveHeroFit, resolveHeroImages, resolveHeroRatio } from './hero-images'

const Slider = dynamic(() => import('react-slick'), { ssr: false })

const PrevArrow = (props: any) => {
	const { className, onClick } = props;
	return (
		<div className="testimonial-prev-arrow slick-arrow" onClick={onClick}>
			<button><i className="fa-solid fa-angle-left" /></button>
		</div>
	);
};

const NextArrow = (props: any) => {
	const { className, onClick } = props;
	return (
		<div className="testimonial-next-arrow slick-arrow" onClick={onClick}>
			<button><i className="fa-solid fa-angle-right" /></button>
		</div>
	);
};

const settings = {
	autoplay: true,
	autoplaySpeed: 5000,
	speed: 1500,
	slidesToShow: 1,
	slidesToScroll: 1,
	pauseOnHover: false,
	dots: false,
	arrows: true,
	prevArrow: <PrevArrow />,
	nextArrow: <NextArrow />,
	pauseOnDotsHover: true,
	cssEase: 'linear',
	fade: true,
	draggable: true,
};

const DEFAULT_SLIDES = [
	{
		subtitle: 'স্বপ্ন গ্রীন সিটি লিমিটেড | Shopno Green City Ltd.',
		title: 'Trusted Construction, Housing & Services',
		btn1Text: 'Explore Our Catalog',
	},
	{
		subtitle: 'স্বপ্ন গ্রীন সিটি লিমিটেড | Shopno Green City Ltd.',
		title: 'AAC Blocks, Housing & Hospitality',
		btn1Text: 'View All Products',
	},
	{
		subtitle: 'স্বপ্ন গ্রীন সিটি লিমিটেড | Shopno Green City Ltd.',
		title: 'Multi-Business Initiative in Tangail',
		btn1Text: 'Explore Now',
	},
];

export default function Hero1({ content }: { content?: GadgetContent }) {
	const images = resolveHeroImages(content)
	const ratio = resolveHeroRatio(content)
	const fit = resolveHeroFit(content)
	const activeSlides = images.map((img, idx) => {
		const fallback = DEFAULT_SLIDES[idx % DEFAULT_SLIDES.length]
		return {
			img,
			subtitle: idx === 0 ? (content?.eyebrow || fallback.subtitle) : fallback.subtitle,
			title: idx === 0 ? (content?.heading || fallback.title) : fallback.title,
			btn1Text: idx === 0 ? (content?.primaryCtaLabel || fallback.btn1Text) : fallback.btn1Text,
			btnHref: content?.primaryCtaHref || '/properties',
		}
	})

	return (
		<>
			<Slider {...settings} className="hero-area-slider">
				{activeSlides.map((slide, index) => (
					<div key={index} className="hero1-section-area" style={ratio !== 'auto' ? { aspectRatio: ratio, padding: '80px 0' } : undefined}>
						<img src={slide.img} alt={slide.title} className="hero-img1" style={{ objectFit: fit }} loading="eager" decoding="async" />
						<div className="container">
							<div className="row">
								<div className="col-lg-12">
									<div className="hero-header-area text-center">
										<h5>{slide.subtitle}</h5>
										<div className="space32" />
										<h1>{slide.title}</h1>
										<div className="space40" />
										<div className="btn-area1">
											<Link href={slide.btnHref} className="theme-btn1">
												{slide.btn1Text}{' '}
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
											<Link href="/property-halfmap-grid" className="theme-btn2">
												View Listings{' '}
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
		</>
	);
}
