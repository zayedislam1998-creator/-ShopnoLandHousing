import { BRAND_BANNER_1 } from '@/lib/brand-media'
import type { GadgetContent } from "@/components/gadgets/types";
import Link from "next/link";

const DEFAULT_STEPS = [
  { title: "On Discussion", image: "/uploads/hero/31eb9b32-a069-49c0-8c0a-ce9ffa5b6dbb-real_estate_promotional_banner_c-_ab97ffd4.jpg?v=2", href: "/contact" },
  { title: "Explore Products", image: "/uploads/hero/bd869beb-6ecf-4acb-82fc-7ba78f406599-create_promotional_real_estate_b-_54722168.jpg?v=2", href: "/properties" },
  { title: "Book / Rent Space", image: "/uploads/hero/63cc5e9b-8978-44fb-b564-1265e2245e54-website_hero_banner_design_59a692da-jpg_faf80c4f.jpg?v=2", href: "/properties?status=RENT" },
  { title: "Shareholder Desk", image: BRAND_BANNER_1, href: "/contact" },
];

export default function Work({ content }: { content?: GadgetContent }) {
  const eyebrow = content?.eyebrow || "HOW WE WORK";
  const heading = content?.heading || "Start Your Home Search Here";
  const steps = content?.items && content.items.length > 0 ? content.items : DEFAULT_STEPS;

  return (
    <div className="work3-section-area sp2">
      <div className="container">
        <div className="row">
          <div className="col-lg-6 m-auto">
            <div className="heading2 text-center space-margin60">
              <h5 data-aos="fade-left" data-aos-duration={800}>
                {eyebrow}
              </h5>
              <div className="space20" />
              <h2 className="text-anime-style-3">{heading}</h2>
            </div>
          </div>
        </div>
        <div className="row">
          {steps.slice(0, 4).map((step, idx) => (
            <div
              key={idx}
              className="col-lg-3 col-md-6"
              data-aos="zoom-in-up"
              data-aos-duration={800 + idx * 100}
            >
              <div className={`work-single-boxarea ${idx === 3 ? "box2" : ""}`}>
                <div className="img1">
                  <img
                    src={step.image || DEFAULT_STEPS[idx % DEFAULT_STEPS.length].image}
                    alt={step.title || `Step ${idx + 1}`}
                  />
                </div>
                <div className="space20" />
                <div className="content">
                  <h3>{idx + 1}</h3>
                  <div className="space18" />
                  <Link href={step.href || "/properties"}>
                    {step.title || DEFAULT_STEPS[idx % DEFAULT_STEPS.length].title}
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
