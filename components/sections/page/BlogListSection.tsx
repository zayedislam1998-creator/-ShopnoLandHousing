"use client";

import LoadMoreBar from "@/components/elements/LoadMoreBar";
import type { GadgetContent, GadgetExtraData } from "@/components/gadgets/types";
import Link from "next/link";
import { useMemo, useState } from "react";

export default function BlogListSection({
  content,
  extraData,
  variant = 1,
}: {
  content?: GadgetContent;
  extraData?: GadgetExtraData;
  variant?: number;
}) {
  const posts = useMemo(() => extraData?.posts ?? [], [extraData?.posts]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ALL");
  const [visibleCount, setVisibleCount] = useState(6);

  const categories = useMemo(() => {
    const s = new Set<string>();
    posts.forEach((p) => {
      if (p.category) s.add(p.category);
    });
    return Array.from(s);
  }, [posts]);

  const filtered = useMemo(() => {
    return posts.filter((p) => {
      if (category !== "ALL" && p.category !== category) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        if (!`${p.title} ${p.excerpt || ""}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [posts, search, category]);

  return (
    <div className="blog-inner-section sp1">
      <div className="container">
        {(content?.eyebrow || content?.heading) && (
          <div className="row mb-4">
            <div className="col-lg-8">
              <div className="heading1">
                {content?.eyebrow && <h5>{content.eyebrow}</h5>}
                {content?.heading && <h2 className="mt-2">{content.heading}</h2>}
              </div>
            </div>
          </div>
        )}

        <div className="row g-4">
          {variant === 1 && (
            <div className="col-lg-4">
              <div className="p-4 border rounded bg-white shadow-sm mb-4">
                <h4 className="mb-3">Search Articles</h4>
                <input
                  type="text"
                  className="form-control mb-3"
                  placeholder="Search blog..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setVisibleCount(6);
                  }}
                />
                <h5 className="mb-2">Categories</h5>
                <div className="d-flex flex-wrap gap-2">
                  <button
                    type="button"
                    className={`btn btn-sm ${category === "ALL" ? "btn-dark" : "btn-outline-secondary"}`}
                    onClick={() => {
                      setCategory("ALL");
                      setVisibleCount(6);
                    }}
                  >
                    All ({posts.length})
                  </button>
                  {categories.map((cat) => (
                    <button
                      type="button"
                      key={cat}
                      className={`btn btn-sm ${category === cat ? "btn-dark" : "btn-outline-secondary"}`}
                      onClick={() => {
                        setCategory(cat);
                        setVisibleCount(6);
                      }}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className={variant === 1 ? "col-lg-8" : "col-12"}>
            <div className="row g-4">
              {filtered.length === 0 ? (
                <div className="col-12 text-center text-muted py-4">
                  {posts.length === 0 ? "Published articles will appear here." : "No articles match your search."}
                </div>
              ) : filtered.slice(0, visibleCount).map((post) => {
                const href = post.slug ? `/blog/${post.slug}` : "/contact";
                const dateStr = post.publishedAt
                  ? new Date(post.publishedAt).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                      timeZone: "UTC",
                    })
                  : "Recent";

                return (
                  <div
                    key={post.id}
                    className={variant === 1 ? "col-md-6" : "col-lg-4 col-md-6"}
                  >
                    <div className="blog-single-boxarea border rounded overflow-hidden h-100 bg-white">
                      <div className="img1 image-anime">
                        <Link href={href}>
                          <img
                            src={post.coverImageUrl || "/uploads/hero/fd50f377-f504-4f84-8ec0-e70650cde3a6-shopno-banner-1.jpg"}
                            alt={post.title}
                            style={{ width: "100%", height: 220, objectFit: "cover" }}
                          />
                        </Link>
                      </div>
                      <div className="content-area p-3">
                        <div className="d-flex justify-content-between text-muted small mb-2">
                          <span>{post.authorName || "Shopno Green City Ltd. Team"}</span>
                          <span>{dateStr}</span>
                        </div>
                        <Link href={href} className="head d-block mb-2 fw-semibold">
                          {post.title}
                        </Link>
                        {post.excerpt && <p className="text-muted small mb-3">{post.excerpt}</p>}
                        <Link href={href} className="readmore fw-semibold">
                          Read More →
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            <LoadMoreBar
              visibleCount={Math.min(visibleCount, filtered.length)}
              totalCount={filtered.length}
              step={6}
              onShowMore={() => setVisibleCount((c) => c + 6)}
              onReset={() => setVisibleCount(6)}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
