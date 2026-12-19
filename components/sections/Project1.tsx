"use client";
import { useSiteSettings } from "@/components/common/SiteSettingsProvider";
import type { GadgetContent, GadgetExtraData } from "@/components/gadgets/types";
import Link from "next/link";

const DEFAULT_PROJECT_STEPS = [
  { title: "Construction & Housing", image: "/uploads/hero/31eb9b32-a069-49c0-8c0a-ce9ffa5b6dbb-real_estate_promotional_banner_c-_ab97ffd4.jpg?v=2", href: "/properties" },
  { title: "Contact Advisory", image: "/uploads/hero/bd869beb-6ecf-4acb-82fc-7ba78f406599-create_promotional_real_estate_b-_54722168.jpg?v=2", href: "/contact" },
  { title: "Hospitality & Services", image: "/uploads/hero/63cc5e9b-8978-44fb-b564-1265e2245e54-website_hero_banner_design_59a692da-jpg_faf80c4f.jpg?v=2", href: "/properties" },
];

export default function Project1({ content, extraData }: { content?: GadgetContent; extraData?: GadgetExtraData }) {
  const settings = useSiteSettings();
  const eyebrow = content?.eyebrow || "Explore Divisions";
  const heading = content?.heading || `See How ${settings.siteName} Can Help`;
  const categories = extraData?.categories ?? [];

  return (
    <div className="project1-section-area sp2">
      <div className="container">
        <div className="row">
          <div className="col-lg-6 m-auto">
            <div className="project-heading heading1 space-margin60 text-center">
              <h5>{eyebrow}</h5>
              <div className="space20" />
              <h2 className="text-anime-style-3">{heading}</h2>
            </div>
          </div>
        </div>
        <div className="row">
          {DEFAULT_PROJECT_STEPS.map((step, idx) => {
            const item = content?.items?.[idx];
            const cat = categories[idx];
            const imgSrc = content?.images?.[idx] || item?.image || step.image;
            const title = item?.title || cat?.name || step.title;
            const href = item?.href || (cat ? `/properties?category=${encodeURIComponent(cat.slug)}` : step.href);

            return (
              <div
                key={idx}
                className="col-lg-4 col-md-6"
                data-aos="zoom-in"
                data-aos-duration={800 + idx * 200}
              >
                <div className="project-featured-box">
                  <div className="img1">
                    <img src={imgSrc} alt={title} />
                  </div>
                  <div className="space40" />
                  <div className="btn-area">
                    <Link href={href}>{title}</Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
