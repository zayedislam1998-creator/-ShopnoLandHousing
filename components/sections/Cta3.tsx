"use client";
import { useSiteSettings } from "@/components/common/SiteSettingsProvider";
import type { GadgetContent } from "@/components/gadgets/types";

export default function Cta3({ content }: { content?: GadgetContent }) {
  const settings = useSiteSettings();
  const bgImage = content?.backgroundImage || "/uploads/hero/70f14875-f19f-4453-bcb0-503d2b2192ff-shopno-banner-3.jpg";
  const sideImage = content?.images?.[0] || "/uploads/hero/5c1a5550-df02-46ca-b5b6-912b84384574-shopno-banner-2.jpg";
  const heading =
    content?.heading || `Stay Connected With ${settings.siteName}`;
  const subheading =
    content?.subheading ||
    content?.description ||
    `Receive updates on AAC blocks, housing plots, hospitality, student hostel, and healthcare services from ${settings.siteName}.`;
  const ctaLabel = content?.primaryCtaLabel || "Subscribe";

  return (
    <div
      className="cta4-section-area"
      style={{
        backgroundImage: `url(${bgImage})`,
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
        backgroundSize: "cover",
      }}
    >
      <div className="container">
        <div className="row">
          <div className="col-lg-6">
            <div className="cta-header heading2">
              <h2 className="text-anime-style-3">{heading}</h2>
              <div className="space16" />
              <p data-aos="fade-left" data-aos-duration={900}>
                {subheading}
              </p>
              <div className="space30" />
              <form data-aos="fade-left" data-aos-duration={1100}>
                <input type="text" placeholder="Email Address" />
                <button type="submit" className="theme-btn4">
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
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
      <div className="img1" data-aos="zoom-in" data-aos-duration={1000}>
        <img src={sideImage} alt={settings.siteName} />
      </div>
    </div>
  );
}
