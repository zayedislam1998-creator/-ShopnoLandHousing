"use client";
import type { GadgetContent, GadgetExtraData } from "@/components/gadgets/types";
import Link from "next/link";
import { Autoplay, Navigation, Pagination } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";

const FALLBACK_LOCATIONS = [
  { title: "Tangail", subtitle: "13+", image: "/uploads/hero/31eb9b32-a069-49c0-8c0a-ce9ffa5b6dbb-real_estate_promotional_banner_c-_ab97ffd4.jpg?v=2", href: "/properties" },
];

const LOCATION_IMAGES = [
  "/uploads/hero/31eb9b32-a069-49c0-8c0a-ce9ffa5b6dbb-real_estate_promotional_banner_c-_ab97ffd4.jpg?v=2",
  "/uploads/hero/bd869beb-6ecf-4acb-82fc-7ba78f406599-create_promotional_real_estate_b-_54722168.jpg?v=2",
  "/uploads/hero/63cc5e9b-8978-44fb-b564-1265e2245e54-website_hero_banner_design_59a692da-jpg_faf80c4f.jpg?v=2",
  "/product-placeholder.svg",
  "/uploads/hero/31eb9b32-a069-49c0-8c0a-ce9ffa5b6dbb-real_estate_promotional_banner_c-_ab97ffd4.jpg?v=2",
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
    image: cat.coverImage || LOCATION_IMAGES[idx % LOCATION_IMAGES.length],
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
