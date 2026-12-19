"use client";
import { useSiteSettings } from "@/components/common/SiteSettingsProvider";
import type { GadgetContent } from "@/components/gadgets/types";
import Link from "next/link";

export default function Cta1({ content }: { content?: GadgetContent }) {
  const settings = useSiteSettings();
  const bgImage = content?.backgroundImage || "/uploads/hero/63cc5e9b-8978-44fb-b564-1265e2245e54-website_hero_banner_design_59a692da-jpg_faf80c4f.jpg?v=2";
  const heading = content?.heading || `Connect With ${settings.siteName}`;
  const subheading =
    content?.subheading ||
    content?.description ||
    `At ${settings.siteName}, we serve Tangail across AAC blocks, residential housing, hospitality, student hostel, and healthcare.`;
  const ctaLabel = content?.primaryCtaLabel || "Explore All Products";
  const ctaHref = content?.primaryCtaHref === "/sidebar-grid" ? "/properties" : (content?.primaryCtaHref || "/properties");

  return (
    <div className="cta1-section-area">
      <div className="container">
        <div className="row">
          <div className="col-lg-12">
            <div
              className="cta-bg-area"
              style={{
                backgroundImage: `url(${bgImage})`,
                backgroundPosition: "center",
                backgroundRepeat: "no-repeat",
                backgroundSize: "cover",
              }}
            >
              <div className="row align-items-center">
                <div className="col-lg-5">
                  <div className="cta-header">
                    <h2 className="text-anime-style-3">{heading}</h2>
                    <div className="space16" />
                    <p data-aos="fade-left" data-aos-duration={1000}>
                      {subheading}
                    </p>
                  </div>
                </div>
                <div className="col-lg-2" />
                <div className="col-lg-5" data-aos="zoom-in" data-aos-duration={1000}>
                  <div className="btn-area1 text-center">
                    <Link href={ctaHref} className="theme-btn1">
                      {ctaLabel}{" "}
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
      </div>
    </div>
  );
}
