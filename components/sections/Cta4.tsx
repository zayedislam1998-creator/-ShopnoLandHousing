

'use client'

import { useSiteSettings } from '@/components/common/SiteSettingsProvider'
import type { GadgetContent } from '@/components/gadgets/types'

export default function Cta4({ content }: { content?: GadgetContent }) {
	const settings = useSiteSettings()
	const bgImage = content?.backgroundImage
	return (
		<>

			<div className="cta5-section-area" style={bgImage ? { backgroundImage: `url(${bgImage})`, backgroundPosition: 'center', backgroundSize: 'cover', backgroundRepeat: 'no-repeat' } : { background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)' }}>
				<div className="container">
					<div className="row">
						<div className="col-lg-12">
							<div className="cta-bg-area">
								<div className="row align-items-center">
									<div className="col-lg-5">
										<div className="cta-header">
											<h2 className="text-anime-style-3">{content?.heading || `${settings.siteName} — বিস্তারিত জানতে যোগাযোগ করুন`}</h2>
											<div className="space16" />
											<p data-aos="fade-left" data-aos-duration={900}>{content?.subheading || `মূল্য, নির্মাণসামগ্রী, আবাসন, ছাত্রাবাস ও স্বাস্থ্যসেবা সম্পর্কে জানতে ${settings.siteName}-এর সাথে যুক্ত থাকুন।`}</p>
										</div>
									</div>
									<div className="col-lg-2" />
									<div className="col-lg-5" data-aos="zoom-in-up" data-aos-duration={1000}>
										<form>
											<input type="text" placeholder="Email Address" />
											<button type="submit" className="theme-btn5">Subscribe <span className="arrow1"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width={24} height={24} fill="currentColor">
												<path d="M12 13H4V11H12V4L20 12L12 20V13Z" />
											</svg></span><span className="arrow2"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width={24} height={24} fill="currentColor">
												<path d="M12 13H4V11H12V4L20 12L12 20V13Z" />
											</svg></span></button>
										</form>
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
