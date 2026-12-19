'use client';
import type { GadgetContent, GadgetExtraData } from '@/components/gadgets/types';
import Link from 'next/link';
import { Autoplay, Pagination } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';
import { useRef } from 'react';

const swiperOptions = {
	modules: [Autoplay, Pagination],
	slidesPerView: 3,
	spaceBetween: 30,
	autoplay: {
		delay: 2500,
		disableOnInteraction: false,
	},
	loop: false,
	pagination: {
		el: '.swiper-pagination',
		clickable: true,
	},
	breakpoints: {
		320: { slidesPerView: 1, spaceBetween: 30 },
		575: { slidesPerView: 2, spaceBetween: 30 },
		767: { slidesPerView: 2, spaceBetween: 30 },
		991: { slidesPerView: 3, spaceBetween: 30 },
		1199: { slidesPerView: 5, spaceBetween: 30 },
		1350: { slidesPerView: 5, spaceBetween: 30 },
	},
};

const LOCATION_IMAGES = [
	'/uploads/hero/31eb9b32-a069-49c0-8c0a-ce9ffa5b6dbb-real_estate_promotional_banner_c-_ab97ffd4.jpg?v=2',
	'/uploads/hero/bd869beb-6ecf-4acb-82fc-7ba78f406599-create_promotional_real_estate_b-_54722168.jpg?v=2',
	'/uploads/hero/63cc5e9b-8978-44fb-b564-1265e2245e54-website_hero_banner_design_59a692da-jpg_faf80c4f.jpg?v=2',
	'/product-placeholder.svg',
	'/uploads/hero/31eb9b32-a069-49c0-8c0a-ce9ffa5b6dbb-real_estate_promotional_banner_c-_ab97ffd4.jpg?v=2',
];

const FALLBACK_SLIDES = [
	{ img: '/uploads/hero/31eb9b32-a069-49c0-8c0a-ce9ffa5b6dbb-real_estate_promotional_banner_c-_ab97ffd4.jpg?v=2', count: '13+', location: 'Tangail', href: '/properties' },
];

export default function PropertyLocation1({ content, extraData }: { content?: GadgetContent; extraData?: GadgetExtraData }) {
	const swiperRef = useRef<any>(null); // Ref to control Swiper
	const dynamicSlides = (extraData?.categories ?? []).map((cat, idx) => ({
		img: cat.coverImage || LOCATION_IMAGES[idx % LOCATION_IMAGES.length],
		count: cat.productCount,
		location: cat.name,
		href: `/properties?category=${encodeURIComponent(cat.slug)}`,
	}));
	const activeSlides =
		content?.items && content.items.length > 0
			? content.items.map((item, idx) => ({
					img: item.image || LOCATION_IMAGES[idx % LOCATION_IMAGES.length],
					count: item.subtitle || '0',
					location: item.title || 'Category',
					href: item.href || '/properties',
				}))
			: dynamicSlides.length > 0
				? dynamicSlides
				: FALLBACK_SLIDES;

	const handlePrev = () => {
		if (swiperRef.current && swiperRef.current.swiper) {
			swiperRef.current.swiper.slidePrev();
		}
	};

	const handleNext = () => {
		if (swiperRef.current && swiperRef.current.swiper) {
			swiperRef.current.swiper.slideNext();
		}
	};

	return (
		<>
			<div className="property-location-section-area sp1">
				<div className="container">
					<div className="row">
						<div className="col-lg-6 m-auto">
							<div className="property-headeing heading1 space-margin60 text-center">
								<h5>{content?.eyebrow || 'Categories'}</h5>
								<div className="space20" />
								<h2 className="text-anime-style-3">{content?.heading || 'Explore Our Business Categories'}</h2>
							</div>
						</div>
					</div>
					<div className="row">
						<div className="col-lg-12" data-aos="fade-up" data-aos-duration={1000}>
							<Swiper ref={swiperRef} {...swiperOptions} className="property-single-slider">
								{activeSlides.map((slide, index) => (
									<SwiperSlide key={index} className="propety-single-boxarea">
										<div className="img1 image-anime">
											<img src={slide.img} alt={slide.location} />
										</div>
										<h3>{slide.count}</h3>
										<Link href={slide.href}>{slide.location}</Link>
									</SwiperSlide>
								))}
							</Swiper>
							{/* Custom navigation buttons */}
							<div className="navigation-arrows">
								<div className="prev-arrow" onClick={handlePrev}>
									<i className="fa-solid fa-angle-left" />
								</div>
								<div className="next-arrow" onClick={handleNext}>
									<i className="fa-solid fa-angle-right" />
								</div>
							</div>
						</div>
					</div>
				</div>
			</div>
		</>
	);
}