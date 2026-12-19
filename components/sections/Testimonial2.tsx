"use client";
import { BRAND_LOGO_URL } from '@/lib/brand-media'
import type { GadgetContent, GadgetExtraData } from "@/components/gadgets/types";
import Link from "next/link";
import Slider from "react-slick";

export default function Testimonial2({
  content,
  extraData,
}: {
  content?: GadgetContent;
  extraData?: GadgetExtraData;
}) {
  const items = extraData?.testimonials && extraData.testimonials.length > 0 ? extraData.testimonials : [];

  const settings1 = {
    slidesToShow: 1,
    slidesToScroll: 1,
    arrows: false,
    infinite: items.length > 1,
  };

  return (
    <div
      className="testimonial2-section-area sp1"
      style={{
        backgroundColor: "#f8fafc",
      }}
    >
      <div className="container">
        <div className="row">
          <div className="col-lg-12">
            <div className="testimonial-header space-margin60">
              <div className="heading1">
                <h5>{content?.eyebrow || "Client Testimonials"}</h5>
                <div className="space20" />
                <h2 className="text-anime-style-3">{content?.heading || "Hear From Our Clients"}</h2>
              </div>
              <div className="btn-area1">
                <Link href="/reviews" className="theme-btn3">
                  {content?.primaryCtaLabel || "View All Reviews"}{" "}
                  <span className="arrow1">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width={24} height={24} fill="currentColor">
                      <path d="M12 13H4V11H12V4L20 12L12 20V13Z" />
                    </svg>
                  </span>
                  <span className="arrow2">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width={24} height={24} fill="currentColor">
                      <path d="M12 13H4V11H12V4L20 12L12 20V13Z" />
                    </svg>
                  </span>
                </Link>
              </div>
            </div>
          </div>
        </div>

        {items.length === 0 ? (
          <div className="row">
            <div className="col-lg-8 m-auto text-center">
              <div className="p-4 rounded bg-white border text-muted">
                Verified client reviews will appear here after your first completed transaction.
              </div>
            </div>
          </div>
        ) : (
          <div className="row align-items-center">
            <div className="col-lg-5">
              <div className="img1 image-anime reveal">
                <img src="/uploads/hero/bd869beb-6ecf-4acb-82fc-7ba78f406599-create_promotional_real_estate_b-_54722168.jpg?v=2" alt="Client Review" />
              </div>
            </div>
            <div className="col-lg-7">
              <Slider {...settings1} className="slider-galeria">
                {items.map((item) => (
                  <div className="testimonial-slider-content-area" key={item.id}>
                    <div className="testimonial-author-area">
                      <ul>
                        {Array.from({ length: item.rating || 5 }).map((_, i) => (
                          <li key={i}>
                            <i className="fa-solid fa-star" />
                          </li>
                        ))}
                      </ul>
                      <div className="space16" />
                      <img src="/assets/img/icons/quito2.svg" alt="" className="quito2" />
                      <p>&ldquo;{item.quote}&rdquo;</p>
                    </div>
                    <div className="space40" />
                    <div className="testimonial-man-info-area">
                      <div className="man-images-text">
                        <div className="mans-img">
                          <img
                            src={item.avatarUrl || BRAND_LOGO_URL}
                            alt={item.clientName}
                          />
                        </div>
                        <div className="man-text">
                          <Link href="/reviews">{item.clientName}</Link>
                          <div className="space12" />
                          <p>{item.clientRole || "Verified Client"}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </Slider>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
