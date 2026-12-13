

import type { GadgetContent, GadgetExtraData } from '@/components/gadgets/types'

const DEFAULT_HIGHLIGHTS = [
	{
		title: 'Tangail Corporate Office',
		description: 'এফ আর এম শপিং কমপ্লেক্স, ক্যাপসুলের দক্ষিণ পাশ (আন্ডার গ্রাউন্ড), টাঙ্গাইল — central hub for housing, AAC blocks, hospitality, and client support.',
	},
	{
		title: 'Construction & Land Projects',
		description: 'Ready-mix concrete, stone chips, construction sand, red bricks, and residential land development across Tangail.',
	},
	{
		title: 'Hospitality & Student Hostel',
		description: 'Shopno Villa Hotel & Restaurant and Student Hostel facilities near Mawlana Bhashani Science & Technology University.',
	},
	{
		title: 'Healthcare & Diagnostic Services',
		description: 'Modern diagnostic checkup, medical specialist clinic, and pharmacy support under Shopno Land Housing.',
	},
]

export default function PropertyLocation3({ content, extraData }: { content?: GadgetContent; extraData?: GadgetExtraData }) {
	const highlights =
		content?.items && content.items.length > 0
			? content.items.map((item) => ({
					title: item.title || 'Location',
					description: item.description || item.subtitle || '',
				}))
			: extraData?.categories && extraData.categories.length > 0
				? extraData.categories.slice(0, 4).map((cat) => ({
						title: cat.name,
						description: `${cat.productCount} active products and services in ${cat.name}.`,
					}))
				: DEFAULT_HIGHLIGHTS

	return (
		<>
			<div className="property3-location-section-area sp1" style={{ backgroundColor: '#f8fafc' }}>
				<div className="container">
					<div className="row">
						<div className="col-lg-7 m-auto">
							<div className="heading1 text-center space-margin60">
								<h5>{content?.eyebrow || 'Tangail, Bangladesh'}</h5>
								<div className="space20" />
								<h2 className="text-anime-style-3">{content?.heading || 'Explore Our Locations & Divisions'}</h2>
							</div>
						</div>
					</div>
					<div className="row align-items-center">
						<div className="col-lg-4">
							<div className="location-accordion">
								<div className="accordion" id="accordionExample">
									{highlights.map((item, idx) => {
										const collapseId = `collapseLocation${idx}`
										const isFirst = idx === 0
										return (
											<div key={collapseId}>
												{idx > 0 ? <div className="space20" /> : null}
												<div className="accordion-item" data-aos="fade-left" data-aos-duration={800 + idx * 100}>
													<h2 className="accordion-header">
														<button
															className={`accordion-button${isFirst ? '' : ' collapsed'}`}
															type="button"
															data-bs-toggle="collapse"
															data-bs-target={`#${collapseId}`}
															aria-expanded={isFirst}
															aria-controls={collapseId}
														>
															{item.title}
														</button>
													</h2>
													<div id={collapseId} className={`accordion-collapse collapse${isFirst ? ' show' : ''}`} data-bs-parent="#accordionExample">
														<div className="accordion-body">
															<p>{item.description}</p>
														</div>
													</div>
												</div>
											</div>
										)
									})}
								</div>
							</div>
						</div>
						<div className="col-lg-8" data-aos="zoom-in-up" data-aos-duration={1000}>
							<div className="location-maps-area">
								<iframe src="https://www.google.com/maps?q=Tangail,+Bangladesh&output=embed" width={600} height={450} style={{ border: 0 }} allowFullScreen loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
							</div>
						</div>
					</div>
				</div>
			</div>
		</>
	)
}
