"use client";

import LoadMoreBar from "@/components/elements/LoadMoreBar";
import PropertyCard from "@/components/elements/PropertyCard";
import type { GadgetContent, GadgetExtraData } from "@/components/gadgets/types";
import { buildShowcaseTabs, filterShowcaseProperties } from "@/lib/product-display";
import { useMemo, useState } from "react";

export default function Properties4({ content, extraData }: { content?: GadgetContent; extraData?: GadgetExtraData }) {
  const properties = extraData?.showcaseProperties;
  const tabs = useMemo(
    () => buildShowcaseTabs(extraData?.categories, properties),
    [extraData?.categories, properties],
  );
  const [activeTab, setActiveTab] = useState("ALL");
  const [visibleCount, setVisibleCount] = useState(6);

  const filtered = useMemo(
    () => filterShowcaseProperties(properties, activeTab),
    [properties, activeTab],
  );
  const visibleItems = filtered.slice(0, visibleCount);

  const bgUrl = content?.backgroundImage;

  return (
    <div
      className="properties4-section-area properties4-modern sp2"
      style={
        bgUrl
          ? {
              backgroundImage: `url(${bgUrl})`,
              backgroundPosition: "center",
              backgroundRepeat: "no-repeat",
              backgroundSize: "cover",
            }
          : { backgroundColor: "#f8fafc" }
      }
    >
      <div className="container">
        <div className="row">
          <div className="col-lg-12">
            <div className="property-heading properties4-heading-compact">
              <div className="heading3">
                <h5 data-aos="fade-left" data-aos-duration={800}>
                  {content?.eyebrow || "Our Top Property"}
                </h5>
                <div className="space10" />
                <h2 className="properties4-heading-clean">
                  {content?.heading || "Our Featured Properties"}
                </h2>
              </div>
            </div>
          </div>
        </div>

        <div className="row">
          <div className="col-lg-12" data-aos="fade-up" data-aos-duration={1000}>
            <div className="property-feature-slider">
              <div className="col-lg-12 m-auto">
                <div className="tabs-btn-area properties4-tabs-compact">
                  <ul className="nav nav-pills" role="tablist">
                    {tabs.map((tab) => (
                      <li key={tab.key} className="nav-item" role="presentation">
                        <button
                          type="button"
                          className={`nav-link ${activeTab === tab.key ? "active" : ""}`}
                          onClick={() => {
                            setActiveTab(tab.key);
                            setVisibleCount(6);
                          }}
                        >
                          {tab.label}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="row g-4">
                  {filtered.length === 0 ? (
                    <div className="col-12 text-center py-5 text-muted">
                      No properties found in this category yet.
                    </div>
                  ) : (
                    visibleItems.map((property) => (
                      <div className="col-lg-4 col-md-6" key={property.id}>
                        <PropertyCard property={property} />
                      </div>
                    ))
                  )}
                </div>

                <LoadMoreBar
                  visibleCount={visibleItems.length}
                  totalCount={filtered.length}
                  step={6}
                  onShowMore={() => setVisibleCount((c) => c + 6)}
                  onReset={() => setVisibleCount(6)}
                  viewAllHref="/properties"
                  viewAllLabel="Browse Full Catalog"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
