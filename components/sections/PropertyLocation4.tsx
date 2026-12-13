"use client";
import type { GadgetContent, GadgetExtraData } from "@/components/gadgets/types";
import Link from "next/link";
import { Autoplay, Navigation, Pagination } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";

const FALLBACK_LOCATIONS = [
  { title: "Tangail", subtitle: "13+", image: "/uploads/hero/fd50f377-f504-4f84-8ec0-e70650cde3a6-shopno-banner-1.jpg", href: "/properties" },
];

const LOCATION_IMAGES = [
  "/uploads/hero/fd50f377-f504-4f84-8ec0-e70650cde3a6-shopno-banner-1.jpg",
  "/uploads/hero/5c1a5550-df02-46ca-b5b6-912b84384574-shopno-banner-2.jpg",
  "/uploads/hero/70f14875-f19f-4453-bcb0-503d2b2192ff-shopno-banner-3.jpg",
  "/product-placeholder.svg",
  "/uploads/hero/fd50f377-f504-4f84-8ec0-e70650cde3a6-shopno-banner-1.jpg",
];

const swiperOptions = {
  modules: [Autoplay, Pagination, Navigation],
  slidesPerView: 3,
  spaceBetween: 30,
  autoplay: { delay: 2500, disableOnInteraction: false },
  loop: false,
  navigation: { nextEl: ".h1n", prevEl: ".h1p" },
  pagination: { el: ".swiper-pagination", clickable: true },
  breakpoints: {
    320: { slidesPerView: 1, spaceBetween: 30 },
    575: { slidesPerView: 2, spaceBetween: 30 },
    767: { slidesPerView: 2, spaceBetween: 30 },
    991: { slidesPerView: 3, spaceBetween: 30 },
    1199: { slidesPerView: 4, spaceBetween: 30 },
    1350: { slidesPerView: 5, spaceBetween: 30 },
  },
};

export default function PropertyLocation4({ content, extraData }: { content?: GadgetContent; extraData?: GadgetExtraData }) {
  const eyebrow = content?.eyebrow || "Categories";
  const heading = content?.heading || "Explore By Category";
  const categoryItems = (extraData?.categories ?? []).map((cat, idx) => ({
    title: cat.name,
    subtitle: String(cat.productCount),
    image: LOCATION_IMAGES[idx % LOCATION_IMAGES.length],
    href: `/properties?category=${encodeURIComponent(cat.slug)}`,
  }));
  const items =
    content?.items && content.items.length > 0
      ? content.items
      : categoryItems.length > 0
        ? categoryItems
        : FALLBACK_LOCATIONS;

  return (
    <div className="property-loaction3-section sp2">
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
          <Swiper {...swiperOptions} className="loaction-slider-property owl-carousel">
            {items.map((loc, idx) => (
              <SwiperSlide key={idx} className="propety-loaction">
                <div className="img1">
                  <img
                    src={loc.image || FALLBACK_LOCATIONS[idx % FALLBACK_LOCATIONS.length].image}
                    alt={loc.title || "Category"}
                  />
                </div>
                <div className="content-area">
                  <Link href={loc.href || "/properties"}>
                    {loc.title || FALLBACK_LOCATIONS[idx % FALLBACK_LOCATIONS.length].title}
                  </Link>
                  <h3>{loc.subtitle || FALLBACK_LOCATIONS[idx % FALLBACK_LOCATIONS.length].subtitle}</h3>
                </div>
              </SwiperSlide>
            ))}
          </Swiper>
        </div>
      </div>
    </div>
  );
}
