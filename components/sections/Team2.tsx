"use client";
import { useSiteSettings } from "@/components/common/SiteSettingsProvider";
import type { GadgetContent, GadgetExtraData } from "@/components/gadgets/types";
import Link from "next/link";

export default function Team2({
  content,
  extraData,
}: {
  content?: GadgetContent;
  extraData?: GadgetExtraData;
}) {
  const settings = useSiteSettings();
  const members = extraData?.teamMembers?.slice(0, 4) ?? [];

  return (
    <div className="team3-section-area sp2">
      <div className="container">
        <div className="row">
          <div className="col-lg-6 m-auto">
            <div className="heading2 space-margin60 text-center">
              <h5 data-aos="fade-left" data-aos-duration={800}>
                {content?.eyebrow || `Experts Behind ${settings.siteName}`}
              </h5>
              <div className="space20" />
              <h2 className="text-anime-style-3">
                {content?.heading || `The ${settings.siteName} Team`}
              </h2>
            </div>
          </div>
        </div>
        <div className="row">
          {members.length === 0 ? (
            <div className="col-12 text-center text-muted">Team profiles will appear here.</div>
          ) : members.map((member, idx) => (
            <div
              key={member.id}
              className="col-lg-3 col-md-6"
              data-aos="zoom-in-up"
              data-aos-duration={800 + idx * 100}
            >
              <div className="team-single-boxarea">
                <div className="img1">
                  <img
                    src={member.photoUrl || "/uploads/logo/a2ddcf21-4307-4793-bdc1-e96b995bb547-shopno-land-logo.jpg"}
                    alt={member.name}
                  />
                </div>
                <div className="content-area">
                  <Link href="/contact">{member.name}</Link>
                  <div className="space14" />
                  <p>{member.designation}</p>
                  <div className="space32" />
                  <ul>
                    <li>
                      <Link href={member.socialLinks?.facebook || "#"}>
                        <i className="fa-brands fa-facebook-f" />
                      </Link>
                    </li>
                    <li>
                      <Link href={member.socialLinks?.linkedin || "#"}>
                        <i className="fa-brands fa-linkedin-in" />
                      </Link>
                    </li>
                    <li>
                      <Link href={member.socialLinks?.instagram || "#"} className="m-0">
                        <i className="fa-brands fa-instagram" />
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
