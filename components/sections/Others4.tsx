"use client";
import type { GadgetContent, GadgetExtraData } from "@/components/gadgets/types";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { Autoplay, Navigation } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";

import { BRAND_BANNER_1, BRAND_BANNER_2, BRAND_BANNER_3 } from "@/lib/brand-media";

const CATEGORY_IMAGES = [
  BRAND_BANNER_1,
  BRAND_BANNER_2,
  BRAND_BANNER_3,
];

function extractCount(subtitle?: string): string {
  if (!subtitle) return "";
  const m = subtitle.match(/\d+/);
  return m ? m[0] : subtitle;
}

export default function Others4({ content, extraData }: { content?: GadgetContent; extraData?: GadgetExtraData }) {
  const categorySlides = (extraData?.categories ?? []).map((cat, idx) => ({
    title: cat.name,
    subtitle: `${cat.productCount} Items`,
    image: cat.coverImage || CATEGORY_IMAGES[idx % CATEGORY_IMAGES.length],
    href: `/properties?category=${encodeURIComponent(cat.slug)}`,
  }));
  const fallbackSlides = [
    { title: "Tangail", subtitle: "Head Office", image: CATEGORY_IMAGES[0], href: "/properties" },
  ];
  const slides =
    content?.items && content.items.length > 0
      ? content.items
      : categorySlides.length > 0
        ? categorySlides
        : fallbackSlides;
  const heading = content?.heading || "Explore Our Business Categories";
  const imageFit = content?.imageFit === "contain" ? "contain" : "cover";

  return (
    <section className="others4-slider-modern" aria-label={heading}>
      <div className="container">
        <div className="others4-slider-header">
          <h2>{heading}</h2>
        </div>

        <div className="others4-slider-wrap">
          <button
            type="button"
            className="others4-nav-btn others4-nav-prev"
            aria-label="Previous locations"
          >
            <ChevronLeft size={20} />
          </button>

          <Swiper
            modules={[Autoplay, Navigation]}
            slidesPerView={5}
            spaceBetween={18}
            autoplay={{ delay: 2800, disableOnInteraction: false }}
            loop={slides.length > 5}
            navigation={{
              prevEl: ".others4-nav-prev",
              nextEl: ".others4-nav-next",
            }}
            breakpoints={{
              0: { slidesPerView: 1.3, spaceBetween: 14 },
              576: { slidesPerView: 2, spaceBetween: 16 },
              768: { slidesPerView: 3, spaceBetween: 18 },
              992: { slidesPerView: 4, spaceBetween: 18 },
              1200: { slidesPerView: 5, spaceBetween: 18 },
            }}
          >
            {slides.map((item, idx) => {
              const fallback = fallbackSlides[idx % fallbackSlides.length];
              const count = extractCount(item.subtitle || fallback.subtitle);
              return (
                <SwiperSlide key={idx}>
                  <Link href={item.href || "/properties"} className="others4-city-card" data-fit={imageFit}>
                    <img
                      src={item.image || fallback.image}
                      alt={item.title || "Category"}
                      className="others4-city-img"
                    />
                    <span className="others4-city-count" title={item.subtitle || fallback.subtitle}>
                      {count}
                    </span>
                    <div className="others4-city-label">
                      {item.title || fallback.title}
                    </div>
                  </Link>
                </SwiperSlide>
              );
            })}
          </Swiper>

          <button
            type="button"
            className="others4-nav-btn others4-nav-next"
            aria-label="Next locations"
          >
            <ChevronRight size={20} />
          </button>
        </div>
      </div>
    </section>
  );
}
