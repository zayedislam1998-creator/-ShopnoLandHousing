import { BRAND_LOGO_URL } from '@/lib/brand-media'
import InquiryForm from "@/components/elements/InquiryForm";
import Layout from "@/components/layout/Layout";
import { getRenderSiteSettings } from "@/lib/site-settings";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function PrivacyPolicy() {
    const settings = await getRenderSiteSettings();
    return (
        <>
            <Layout headerStyle={settings.headerStyle} footerStyle={settings.footerStyle}>
                <div>
                    <div className="hero-inner-section-area-sidebar">
                        <img src="/uploads/hero/fd50f377-f504-4f84-8ec0-e70650cde3a6-shopno-banner-1.jpg" alt={settings.siteName} className="hero-img1" />
                        <div className="container">
                            <div className="row">
                                <div className="col-lg-12">
                                    <div className="hero-header-area text-center">
                                        <Link href="/">
                                            Home{" "}
                                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                                                <path d="M13.1717 12.0007L8.22192 7.05093L9.63614 5.63672L16.0001 12.0007L9.63614 18.3646L8.22192 16.9504L13.1717 12.0007Z" />
                                            </svg>{" "}
                                            Listing{" "}
                                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                                                <path d="M13.1717 12.0007L8.22192 7.05093L9.63614 5.63672L16.0001 12.0007L9.63614 18.3646L8.22192 16.9504L13.1717 12.0007Z" />
                                            </svg>{" "}
                                            Privacy &amp; Policy
                                        </Link>
                                        <div className="space24" />
                                        <h1>Privacy &amp; Policy</h1>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                    {/*===== HERO AREA ENDS =======*/}
                    {/*===== WORKS AREA STARTS =======*/}
                    <div className="privacy-policy-area sp1">
                        <div className="container">
                            <div className="row">
                                <div className="col-lg-8">
                                    <div className="policy-details">
                                        <div className="heading1">
                                            <h2>Privacy &amp; Policy</h2>
                                            <div className="space24" />
                                            <p>At {settings.siteName}, protecting your privacy is our top priority. This Privacy Policy outlines how we collect, use, and safeguard your personal information when you interact with our website and services.</p>
                                            <div className="space24" />
                                            <h4>Effective Date: 2 Dec 2024</h4>
                                            <div className="space16" />
                                            <p>At {settings.siteName}, protecting your privacy is our top priority. This Privacy Policy outlines how we collect, use, and safeguard your personal information when you interact with our website and services.</p>
                                            <div className="space50" />
                                            <h3>Information We Collect</h3>
                                            <div className="space16" />
                                            <p>We collect the following types of information to provide a seamless experience</p>
                                            <div className="space32" />
                                            <h4>Personal Information:</h4>
                                            <div className="space12" />
                                            <p>Name, email address, phone number, mailing address, and payment details.</p>
                                            <div className="space16" />
                                            <h4 id="identity-verification">Account identity verification</h4>
                                            <div className="space12" />
                                            <p>If you apply for a verified account, {settings.siteName} collects your National ID name, number, date of birth, address details and images of both sides of your card. The application is encrypted and reviewed by authorized administrators. Your profile shows the verification result and any corrections requested. Use our <Link href="/contact">contact page</Link> for questions about your verification data.</p>
                                            <div className="space16" />
                                            <h4>Property Information</h4>
                                            <div className="space12" />
                                            <p>Details about properties you list or inquire about</p>
                                            <div className="space16" />
                                            <h4>Usages Data</h4>
                                            <div className="space12" />
                                            <p> IP address, browser type, pages visited, and other analytics to improve our services.</p>
                                            <div className="space16" />
                                            <h4>Cookies</h4>
                                            <div className="space12" />
                                            <p>Small data files stored on your device to enhance website functionality and remember preferences.</p>
                                            <div className="space50" />
                                            <h3>How We Use Your Information</h3>
                                            <div className="space16" />
                                            <p>We use the information we collect to:</p>
                                            <div className="space16" />
                                            <ul>
                                                <li>
                                                    <svg xmlns="http://www.w3.org/2000/svg" width={18} height={18} viewBox="0 0 18 18" fill="none">
                                                        <path d="M1 0H17C17.5523 0 18 0.44772 18 1V17C18 17.5523 17.5523 18 17 18H1C0.44772 18 0 17.5523 0 17V1C0 0.44772 0.44772 0 1 0ZM8.0026 13L15.0737 5.92893L13.6595 4.51472L8.0026 10.1716L5.17421 7.3431L3.75999 8.7574L8.0026 13Z" fill="#073B3A" />
                                                    </svg>{" "}
                                                    Provide and improve our real estate services.
                                                </li>
                                                <li>
                                                    <svg xmlns="http://www.w3.org/2000/svg" width={18} height={18} viewBox="0 0 18 18" fill="none">
                                                        <path d="M1 0H17C17.5523 0 18 0.44772 18 1V17C18 17.5523 17.5523 18 17 18H1C0.44772 18 0 17.5523 0 17V1C0 0.44772 0.44772 0 1 0ZM8.0026 13L15.0737 5.92893L13.6595 4.51472L8.0026 10.1716L5.17421 7.3431L3.75999 8.7574L8.0026 13Z" fill="#073B3A" />
                                                    </svg>{" "}
                                                    Process transactions and manage your listings or inquiries.
                                                </li>
                                                <li>
                                                    <svg xmlns="http://www.w3.org/2000/svg" width={18} height={18} viewBox="0 0 18 18" fill="none">
                                                        <path d="M1 0H17C17.5523 0 18 0.44772 18 1V17C18 17.5523 17.5523 18 17 18H1C0.44772 18 0 17.5523 0 17V1C0 0.44772 0.44772 0 1 0ZM8.0026 13L15.0737 5.92893L13.6595 4.51472L8.0026 10.1716L5.17421 7.3431L3.75999 8.7574L8.0026 13Z" fill="#073B3A" />
                                                    </svg>{" "}
                                                    Communicate updates, offers, and personalized recommendations.
                                                </li>
                                                <li>
                                                    <svg xmlns="http://www.w3.org/2000/svg" width={18} height={18} viewBox="0 0 18 18" fill="none">
                                                        <path d="M1 0H17C17.5523 0 18 0.44772 18 1V17C18 17.5523 17.5523 18 17 18H1C0.44772 18 0 17.5523 0 17V1C0 0.44772 0.44772 0 1 0ZM8.0026 13L15.0737 5.92893L13.6595 4.51472L8.0026 10.1716L5.17421 7.3431L3.75999 8.7574L8.0026 13Z" fill="#073B3A" />
                                                    </svg>{" "}
                                                    Ensure website security and fraud prevention.
                                                </li>
                                            </ul>
                                            <div className="space50" />
                                            <h3>Information Sharing</h3>
                                            <div className="space16" />
                                            <p>We value your trust and do not sell or rent your personal information. However, we may share your information with:</p>
                                            <div className="space16" />
                                            <ul>
                                                <li>
                                                    <svg xmlns="http://www.w3.org/2000/svg" width={18} height={18} viewBox="0 0 18 18" fill="none">
                                                        <path d="M1 0H17C17.5523 0 18 0.44772 18 1V17C18 17.5523 17.5523 18 17 18H1C0.44772 18 0 17.5523 0 17V1C0 0.44772 0.44772 0 1 0ZM8.0026 13L15.0737 5.92893L13.6595 4.51472L8.0026 10.1716L5.17421 7.3431L3.75999 8.7574L8.0026 13Z" fill="#073B3A" />
                                                    </svg>{" "}
                                                    Trusted partners, such as payment processors or service providers, to facilitate transactions.
                                                </li>
                                                <li>
                                                    <svg xmlns="http://www.w3.org/2000/svg" width={18} height={18} viewBox="0 0 18 18" fill="none">
                                                        <path d="M1 0H17C17.5523 0 18 0.44772 18 1V17C18 17.5523 17.5523 18 17 18H1C0.44772 18 0 17.5523 0 17V1C0 0.44772 0.44772 0 1 0ZM8.0026 13L15.0737 5.92893L13.6595 4.51472L8.0026 10.1716L5.17421 7.3431L3.75999 8.7574L8.0026 13Z" fill="#073B3A" />
                                                    </svg>{" "}
                                                    Law enforcement or government authorities when required by law.
                                                </li>
                                                <li>
                                                    <svg xmlns="http://www.w3.org/2000/svg" width={18} height={18} viewBox="0 0 18 18" fill="none">
                                                        <path d="M1 0H17C17.5523 0 18 0.44772 18 1V17C18 17.5523 17.5523 18 17 18H1C0.44772 18 0 17.5523 0 17V1C0 0.44772 0.44772 0 1 0ZM8.0026 13L15.0737 5.92893L13.6595 4.51472L8.0026 10.1716L5.17421 7.3431L3.75999 8.7574L8.0026 13Z" fill="#073B3A" />
                                                    </svg>{" "}
                                                    Potential buyers, sellers, or tenants, with your consent, to complete real estate transactions.
                                                </li>
                                            </ul>
                                            <div className="space50" />
                                            <h3>Data Security</h3>
                                            <div className="space16" />
                                            <p>We implement industry-standard measures to protect your information from unauthorized access, disclosure, or misuse. However, please note that no system is completely secure.</p>
                                            <div className="space32" />
                                            <h3>Third Party Links</h3>
                                            <div className="space16" />
                                            <p>Our website may contain links to third-party websites. We are not responsible for their privacy practices, so please review their policies independently.</p>
                                            <div className="space16" />
                                            <p>At {settings.siteName}, your privacy is our priority. We are committed to protecting the personal information you share with us when using our services. We collect information such as your name, contact details, and inquiry preferences to provide a seamless experience across our products and services. This data helps us personalize your journey, process requests, and improve our services. Rest assured, we do not sell or rent your information to third parties. We use secure systems to safeguard your data and ensure compliance with privacy standards. For any questions or concerns, feel free to reach out to our team—we&apos;re here to assist you.</p>
                                        </div>
                                    </div>
                                </div>
                                <div className="col-lg-4">
                                    <div className="all-category">
                                        <div className="categories-area">
                                            <h3>Categories</h3>
                                            <ul>
                                                <li>
                                                    <Link href="#">
                                                        Terms Of Use{" "}
                                                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                                                            <path d="M13.1717 12.0007L8.22192 7.05093L9.63614 5.63672L16.0001 12.0007L9.63614 18.3646L8.22192 16.9504L13.1717 12.0007Z" />
                                                        </svg>
                                                    </Link>
                                                </li>
                                                <li>
                                                    <Link href="#">
                                                        Limitations{" "}
                                                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                                                            <path d="M13.1717 12.0007L8.22192 7.05093L9.63614 5.63672L16.0001 12.0007L9.63614 18.3646L8.22192 16.9504L13.1717 12.0007Z" />
                                                        </svg>
                                                    </Link>
                                                </li>
                                                <li>
                                                    <Link href="#">
                                                        Revisions and Errata{" "}
                                                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                                                            <path d="M13.1717 12.0007L8.22192 7.05093L9.63614 5.63672L16.0001 12.0007L9.63614 18.3646L8.22192 16.9504L13.1717 12.0007Z" />
                                                        </svg>
                                                    </Link>
                                                </li>
                                                <li>
                                                    <Link href="#">
                                                        Site Terms of Use{" "}
                                                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                                                            <path d="M13.1717 12.0007L8.22192 7.05093L9.63614 5.63672L16.0001 12.0007L9.63614 18.3646L8.22192 16.9504L13.1717 12.0007Z" />
                                                        </svg>
                                                    </Link>
                                                </li>
                                                <li>
                                                    <Link href="#">
                                                        Modifications{" "}
                                                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                                                            <path d="M13.1717 12.0007L8.22192 7.05093L9.63614 5.63672L16.0001 12.0007L9.63614 18.3646L8.22192 16.9504L13.1717 12.0007Z" />
                                                        </svg>
                                                    </Link>
                                                </li>
                                                <li>
                                                    <Link href="#">
                                                        Risks{" "}
                                                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                                                            <path d="M13.1717 12.0007L8.22192 7.05093L9.63614 5.63672L16.0001 12.0007L9.63614 18.3646L8.22192 16.9504L13.1717 12.0007Z" />
                                                        </svg>
                                                    </Link>
                                                </li>
                                            </ul>
                                        </div>
                                        <div className="space30" />
                                        <div className="details-siderbar2">
                                            <h4>Contact Seller</h4>
                                            <div className="space24" />
                                            <div className="personal-info">
                                                <div className="img1">
                                                    <img src={settings.logoUrl || BRAND_LOGO_URL} alt={settings.siteName} />
                                                </div>
                                                <div className="content">
                                                    <Link href="/contact">{settings.siteName}</Link>
                                                    <Link href={`mailto:${settings.email}`}>
                                                        {" "}
                                                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                                                            <path d="M3 3H21C21.5523 3 22 3.44772 22 4V20C22 20.5523 21.5523 21 21 21H3C2.44772 21 2 20.5523 2 20V4C2 3.44772 2.44772 3 3 3ZM20 7.23792L12.0718 14.338L4 7.21594V19H20V7.23792ZM4.51146 5L12.0619 11.662L19.501 5H4.51146Z" />
                                                        </svg>
                                                        {settings.email}
                                                    </Link>
                                                    <Link href={`tel:${settings.phone}`}>
                                                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                                                            <path d="M9.36556 10.6821C10.302 12.3288 11.6712 13.698 13.3179 14.6344L14.2024 13.3961C14.4965 12.9845 15.0516 12.8573 15.4956 13.0998C16.9024 13.8683 18.4571 14.3353 20.0789 14.4637C20.599 14.5049 21 14.9389 21 15.4606V19.9234C21 20.4361 20.6122 20.8657 20.1022 20.9181C19.5723 20.9726 19.0377 21 18.5 21C9.93959 21 3 14.0604 3 5.5C3 4.96227 3.02742 4.42771 3.08189 3.89776C3.1343 3.38775 3.56394 3 4.07665 3H8.53942C9.0611 3 9.49513 3.40104 9.5363 3.92109C9.66467 5.54288 10.1317 7.09764 10.9002 8.50444C11.1427 8.9484 11.0155 9.50354 10.6039 9.79757L9.36556 10.6821ZM6.84425 10.0252L8.7442 8.66809C8.20547 7.50514 7.83628 6.27183 7.64727 5H5.00907C5.00303 5.16632 5 5.333 5 5.5C5 12.9558 11.0442 19 18.5 19C18.667 19 18.8337 18.997 19 18.9909V16.3527C17.7282 16.1637 16.4949 15.7945 15.3319 15.2558L13.9748 17.1558C13.4258 16.9425 12.8956 16.6915 12.3874 16.4061L12.3293 16.373C10.3697 15.2587 8.74134 13.6303 7.627 11.6707L7.59394 11.6126C7.30849 11.1044 7.05754 10.5742 6.84425 10.0252Z"></path>
                                                        </svg>
                                                        {settings.phone}
                                                    </Link>
                                                </div>
                                            </div>
                                            <div className="space10" />
                                            <InquiryForm subject="Privacy & Policy Inquiry" />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                    {/*===== WORKS AREA ENDS =======*/}
                    {/*===== CTA AREA STARTS =======*/}
                    <div className="cta1-section-area">
                        <div className="container">
                            <div className="row">
                                <div className="col-lg-12">
                                    <div className="cta-bg-area" style={{ backgroundImage: "url(/uploads/hero/70f14875-f19f-4453-bcb0-503d2b2192ff-shopno-banner-3.jpg)", backgroundPosition: "center", backgroundRepeat: "no-repeat", backgroundSize: "cover" }}>
                                        <div className="row align-items-center">
                                            <div className="col-lg-5">
                                                <div className="cta-header">
                                                    <h2 className="text-anime-style-3">Connect With {settings.siteName}</h2>
                                                    <div className="space16" />
                                                    <p data-aos="fade-left" data-aos-duration={1000}>
                                                        At {settings.siteName}, we are committed to transparent service across construction materials, real estate, hospitality, student hostel, and healthcare.
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="col-lg-2" />
                                            <div className="col-lg-5" data-aos="zoom-in" data-aos-duration={1000}>
                                                <div className="btn-area1 text-center">
                                                    <Link href="/property-halfmap-grid" className="theme-btn1">
                                                        Find Your Dream Home{" "}
                                                        <span className="arrow1">
                                                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width={24} height={24} fill="currentColor">
                                                                <path d="M12 13H4V11H12V4L20 12L12 20V13Z" />
                                                            </svg>
                                                        </span>
                                                        <span className="arrow2">
                                                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width={24} height={24} fill="currentColor">
                                                                <path d="M12 13H4V11H12V4L20 12L12 20V13Z" />
                                                            </svg>
                                                        </span>
                                                    </Link>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </Layout>
        </>
    );
}
