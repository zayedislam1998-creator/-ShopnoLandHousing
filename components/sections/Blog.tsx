import type { GadgetContent, GadgetExtraData } from "@/components/gadgets/types";
import Link from "next/link";

export default function Blog({
  content,
  extraData,
}: {
  content?: GadgetContent;
  extraData?: GadgetExtraData;
}) {
  const posts = extraData?.posts?.slice(0, 3) ?? [];

  return (
    <div className="blog2-section-area sp2">
      <div className="container">
        <div className="row">
          <div className="col-lg-6 m-auto">
            <div className="heading1 text-center space-margin60">
              <h5 data-aos="fade-left" data-aos-duration={800}>
                {content?.eyebrow || "Latest Blog Posts"}
              </h5>
              <div className="space20" />
              <h2 className="text-anime-style-3">
                {content?.heading || "Our Real Estate Updates"}
              </h2>
            </div>
          </div>
        </div>
        <div className="row">
          {posts.length === 0 ? (
            <div className="col-12 text-center text-muted">
              Published articles will appear here.
            </div>
          ) : posts.map((post, idx) => {
            const href = post.slug ? `/blog/${post.slug}` : "/blog";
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
                className="col-lg-4 col-md-6"
                data-aos="zoom-in-up"
                data-aos-duration={800 + idx * 150}
              >
                <div className="blog-single-boxarea">
                  <div className="img1 image-anime">
                    <img
                      src={post.coverImageUrl || "/uploads/hero/31eb9b32-a069-49c0-8c0a-ce9ffa5b6dbb-real_estate_promotional_banner_c-_ab97ffd4.jpg?v=2"}
                      alt={post.title}
                    />
                  </div>
                  <div className="content-area">
                    <ul>
                      <li>
                        <Link href={href}>{dateStr}</Link>
                      </li>
                      <li>
                        <Link href={href}>By {post.authorName || "Admin"}</Link>
                      </li>
                    </ul>
                    <div className="space14" />
                    <Link href={href} className="head">
                      {post.title}
                    </Link>
                    <div className="space20" />
                    <Link href={href} className="readmore">
                      learn more{" "}
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M13.0508 12.361L7.39395 18.0179L5.97974 16.6037L11.6366 10.9468L6.68684 5.99707H18.0006V17.3108L13.0508 12.361Z"></path>
                      </svg>
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
