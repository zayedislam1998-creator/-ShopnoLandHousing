'use client'
import type { GadgetContent, GadgetExtraData } from '@/components/gadgets/types'
import Link from 'next/link'
import { Autoplay, Navigation, Pagination } from "swiper/modules"
import { Swiper, SwiperSlide } from "swiper/react"

const swiperFade = {
	modules: [Autoplay, Pagination, Navigation],
	spaceBetween: 0,
	slidesPerView: 1,
	freeMode: true,
	watchSlidesProgress: true,
	autoplay: {
		delay: 2500,
	},
	pagination: {
		el: '.swiper-pagination',
		clickable: true,
	},
	navigation: {
		nextEl: '.swiper-button-next',
		prevEl: '.swiper-button-prev',
	},
}

const LOCATION_IMAGES = [
	'/uploads/hero/fd50f377-f504-4f84-8ec0-e70650cde3a6-shopno-banner-1.jpg',
	'/uploads/hero/5c1a5550-df02-46ca-b5b6-912b84384574-shopno-banner-2.jpg',
	'/uploads/hero/70f14875-f19f-4453-bcb0-503d2b2192ff-shopno-banner-3.jpg',
	'/product-placeholder.svg',
	'/uploads/hero/5c1a5550-df02-46ca-b5b6-912b84384574-shopno-banner-2.jpg',
	'/uploads/hero/70f14875-f19f-4453-bcb0-503d2b2192ff-shopno-banner-3.jpg',
]

const COL_CLASSES = [
	'col-lg-3 col-md-6',
	'col-lg-4 col-md-6',
	'col-lg-5 col-md-6',
	'col-lg-5 col-md-6',
	'col-lg-4 col-md-6',
	'col-lg-3 col-md-6',
]

export default function PropertyLocation2({ content, extraData }: { content?: GadgetContent; extraData?: GadgetExtraData }) {
	const dynamicItems = (extraData?.categories ?? []).slice(0, 6).map((cat, idx) => ({
		title: cat.name,
		subtitle: String(cat.productCount),
		image: LOCATION_IMAGES[idx % LOCATION_IMAGES.length],
		href: `/properties?category=${encodeURIComponent(cat.slug)}`,
	}))
	const items =
		content?.items && content.items.length > 0
			? content.items.slice(0, 6).map((item, idx) => ({
					title: item.title || 'Category',
					subtitle: item.subtitle || '0',
					image: item.image || LOCATION_IMAGES[idx % LOCATION_IMAGES.length],
					href: item.href || '/properties',
				}))
			: dynamicItems.length > 0
				? dynamicItems
				: [{ title: 'Tangail', subtitle: '13+', image: LOCATION_IMAGES[0], href: '/properties' }]

	return (
		<>

			<div className="property2-location-section-area sp2">
				<div className="container">
					<div className="row">
						<div className="col-lg-6 m-auto">
							<div className="property-headeing heading1 space-margin60 text-center">
								<h5 data-aos="fade-left" data-aos-duration={800}>{content?.eyebrow || 'Categories'}</h5>
								<div className="space20" />
								<h2 className="text-anime-style-3">{content?.heading || 'Explore Our Business Categories'}</h2>
							</div>
						</div>
					</div>
					<div className="row">
						{items.map((item, idx) => {
							const useSlider = idx === 0 || idx === 4
							return (
								<div key={`${item.title}-${idx}`} className={COL_CLASSES[idx % COL_CLASSES.length]} data-aos="zoom-in-up" data-aos-duration={800 + idx * 100}>
									<div className="propety-single-boxarea">
										<div className="img1">
											{useSlider ? (
												<Swiper {...swiperFade} className="swiper swiper-fade">
													<div className="swiper-wrapper">
														<SwiperSlide>
															<img src={item.image} alt={item.title} />
														</SwiperSlide>
														<SwiperSlide>
															<img src={LOCATION_IMAGES[(idx + 4) % LOCATION_IMAGES.length]} alt={item.title} />
														</SwiperSlide>
													</div>
													<div className="swiper-pagination" />
												</Swiper>
											) : (
												<img src={item.image} alt={item.title} />
											)}
										</div>
										<h3>{item.subtitle}</h3>
										<Link href={item.href}>{item.title}</Link>
									</div>
								</div>
							)
						})}
					</div>
				</div>
			</div>
		</>
	)
}
