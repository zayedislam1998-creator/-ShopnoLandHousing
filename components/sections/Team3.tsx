import { BRAND_LOGO_URL } from '@/lib/brand-media'
import type { GadgetContent, GadgetExtraData } from "@/components/gadgets/types";
import Link from "next/link";

export default function Team3({
  content,
  extraData,
}: {
  content?: GadgetContent;
  extraData?: GadgetExtraData;
}) {
  const members = extraData?.teamMembers?.slice(0, 4) ?? [];

  return (
    <div className="team4-section-area sp2">
      <div className="container">
        <div className="row">
          <div className="col-lg-6 m-auto">
            <div className="team-header text-center heading3 space-margin60">
              <h5 data-aos="fade-left" data-aos-duration={800}>
                {content?.eyebrow || "Our Team"}
              </h5>
              <div className="space20" />
              <h2 className="text-anime-style-3">
                {content?.heading || "Experts Behind Shopno Green City Ltd."}
              </h2>
            </div>
          </div>
        </div>
        <div className="row">
          {members.length === 0 ? (
            <div className="col-12 text-center text-muted">Team profiles will appear here.</div>
          ) : members.map((member, index) => (
            <div
              key={member.id}
              className="col-lg-3 col-md-6"
              data-aos="zoom-in-up"
              data-aos-duration={800 + index * 100}
            >
              <div className="team3-boxarea">
                <div className="img1 image-anime">
                  <img
                    src={member.photoUrl || BRAND_LOGO_URL}
                    alt={member.name}
                  />
                </div>
                <div className="content-area">
                  <Link href="/contact">{member.name}</Link>
                  <div className="space10" />
                  <p>{member.designation}</p>
                  <div className="space16" />
                  <ul>
                    <li>
                      <Link href="#">
                        <i className="fa-brands fa-facebook-f" />
                      </Link>
                    </li>
                    <li>
                      <Link href="#">
                        <i className="fa-brands fa-instagram" />
                      </Link>
                    </li>
                    <li>
                      <Link href="#">
                        <i className="fa-brands fa-linkedin-in" />
                      </Link>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
