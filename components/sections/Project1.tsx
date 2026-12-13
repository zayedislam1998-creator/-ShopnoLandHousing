"use client";
import { useSiteSettings } from "@/components/common/SiteSettingsProvider";
import type { GadgetContent, GadgetExtraData } from "@/components/gadgets/types";
import Link from "next/link";

const DEFAULT_PROJECT_STEPS = [
  { title: "Construction & Housing", image: "/uploads/hero/fd50f377-f504-4f84-8ec0-e70650cde3a6-shopno-banner-1.jpg", href: "/properties" },
  { title: "Contact Advisory", image: "/uploads/hero/5c1a5550-df02-46ca-b5b6-912b84384574-shopno-banner-2.jpg", href: "/contact" },
  { title: "Hospitality & Services", image: "/uploads/hero/70f14875-f19f-4453-bcb0-503d2b2192ff-shopno-banner-3.jpg", href: "/properties" },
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
