"use client";

import LoadMoreBar from "@/components/elements/LoadMoreBar";
import type { GadgetContent, GadgetExtraData } from "@/components/gadgets/types";
import Link from "next/link";
import { useState } from "react";

export default function ReviewsSection({
  content,
  extraData,
}: {
  content?: GadgetContent;
  extraData?: GadgetExtraData;
}) {
  const reviews = extraData?.reviews ?? [];
  const [visibleCount, setVisibleCount] = useState(6);
  const eyebrow = content?.eyebrow || "Customer Reviews";
  const heading = content?.heading || "Verified Buyer & Tenant Reviews";

  return (
    <div className="sp2">
      <div className="container">
        <div className="row mb-4">
          <div className="col-lg-7 m-auto text-center">
            <div className="heading1">
              <h5>{eyebrow}</h5>
              <div className="space16" />
              <h2>{heading}</h2>
            </div>
          </div>
        </div>
        <div className="row g-3 g-md-4 mobile-two-col-grid">
          {reviews.length === 0 ? (
            <div className="col-12 text-center py-4 border rounded bg-light">
              <p className="mb-0 text-muted">
                No published property reviews yet. Visit any property page to submit feedback!
              </p>
            </div>
          ) : (
            reviews.slice(0, visibleCount).map((rev) => (
              <div key={rev.id} className="col-lg-4 col-md-6">
                <div className="p-4 border rounded bg-white shadow-sm h-100 d-flex flex-column justify-content-between">
                  <div>
                    <div className="text-warning mb-2">
                      {"★".repeat(Math.min(5, Math.max(1, rev.rating)))}
                    </div>
                    <p className="mb-3">“{rev.comment}”</p>
                  </div>
                  <div className="border-top pt-2">
                    <div className="fw-semibold">{rev.authorName}</div>
                    {rev.propertyTitle && (
                      <Link
                        href={rev.propertySlug ? `/properties/${rev.propertySlug}` : "/properties"}
                        className="small text-muted text-decoration-none"
                      >
                        Property: {rev.propertyTitle}
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
        <LoadMoreBar
          visibleCount={Math.min(visibleCount, reviews.length)}
          totalCount={reviews.length}
          step={6}
          onShowMore={() => setVisibleCount((c) => c + 6)}
          onReset={() => setVisibleCount(6)}
        />
      </div>
    </div>
  );
}
