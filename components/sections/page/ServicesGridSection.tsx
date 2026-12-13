"use client";
import type { GadgetContent, GadgetExtraData, GadgetItemContent } from "@/components/gadgets/types";
import Link from "next/link";

const FALLBACK_SERVICES: GadgetItemContent[] = [
  {
    title: "Construction Materials (AAC Blocks)",
    subtitle: "Lightweight, energy-saving Autoclaved Aerated Concrete blocks for modern construction.",
    href: "/properties?category=construction-materials",
  },
  {
    title: "Real Estate & Housing",
    subtitle: "Transparent residential land, plot verification, and planned model housing projects.",
    href: "/properties?category=real-estate-housing",
  },
  {
    title: "Hotel & Restaurant",
    subtitle: "Quality hospitality, dining, and coffee shop services with shareholder discounts.",
    href: "/properties?category=hotel-restaurant",
  },
  {
    title: "Student Hostel",
    subtitle: "Safe Non-AC, AC, and VIP student accommodation with meals and security.",
    href: "/properties?category=student-hostel",
  },
  {
    title: "Healthcare & Medical Services",
    subtitle: "Proposed clinic, hospital, and digital diagnostic center with shareholder benefits.",
    href: "/properties?category=healthcare-medical-services",
  },
  {
    title: "Advisory & Shareholder Desk",
    subtitle: "Direct consultation, pricing inquiries, and shareholder support from our Tangail office.",
    href: "/contact",
  },
];

export default function ServicesGridSection({ content, extraData }: { content?: GadgetContent; extraData?: GadgetExtraData }) {
  const eyebrow = content?.eyebrow || "Our Services";
  const heading = content?.heading || "Our Products & Business Divisions";
  const categoryItems: GadgetItemContent[] = (extraData?.categories ?? []).map((cat) => ({
    title: cat.nameBn ? `${cat.name} (${cat.nameBn})` : cat.name,
    subtitle: `${cat.productCount} active products & services available for inquiry.`,
    href: `/properties?category=${encodeURIComponent(cat.slug)}`,
  }));
  const items =
    content?.items && content.items.length > 0
      ? content.items
      : categoryItems.length > 0
        ? [...categoryItems, FALLBACK_SERVICES[FALLBACK_SERVICES.length - 1]]
        : FALLBACK_SERVICES;

  return (
    <div className="sp1">
      <div className="container">
        <div className="row mb-5">
          <div className="col-lg-7 m-auto text-center">
            <div className="heading1">
              <h5>{eyebrow}</h5>
              <div className="space16" />
              <h2>{heading}</h2>
            </div>
          </div>
        </div>
        <div className="row g-3 g-md-4 mobile-two-col-grid">
          {items.map((item, idx) => (
            <div key={idx} className="col-lg-4 col-md-6">
              <div className="p-4 border rounded h-100 bg-white shadow-sm d-flex flex-column justify-content-between">
                <div>
                  <span className="badge bg-dark mb-3">0{idx + 1}</span>
                  <h4 className="mb-2">{item.title}</h4>
                  <p className="text-muted mb-3">{item.subtitle || item.description}</p>
                </div>
                <Link href={item.href || "/contact"} className="fw-semibold text-decoration-none">
                  Learn More →
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
