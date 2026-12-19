"use client";
import { BRAND_LOGO_URL } from '@/lib/brand-media'
import { useSiteSettings } from "@/components/common/SiteSettingsProvider";
import type { GadgetContent, GadgetExtraData } from "@/components/gadgets/types";
import { DEFAULT_SITE_SETTINGS, resolveAboutStats } from "@/lib/site-settings-shared";
import Link from "next/link";

export default function About2({ content, extraData }: { content?: GadgetContent; extraData?: GadgetExtraData }) {
  const settings = useSiteSettings();
  const about = settings.aboutConfig || {};
  const primaryImg = content?.images?.[0] || about.primaryImage || "/uploads/hero/31eb9b32-a069-49c0-8c0a-ce9ffa5b6dbb-real_estate_promotional_banner_c-_ab97ffd4.jpg?v=2";
  const secondaryImg = content?.images?.[1] || about.secondaryImage || "/uploads/hero/bd869beb-6ecf-4acb-82fc-7ba78f406599-create_promotional_real_estate_b-_54722168.jpg?v=2";
  const thirdImg = content?.images?.[2] || "/uploads/hero/63cc5e9b-8978-44fb-b564-1265e2245e54-website_hero_banner_design_59a692da-jpg_faf80c4f.jpg?v=2";
  const eyebrow = content?.eyebrow || about.eyebrow || `About ${settings.siteName}`;
  const heading = content?.heading || about.heading || DEFAULT_SITE_SETTINGS.aboutConfig.heading || settings.siteName;
  const description =
    content?.description ||
    content?.subheading ||
    about.description ||
    DEFAULT_SITE_SETTINGS.aboutConfig.description ||
    settings.footerText;
  const { stat1Label, stat1Value, stat2Label, stat2Value, stat3Label, stat3Value } = resolveAboutStats(
    about,
    extraData?.categories?.length,
    extraData?.productCount,
  );

  return (
    <div className="about2-section-area sp1">
      <div className="container">
        <div className="row align-items-center">
          <div className="col-lg-7">
            <div className="about-images-area">
              <div className="row align-items-center">
                <div className="col-lg-6 col-md-6">
                  <div className="img2 image-anime reveal">
                    <img src={primaryImg} alt={settings.siteName} />
                  </div>
                </div>
                <div className="col-lg-6 col-md-6">
                  <div className="img1 image-anime reveal">
                    <img src={secondaryImg} alt={settings.siteName} />
                  </div>
                  <div className="space30" />
                  <div className="img1 image-anime reveal">
                    <img src={thirdImg} alt={settings.siteName} />
                  </div>
                </div>
              </div>
              <div className="author-img">
                <h3>Our Happy Customer</h3>
                <div className="space18" />
                <img src={settings.logoUrl || BRAND_LOGO_URL} alt={settings.siteName} />
              </div>
            </div>
          </div>
          <div className="col-lg-5">
            <div className="about-heading heading1">
              <h5 data-aos="fade-left" data-aos-duration={800}>
                {eyebrow}
              </h5>
              <div className="space20" />
              <h2 className="text-anime-style-3">{heading}</h2>
              <div className="space18" />
              <p data-aos="fade-left" data-aos-duration={900}>
                {description}
              </p>
              <div className="space32" />
              <div className="counter-boxes" data-aos="fade-left" data-aos-duration={1000}>
                <div className="row">
                  <div className="col-lg-4 col-md-4 col-6">
                    <div className="counter-boxarea text-center">
                      <h2>{stat1Value}</h2>
                      <div className="space12" />
                      <p>{stat1Label}</p>
                    </div>
                  </div>
                  <div className="col-lg-4 col-md-4 col-6">
                    <div className="counter-boxarea text-center">
                      <h2>{stat2Value}</h2>
                      <div className="space12" />
                      <p>{stat2Label}</p>
                    </div>
                  </div>
                  <div className="col-lg-4 col-md-4 col-6">
                    <div className="space20 d-md-none d-block" />
                    <div className="counter-boxarea text-center">
                      <h2>{stat3Value}</h2>
                      <div className="space12" />
                      <p>{stat3Label}</p>
                    </div>
                  </div>
                </div>
              </div>
              <div className="space32" />
              <div className="btn-area1" data-aos="fade-left" data-aos-duration={1200}>
                <Link href={content?.primaryCtaHref || "/properties"} className="theme-btn3">
                  {content?.primaryCtaLabel || "See All Properties"}{" "}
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
  );
}
