import type { GadgetContent, GadgetExtraData } from "@/components/gadgets/types";
import { BRAND_BANNER_1, BRAND_BANNER_2, BRAND_BANNER_3 } from "@/lib/brand-media";
import Link from "next/link";

const DEFAULT_GALLERY = [
  { image: BRAND_BANNER_1, href: "/properties", colClass: "col-lg-4 col-md-6" },
  { image: BRAND_BANNER_2, href: "/properties", colClass: "col-lg-4 col-md-6" },
  { image: BRAND_BANNER_3, href: "/properties", colClass: "col-lg-4 col-md-6" },
  { image: BRAND_BANNER_2, href: "/properties", colClass: "col-lg-7 col-md-6" },
  { image: BRAND_BANNER_1, href: "/properties", colClass: "col-lg-5 col-md-6" },
];

export default function Project2({ content, extraData }: { content?: GadgetContent; extraData?: GadgetExtraData }) {
  const eyebrow = content?.eyebrow || "Our Showcase";
  const heading = content?.heading || "Our Products & Divisions";
  const categories = extraData?.categories ?? [];
  const featured = extraData?.showcaseProperties ?? [];

  return (
    <div className="project4-section-area sp2">
      <div className="container">
        <div className="row">
          <div className="col-lg-6 m-auto">
            <div className="heading3 space-margin60 text-center">
              <h5 data-aos="fade-left" data-aos-duration={800}>
                {eyebrow}
              </h5>
              <div className="space20" />
              <h2 className="text-anime-style-3">{heading}</h2>
            </div>
          </div>
        </div>
        <div className="row">
          {DEFAULT_GALLERY.map((slot, idx) => {
            const cat = categories[idx];
            const prod = cat ? undefined : featured[idx];
            const imgSrc =
              content?.images?.[idx] ||
              content?.items?.[idx]?.image ||
              prod?.mediaList?.[0]?.url ||
              slot.image;
            const title =
              content?.items?.[idx]?.title ||
              cat?.name ||
              prod?.title ||
              `${heading} ${idx + 1}`;
            const href =
              content?.items?.[idx]?.href ||
              (cat ? `/properties?category=${encodeURIComponent(cat.slug)}` : prod ? `/properties/${prod.slug}` : content?.primaryCtaHref || slot.href);
            return (
              <div
                key={idx}
                className={slot.colClass}
                data-aos="zoom-in-up"
                data-aos-duration={800 + idx * 100}
              >
                <div className="gallery-boxarea">
                  <div className="img1">
                    <img src={imgSrc} alt={title} />
                  </div>
                  <div className="btn-area1">
                    <Link href={href} aria-label={title} title={title}>
                      <span>
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M16.1716 10.9999L10.8076 5.63589L12.2218 4.22168L20 11.9999L12.2218 19.778L10.8076 18.3638L16.1716 12.9999H4V10.9999H16.1716Z" />
                        </svg>
                      </span>
                    </Link>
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
