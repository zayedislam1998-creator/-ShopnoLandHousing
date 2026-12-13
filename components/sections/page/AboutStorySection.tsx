"use client";
import { useSiteSettings } from "@/components/common/SiteSettingsProvider";
import type { GadgetContent } from "@/components/gadgets/types";
import { DEFAULT_SITE_SETTINGS } from "@/lib/site-settings-shared";
import Link from "next/link";

export default function AboutStorySection({ content }: { content?: GadgetContent }) {
  const settings = useSiteSettings();
  const about = settings.aboutConfig || {};
  const bgUrl = content?.backgroundImage || "";
  const sideImg = content?.images?.[0] || about.secondaryImage || "/uploads/hero/fd50f377-f504-4f84-8ec0-e70650cde3a6-shopno-banner-1.jpg";
  const eyebrow = content?.eyebrow || "Our Mission";
  const heading = content?.heading || "Our Mission & Vision";
  const story =
    content?.description ||
    about.description ||
    DEFAULT_SITE_SETTINGS.aboutConfig.description ||
    settings.footerText;

  return (
    <div
      className="mission-section-area sp1"
      style={
        bgUrl
          ? {
              backgroundImage: `url(${bgUrl})`,
              backgroundPosition: "center",
              backgroundRepeat: "no-repeat",
              backgroundSize: "cover",
            }
          : { backgroundColor: "#f8fafc" }
      }
    >
      <div className="container">
        <div className="row">
          <div className="col-lg-6 m-auto">
            <div className="heading1 text-center space-margin60">
              <h5>{eyebrow}</h5>
              <div className="space20" />
              <h2>{heading}</h2>
            </div>
          </div>
        </div>
        <div className="row align-items-center">
          <div className="col-lg-7">
            <div className="vission-mission-box">
              <h3>{about.heading || settings.siteName}</h3>
              <div className="space24" />
              <p>{story}</p>
              <div className="space24" />
              <h4>Our Mission</h4>
              <div className="space16" />
              <p>
                {about.mission ||
                  DEFAULT_SITE_SETTINGS.aboutConfig.mission}
              </p>
              <div className="space24" />
              <h4>Our Vision</h4>
              <div className="space16" />
              <p>
                {about.vision ||
                  DEFAULT_SITE_SETTINGS.aboutConfig.vision}
              </p>
              <div className="space32" />
              <div className="btn-area1">
                <Link href={content?.primaryCtaHref || "/properties"} className="theme-btn1">
                  {content?.primaryCtaLabel || "Explore Properties"}
                </Link>
              </div>
            </div>
          </div>
          <div className="col-lg-5">
            <div className="img1 image-anime">
              <img src={sideImg} alt={settings.siteName} className="rounded w-100" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
