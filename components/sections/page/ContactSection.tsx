"use client";

import { useSiteSettings } from "@/components/common/SiteSettingsProvider";
import InquiryForm from "@/components/elements/InquiryForm";
import type { GadgetContent } from "@/components/gadgets/types";
import { DEFAULT_SITE_SETTINGS } from "@/lib/site-settings-shared";
import Link from "next/link";

export default function ContactSection({ content }: { content?: GadgetContent }) {
  const settings = useSiteSettings();
  const contact = settings.contactConfig || {};
  const socials = settings.socialLinks || {};
  const primaryPhone = settings.phone || DEFAULT_SITE_SETTINGS.phone;
  const secondaryPhone = contact.secondaryPhone?.trim();
  const primaryEmail = settings.email || DEFAULT_SITE_SETTINGS.email;
  const salesEmail = contact.salesEmail || primaryEmail;
  const address = settings.address || DEFAULT_SITE_SETTINGS.address;
  const mapUrl = contact.googleMapUrl || DEFAULT_SITE_SETTINGS.contactConfig.googleMapUrl || "https://maps.google.com/?q=Mamata+Complex,Club+Road,Tangail,Bangladesh";
  const mapEmbedUrl =
    contact.googleMapEmbedUrl ||
    DEFAULT_SITE_SETTINGS.contactConfig.googleMapEmbedUrl ||
    "https://maps.google.com/maps?q=Mamata+Complex,Club+Road,Tangail,Bangladesh&t=&z=13&ie=UTF8&iwloc=&output=embed";

  return (
    <>
      <div className="contact-inner-section sp1">
        <div className="container">
          <div className="row align-items-center">
            <div className="col-lg-6">
              <div className="heading1">
                <h5>{content?.eyebrow || "Contact Us"}</h5>
                <div className="space32" />
                <h2>{content?.heading || "Let’s Start the Conversation"}</h2>
                <div className="space24" />
                <p>
                  {content?.description ||
                    `At ${settings.siteName}, we are here to help with Construction Materials (AAC Blocks), Real Estate & Housing, Hotel & Restaurant, Student Hostel, and Healthcare services.`}
                </p>
                <div className="space40" />
                <div className="number-address-area">
                  <div className="phone-number">
                    <div className="content">
                      <p>Phone Number</p>
                      <Link href={`tel:${primaryPhone}`}>{primaryPhone}</Link>
                    </div>
                  </div>
                  <div className="phone-number m-0">
                    <div className="content">
                      <p>Email Address</p>
                      <Link href={`mailto:${primaryEmail}`}>{primaryEmail}</Link>
                    </div>
                  </div>
                </div>
                <div className="space32" />
                <div className="number-address-area2">
                  <div className="phone-number">
                    <div className="content">
                      <Link href={mapUrl} target="_blank">
                        {address}
                      </Link>
                    </div>
                  </div>
                  <div className="phone-number">
                    <Link href={mapUrl} className="map" target="_blank">
                      View Our Map
                    </Link>
                  </div>
                </div>
                <div className="space40" />
                <div className="social">
                  <ul>
                    <li>
                      <Link href={socials.facebook || "#"} target={socials.facebook ? "_blank" : undefined}>
                        <i className="fa-brands fa-facebook-f" />
                      </Link>
                    </li>
                    <li>
                      <Link href={socials.linkedin || "#"} target={socials.linkedin ? "_blank" : undefined}>
                        <i className="fa-brands fa-linkedin-in" />
                      </Link>
                    </li>
                    <li>
                      <Link href={socials.instagram || "#"} target={socials.instagram ? "_blank" : undefined}>
                        <i className="fa-brands fa-instagram" />
                      </Link>
                    </li>
                    <li>
                      <Link href={socials.youtube || "#"} target={socials.youtube ? "_blank" : undefined}>
                        <i className="fa-brands fa-youtube" />
                      </Link>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
            <div className="col-lg-6">
              <div className="contact-form-area">
                <h4>Get In Touch</h4>
                <InquiryForm subject="Contact Page Inquiry" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div
        className="location-section-area sp2"
        style={{
          backgroundColor: "#f8fafc",
        }}
      >
        <div className="container">
          <div className="row g-4">
            <div className="col-lg-4 col-md-6">
              <div className="location-boxes">
                <Link href={mapUrl} target="_blank">
                  Head Office <br />
                  {address}
                </Link>
                <div className="space24" />
                <p>Phone Number</p>
                <Link href={`tel:${primaryPhone}`}>{primaryPhone}</Link>
              </div>
            </div>
            <div className="col-lg-4 col-md-6">
              <div className="location-boxes">
                <Link href={`mailto:${salesEmail}`}>
                  Sales &amp; Advisory <br />
                  {salesEmail}
                </Link>
                {secondaryPhone && secondaryPhone !== primaryPhone && (
                  <>
                    <div className="space24" />
                    <p>Hotline Number</p>
                    <Link href={`tel:${secondaryPhone}`}>{secondaryPhone}</Link>
                  </>
                )}
              </div>
            </div>
            <div className="col-lg-4 col-md-6">
              <div className="location-boxes">
                <Link href={`mailto:${primaryEmail}`}>
                  Customer Support <br />
                  {primaryEmail}
                </Link>
                <div className="space24" />
                <p>Online Portal</p>
                <Link href="/">{contact.websiteUrl || settings.siteName}</Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mapouter">
        <div className="gmap_canvas">
          <iframe
            src={mapEmbedUrl}
            width={600}
            height={450}
            style={{ border: 0 }}
            allowFullScreen
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </div>
    </>
  );
}
