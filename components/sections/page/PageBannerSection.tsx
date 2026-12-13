"use client";
import { useSiteSettings } from "@/components/common/SiteSettingsProvider";
import type { GadgetContent } from "@/components/gadgets/types";
import { ChevronRight, Home } from "lucide-react";
import Link from "next/link";

export default function PageBannerSection({ content }: { content?: GadgetContent }) {
  const settings = useSiteSettings();
  const eyebrow = content?.eyebrow || "Explore";
  const heading = content?.heading || settings.siteName;

  return (
    <section className="hero-inner-section-area-sidebar inner-banner-modern" aria-label={heading}>
      <div className="container">
        <div className="row">
          <div className="col-lg-12">
            <div className="hero-header-area inner-banner-flex">
              <h1 className="inner-banner-title-3d">{heading}</h1>
              <nav aria-label="Breadcrumb" className="inner-breadcrumb-card">
                <Link href="/" className="inner-breadcrumb-home">
                  <Home size={14} aria-hidden="true" />
                  <span>Home</span>
                </Link>
                <ChevronRight size={14} className="inner-breadcrumb-sep" aria-hidden="true" />
                <span className="inner-breadcrumb-current" aria-current="page">
                  {eyebrow}
                </span>
              </nav>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
