

"use client";
import { useSiteSettings } from "@/components/common/SiteSettingsProvider";
import type { GadgetContent } from "@/components/gadgets/types";
import { DEFAULT_SITE_SETTINGS } from "@/lib/site-settings-shared";

export default function About3({ content }: { content?: GadgetContent }) {
	const settings = useSiteSettings();
	const about = settings.aboutConfig || {};
	const eyebrow = content?.eyebrow || about.eyebrow || `About ${settings.siteName}`;
	const heading = content?.heading || about.heading || DEFAULT_SITE_SETTINGS.aboutConfig.heading || settings.siteName;
	const centerImg = content?.images?.[0] || about.primaryImage || "/uploads/hero/bd869beb-6ecf-4acb-82fc-7ba78f406599-create_promotional_real_estate_b-_54722168.jpg?v=2";

	return (
		<>

			<div className="about3-section-area sp1">
				<div className="container">
					<div className="row">
						<div className="col-lg-5 m-auto">
							<div className="about2-header text-center heading2 space-margin60">
								<h5 data-aos="fade-left" data-aos-duration={800}>{eyebrow}</h5>
								<div className="space20" />
								<h2 className="text-anime-style-3">{heading}</h2>
							</div>
						</div>
					</div>
					<div className="row align-items-center">
						<div className="col-lg-4 col-md-6 d-lg-block d-none" data-aos="fade-right" data-aos-duration={1000}>
							<div className="about-list-box box1">
								<span><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
									<path d="M9.9997 15.1709L19.1921 5.97852L20.6063 7.39273L9.9997 17.9993L3.63574 11.6354L5.04996 10.2212L9.9997 15.1709Z">
									</path>
								</svg></span>
								Efficient Home Searches
							</div>
							<div className="space56" />
							<div className="about-list-box box2">
								<span><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
									<path d="M9.9997 15.1709L19.1921 5.97852L20.6063 7.39273L9.9997 17.9993L3.63574 11.6354L5.04996 10.2212L9.9997 15.1709Z">
									</path>
								</svg></span>
								On Honest Communication
							</div>
							<div className="space56" />
							<div className="about-list-box box3">
								<span><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
									<path d="M9.9997 15.1709L19.1921 5.97852L20.6063 7.39273L9.9997 17.9993L3.63574 11.6354L5.04996 10.2212L9.9997 15.1709Z">
									</path>
								</svg></span>
								Home Buying Experience
							</div>
						</div>
						<div className="col-lg-4">
							<div className="about-images">
								<div className="img1 reveal">
									<img src={centerImg} alt={settings.siteName} />
								</div>
							</div>
							<div className="space30 d-lg-none d-block" />
						</div>
						<div className="col-lg-4 col-md-6 d-lg-none d-block">
							<div className="about-list-box box1">
								<span><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
									<path d="M9.9997 15.1709L19.1921 5.97852L20.6063 7.39273L9.9997 17.9993L3.63574 11.6354L5.04996 10.2212L9.9997 15.1709Z">
									</path>
								</svg></span>
								Photography For Listings
							</div>
							<div className="space56" />
							<div className="about-list-box box2">
								<span><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
									<path d="M9.9997 15.1709L19.1921 5.97852L20.6063 7.39273L9.9997 17.9993L3.63574 11.6354L5.04996 10.2212L9.9997 15.1709Z">
									</path>
								</svg></span>
								Virtual Tours Available
							</div>
							<div className="space56" />
							<div className="about-list-box box3">
								<span><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
									<path d="M9.9997 15.1709L19.1921 5.97852L20.6063 7.39273L9.9997 17.9993L3.63574 11.6354L5.04996 10.2212L9.9997 15.1709Z">
									</path>
								</svg></span>
								Seamless Financing Option
							</div>
							<div className="space56 d-lg-none d-block" />
						</div>
						<div className="col-lg-4 col-md-6" data-aos="fade-left" data-aos-duration={1000}>
							<div className="about-list-box2 box1">
								<span><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
									<path d="M9.9997 15.1709L19.1921 5.97852L20.6063 7.39273L9.9997 17.9993L3.63574 11.6354L5.04996 10.2212L9.9997 15.1709Z">
									</path>
								</svg></span>
								Enhance Brand Reputation
							</div>
							<div className="space56" />
							<div className="about-list-box2 box2">
								<span><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
									<path d="M9.9997 15.1709L19.1921 5.97852L20.6063 7.39273L9.9997 17.9993L3.63574 11.6354L5.04996 10.2212L9.9997 15.1709Z">
									</path>
								</svg></span>
								Flexible Contract Terms
							</div>
							<div className="space56" />
							<div className="about-list-box2 box3">
								<span><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
									<path d="M9.9997 15.1709L19.1921 5.97852L20.6063 7.39273L9.9997 17.9993L3.63574 11.6354L5.04996 10.2212L9.9997 15.1709Z">
									</path>
								</svg></span>
								Omni-Channel Support
							</div>
						</div>
					</div>
				</div>
			</div>
		</>
	)
}
