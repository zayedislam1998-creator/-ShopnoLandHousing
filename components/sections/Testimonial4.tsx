"use client";
import type { GadgetContent, GadgetExtraData } from "@/components/gadgets/types";
import Link from "next/link";
import { useState } from "react";
import SwiperCore from "swiper";
import "swiper/css/free-mode";
import "swiper/css/thumbs";
import { FreeMode, Navigation, Thumbs } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";

export default function Testimonial4({
  content,
  extraData,
}: {
  content?: GadgetContent;
  extraData?: GadgetExtraData;
}) {
  const [thumbsSwiper, setThumbsSwiper] = useState<SwiperCore | null>(null);

  const items = extraData?.testimonials && extraData.testimonials.length > 0 ? extraData.testimonials : [];

  const mainSwiperOptions = {
    spaceBetween: 10,
    slidesPerView: Math.min(6, Math.max(1, items.length)),
    freeMode: true,
    watchSlidesProgress: true,
    thumbs: {
      swiper: thumbsSwiper && !thumbsSwiper.destroyed ? thumbsSwiper : null,
    },
    modules: [FreeMode, Navigation, Thumbs],
    className: "mySwiper2",
  };

  const thumbnailSwiperOptions = {
    spaceBetween: 10,
    slidesPerView: 1,
    freeMode: true,
    watchSlidesProgress: true,
    modules: [FreeMode, Navigation, Thumbs],
    className: "mySwiper",
    loop: items.length > 1,
    navigation: {
      nextEl: ".swiper-button-next",
      prevEl: ".swiper-button-prev",
    },
    autoplay: {
      delay: 3000,
      disableOnInteraction: false,
    },
  };

  return (
    <div>
      <div className="space100 d-lg-block d-none" />
      <div className="space50 d-lg-none d-block" />
      <section
        className="testimonials-2 sp1"
        style={{
          backgroundColor: "#f8fafc",
        }}
      >
        <div className="container">
          <div className="row">
            <div className="col-lg-7 m-auto text-center">
              <div className="heading3 text-center">
                <h5>{content?.eyebrow || "Our Testimonials"}</h5>
                <div className="space20" />
                <h2 className="text-anime-style-3">
                  {content?.heading || "Feedback From Our Clients"}
                </h2>
              </div>
            </div>
          </div>

          {items.length === 0 ? (
            <div className="row mt-4">
              <div className="col-lg-8 m-auto text-center">
                <div className="p-4 rounded bg-white border text-muted">
                  Verified client reviews will appear here after your first completed transaction.
                </div>
              </div>
            </div>
          ) : (
            <div className="row align-items-center">
            <div className="col-xl-6 col-md-12">
              <div className="map-testimonial">
                <img className="map" src="/uploads/hero/fd50f377-f504-4f84-8ec0-e70650cde3a6-shopno-banner-1.jpg" alt="Tangail Map" style={{ opacity: 0.14, borderRadius: 16 }} />
                <Swiper {...mainSwiperOptions} className="swiper swiper-thumb2">
                  <div className="swiper-wrapper list-img">
                    {items.map((item) => (
                      <SwiperSlide key={item.id}>
                        <div>
                          <img
                            src={item.avatarUrl || "/uploads/logo/a2ddcf21-4307-4793-bdc1-e96b995bb547-shopno-land-logo.jpg"}
                            alt={item.clientName}
                          />
                        </div>
                      </SwiperSlide>
                    ))}
                  </div>
                </Swiper>
              </div>
            </div>

            <div className="col-xl-6 col-md-12 left _relative">
              <Swiper {...thumbnailSwiperOptions} onSwiper={setThumbsSwiper} className="swiper swiper-testimonial-2">
                <div className="swiper-wrapper">
                  {items.map((item) => (
                    <SwiperSlide key={item.id}>
                      <div className="testimonials-box-2">
                        <div className="content-area">
                          <ul>
                            {Array.from({ length: item.rating || 5 }).map((_, i) => (
                              <li key={i}>
                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                                  <path d="M12.0006 18.26L4.94715 22.2082L6.52248 14.2799L0.587891 8.7918L8.61493 7.84006L12.0006 0.5L15.3862 7.84006L23.4132 8.7918L17.4787 14.2799L19.054 22.2082L12.0006 18.26Z" />
                                </svg>
                              </li>
                            ))}
                          </ul>
                          <div className="space16" />
                          <p className="text">&ldquo;{item.quote}&rdquo;</p>
                        </div>
                        <div className="bottom">
                          <div className="info">
                            <img
                              src={item.avatarUrl || "/uploads/logo/a2ddcf21-4307-4793-bdc1-e96b995bb547-shopno-land-logo.jpg"}
                              alt={item.clientName}
                            />
                            <div className="content">
                              <h6 className="name">
                                <Link href="#">{item.clientName}</Link>
                              </h6>
                              <p className="position">{item.clientRole || "Client"}</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </SwiperSlide>
                  ))}
                </div>
              </Swiper>
              <div className="pagination-buttons">
                <div className="swiper-button-next" />
                <div className="swiper-button-prev" />
              </div>
            </div>
          </div>
          )}
        </div>
      </section>
    </div>
  );
}
