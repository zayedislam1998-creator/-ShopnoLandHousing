"use client";
import { BRAND_LOGO_URL } from '@/lib/brand-media'
import { useSiteSettings } from "@/components/common/SiteSettingsProvider";
import type { GadgetContent, GadgetExtraData } from "@/components/gadgets/types";
import Link from "next/link";
import dynamic from "next/dynamic";

const Slider = dynamic(() => import("react-slick"), { ssr: false });

const PrevArrow = (props: { onClick?: () => void }) => (
  <div className="prev-arrow" onClick={props.onClick}>
    <i className="fa-solid fa-angle-left" />
  </div>
);

const NextArrow = (props: { onClick?: () => void }) => (
  <div className="next-arrow" onClick={props.onClick}>
    <i className="fa-solid fa-angle-right" />
  </div>
);

const settings2 = {
  slidesToShow: 1,
  slidesToScroll: 1,
  dots: false,
  arrows: false,
  centerMode: false,
  focusOnSelect: true,
  fade: true,
  autoplay: true,
  autoplaySpeed: 5000,
  infinite: true,
};

const imageSlides = [
  "/uploads/hero/31eb9b32-a069-49c0-8c0a-ce9ffa5b6dbb-real_estate_promotional_banner_c-_ab97ffd4.jpg?v=2",
  BRAND_LOGO_URL,
  BRAND_LOGO_URL,
  BRAND_LOGO_URL,
];

export default function Testimonial1({
  content,
  extraData,
}: {
  content?: GadgetContent;
  extraData?: GadgetExtraData;
}) {
  const settings = useSiteSettings();
  const items = extraData?.testimonials && extraData.testimonials.length > 0 ? extraData.testimonials : [];
  const settings1 = {
    slidesToShow: 1,
    slidesToScroll: 1,
    arrows: items.length > 1,
    autoplay: items.length > 1,
    autoplaySpeed: 5000,
    focusOnSelect: true,
    infinite: items.length > 1,
    prevArrow: <PrevArrow />,
    nextArrow: <NextArrow />,
  };

  return (
    <div
      className="testimonial1-section-area sp1"
      style={{
        backgroundColor: "#f8fafc",
      }}
    >
      <div className="container">
        <div className="row">
          <div className="col-lg-6">
            <div className="testimonial-header space-margin60 heading1">
              <h5 data-aos="fade-left" data-aos-duration={800}>
                {content?.eyebrow || "Client Feedback"}
              </h5>
              <div className="space20" />
              <h2 className="text-anime-style-3">
                {content?.heading || `What Clients Say About ${settings.siteName}`}
              </h2>
            </div>
          </div>
        </div>
        <div className="row">
          <div className="col-lg-12">
            {items.length === 0 ? (
              <div className="p-4 rounded bg-white border text-center text-muted">
                Verified client reviews will appear here after completed transactions.
              </div>
            ) : (
              <div className="testimonialmain-slider">
                <div className="row align-items-center">
                  <div className="col-lg-5">
                    <Slider {...settings2} className="images-area2 slider2">
                      {imageSlides.map((img, index) => (
                        <div key={index} className="img1 image-anime">
                          <img src={img} alt={settings.siteName} />
                        </div>
                      ))}
                    </Slider>
                  </div>
                  <div className="col-lg-7">
                    <Slider {...settings1} className="testimonial-slider-area slider1">
                      {items.map((slide, index) => (
                        <div key={slide.id ?? index} className="testimonial-box">
                          <img src="/assets/img/icons/quoto-icon1.svg" alt={settings.siteName} />
                          <div className="space16" />
                          <p>{slide.quote}</p>
                          <div className="space32" />
                          <div className="test-images">
                            <div className="auhtor-area">
                              <div className="img1">
                                <img
                                  src={slide.avatarUrl || BRAND_LOGO_URL}
                                  alt={slide.clientName}
                                />
                              </div>
                              <div className="text">
                                <Link href="/reviews">{slide.clientName}</Link>
                                <div className="space10" />
                                <p>{slide.clientRole || "Client"}</p>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </Slider>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
