"use client";

import { useSiteSettings } from "@/components/common/SiteSettingsProvider";
import type { GadgetContent, GadgetItemContent } from "@/components/gadgets/types";
import { useState } from "react";

export default function FaqSection({ content }: { content?: GadgetContent }) {
  const settings = useSiteSettings();
  const [openIdx, setOpenIdx] = useState<number>(0);

  const defaultFaqs: GadgetItemContent[] = [
    {
      title: `What products and services does ${settings.siteName} offer?`,
      subtitle:
        "We operate across five core divisions in Tangail: Construction Materials (AAC Blocks), Real Estate & Housing (Residential Land & Model Housing), Hotel & Restaurant, Student Hostel, and Healthcare & Medical Services.",
    },
    {
      title: `How can I order AAC Blocks or inquire about a project/service?`,
      subtitle: `Open any product or service page and submit the Order / Contact Inquiry form, or contact us directly at ${settings.phone} (${settings.email}).`,
    },
    {
      title: `What benefits do ${settings.siteName} shareholders receive?`,
      subtitle:
        "Shareholders enjoy priority booking and special discounts (including up to 50% discount benefits on healthcare, dining, and hospitality packages where applicable).",
    },
  ];

  const items = content?.items && content.items.length > 0 ? content.items : defaultFaqs;

  return (
    <div className="faq-section-area sp1">
      <div className="container">
        <div className="row">
          <div className="col-lg-6 m-auto">
            <div className="heading1 text-center space-margin60">
              <h5>{content?.eyebrow || "FAQ's"}</h5>
              <div className="space20" />
              <h2>{content?.heading || "Frequently Asked Questions"}</h2>
            </div>
          </div>
        </div>
        <div className="row">
          <div className="col-lg-10 m-auto">
            <div className="faq-area">
              <div className="accordion">
                {items.map((faq, idx) => {
                  const isOpen = openIdx === idx;
                  return (
                    <div className="accordion-item" key={idx}>
                      <h2 className="accordion-header">
                        <button
                          className={`accordion-button ${isOpen ? "" : "collapsed"}`}
                          type="button"
                          onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                        >
                          {faq.title}
                        </button>
                      </h2>
                      <div className={`accordion-collapse collapse ${isOpen ? "show" : ""}`}>
                        <div className="accordion-body">
                          <p>{faq.subtitle || faq.description}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
