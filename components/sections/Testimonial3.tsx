"use client";
import { BRAND_LOGO_URL } from '@/lib/brand-media'
import { useSiteSettings } from "@/components/common/SiteSettingsProvider";
import type { GadgetContent, GadgetExtraData } from "@/components/gadgets/types";
import { Autoplay, Navigation, Pagination } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";

export default function Testimonial3({
  content,
  extraData,
}: {
  content?: GadgetContent;
  extraData?: GadgetExtraData;
}) {
  const settings = useSiteSettings();
  const eyebrow = content?.eyebrow || "Our Happy Clients";
  const heading = content?.heading || `Why They Trust ${settings.siteName}`;
  const bgImage = content?.backgroundImage || "";
  const sideImage = content?.images?.[0] || "/uploads/hero/bd869beb-6ecf-4acb-82fc-7ba78f406599-create_promotional_real_estate_b-_54722168.jpg?v=2";
  const items = extraData?.testimonials && extraData.testimonials.length > 0 ? extraData.testimonials : [];

  return (
    <div
      className="testimonial3-section-area sp1"
      style={{
        backgroundImage: `url(${bgImage})`,
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
        backgroundSize: "cover",
      }}
    >
      <div className="container">
        <div className="row">
          <div className="col-lg-6 m-auto">
            <div className="heading2 text-center space-margin60">
              <h5>{eyebrow}</h5>
              <div className="space20" />
              <h2 className="text-anime-style-3">{heading}</h2>
            </div>
          </div>
        </div>
        <div className="row align-items-center">
          <div className="col-lg-5">
            <div className="images">
              <div className="img1 reveal">
                <img src={sideImage} alt={settings.siteName} />
              </div>
            </div>
          </div>
          <div className="col-lg-1" />
          <div className="col-lg-6">
            {items.length === 0 ? (
              <div className="p-4 rounded bg-white border text-center text-muted">
                Verified client reviews will appear here after completed transactions.
              </div>
            ) : (
              <Swiper
                modules={[Autoplay, Pagination, Navigation]}
                slidesPerView={1}
                spaceBetween={30}
                autoplay={{ delay: 2500, disableOnInteraction: false }}
                loop={items.length > 1}
                navigation={{ nextEl: ".h1n", prevEl: ".h1p" }}
                pagination={{ el: ".swiper-pagination", clickable: true }}
                className="testimonial-slider-box3 owl-carousel"
              >
                {items.map((item, idx) => (
                  <SwiperSlide key={item.id ?? idx} className="testimonial-boxarea">
                    <ul>
                      {Array.from({ length: Math.min(5, Math.max(1, item.rating || 5)) }).map((_, s) => (
                        <li key={s}>
                          <i className="fa-solid fa-star" />
                        </li>
                      ))}
                    </ul>
                    <div className="space16" />
                    <p>“{item.quote}”</p>
                    <div className="space32" />
                    <div className="auhtor-area">
                      <div className="img1">
                        <img
                          src={item.avatarUrl || BRAND_LOGO_URL}
                          alt={item.clientName}
                        />
                      </div>
                      <div className="text">
                        <h4>{item.clientName}</h4>
                        {item.clientRole && <p>{item.clientRole}</p>}
                      </div>
                    </div>
                  </SwiperSlide>
                ))}
              </Swiper>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
