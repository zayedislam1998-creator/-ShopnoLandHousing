"use client";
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
  "/uploads/hero/fd50f377-f504-4f84-8ec0-e70650cde3a6-shopno-banner-1.jpg",
  "/uploads/logo/a2ddcf21-4307-4793-bdc1-e96b995bb547-shopno-land-logo.jpg",
  "/uploads/logo/a2ddcf21-4307-4793-bdc1-e96b995bb547-shopno-land-logo.jpg",
  "/uploads/logo/a2ddcf21-4307-4793-bdc1-e96b995bb547-shopno-land-logo.jpg",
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
                                  src={slide.avatarUrl || "/uploads/logo/a2ddcf21-4307-4793-bdc1-e96b995bb547-shopno-land-logo.jpg"}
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
