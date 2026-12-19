"use client";
import { useSiteSettings } from "@/components/common/SiteSettingsProvider";
import type { GadgetContent } from "@/components/gadgets/types";
import Link from "next/link";

export default function Cta2({ content }: { content?: GadgetContent }) {
  const settings = useSiteSettings();
  const bgImage = content?.backgroundImage || "/uploads/hero/bd869beb-6ecf-4acb-82fc-7ba78f406599-create_promotional_real_estate_b-_54722168.jpg?v=2";
  const heading = content?.heading || `Connect With ${settings.siteName}`;
  const subheading =
    content?.subheading ||
    content?.description ||
    `At ${settings.siteName}, we believe your next home is more than just a place – it’s where your future begins.`;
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
                <div className="col-lg-5">
                  <div className="btn-area1 text-center">
                    <Link href={ctaHref} className="theme-btn3">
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
