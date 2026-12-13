"use client";
import { useSiteSettings } from "@/components/common/SiteSettingsProvider";
import type { GadgetContent, GadgetExtraData } from "@/components/gadgets/types";
import Link from "next/link";

export default function Team1({
  content,
  extraData,
}: {
  content?: GadgetContent;
  extraData?: GadgetExtraData;
}) {
  const settings = useSiteSettings();
  const members = extraData?.teamMembers?.slice(0, 4) ?? [];

  return (
    <div className="team1-section-area sp2">
      <div className="container">
        <div className="row">
          <div className="col-lg-6 m-auto">
            <div className="team-header heading1 space-margin60 text-center">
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
              data-aos="zoom-out"
              data-aos-duration={800 + idx * 100}
            >
              <div className="team-widget-boxarea">
                <div className="img1 image-anime">
                  <img
                    src={member.photoUrl || '/uploads/logo/a2ddcf21-4307-4793-bdc1-e96b995bb547-shopno-land-logo.jpg'}
                    alt={member.name}
                  />
                  <div className="share">
                    <Link href="/contact">
                      <svg xmlns="http://www.w3.org/2000/svg" width={17} height={18} viewBox="0 0 17 18" fill="none">
                        <path
                          d="M14.1333 12.7229C13.4578 12.7229 12.8533 12.994 12.3911 13.4187L6.05332 9.66867C6.09777 9.46084 6.13332 9.25301 6.13332 9.03614C6.13332 8.81928 6.09777 8.61145 6.05332 8.40361L12.32 4.68976C12.8 5.14157 13.4311 5.42169 14.1333 5.42169C15.6089 5.42169 16.8 4.21084 16.8 2.71084C16.8 1.21084 15.6089 0 14.1333 0C12.6578 0 11.4667 1.21084 11.4667 2.71084C11.4667 2.92771 11.5022 3.13554 11.5467 3.34337L5.27999 7.05723C4.79999 6.60542 4.16888 6.3253 3.46665 6.3253C1.9911 6.3253 0.799988 7.53614 0.799988 9.03614C0.799988 10.5361 1.9911 11.747 3.46665 11.747C4.16888 11.747 4.79999 11.4669 5.27999 11.0151L11.6089 14.7741C11.5644 14.9639 11.5378 15.1627 11.5378 15.3614C11.5378 16.8163 12.7022 18 14.1333 18C15.5644 18 16.7289 16.8163 16.7289 15.3614C16.7289 13.9066 15.5644 12.7229 14.1333 12.7229Z"
                          fill="white"
                        />
                      </svg>
                    </Link>
                  </div>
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
                      <Link href={member.socialLinks?.instagram || "#"}>
                        <i className="fa-brands fa-instagram" />
                      </Link>
                    </li>
                  </ul>
                </div>
                <div className="content-area">
                  <Link href="/contact">{member.name}</Link>
                  <div className="space10" />
                  <p>{member.designation}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
