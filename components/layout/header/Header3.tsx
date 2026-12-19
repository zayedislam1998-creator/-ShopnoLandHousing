"use client";
import CatalogSearch from "../Search";
import SiteLogo from "@/components/common/SiteLogo";
import { useSiteSettings } from "@/components/common/SiteSettingsProvider";
import AccountHeaderButton from "./AccountHeaderButton";
import HeaderNavMenu from "./HeaderNavMenu";
import Link from "next/link";

export default function Header3({ scroll, isMobileMenu, handleMobileMenu }: any) {
    const settings = useSiteSettings();
    const ctaLabel = settings.navigation?.headerCtaLabel || "View Listing";
    const ctaHref = settings.navigation?.headerCtaHref || "/properties";

    return (
        <>
            <header>
                <div className="header-area homepage3 header header-sticky d-none d-lg-block " id="header">
                    <div className="container">
                        <div className="row">
                            <div className="col-lg-12">
                                <div className="header-elements">
                                    <div className="site-logo">
                                        <Link href="/">
                                            <SiteLogo maxHeight={46} />
                                        </Link>
                                    </div>
                                    <HeaderNavMenu />
                                    <div className="btn-area d-flex align-items-center gap-2">
                                        <CatalogSearch />
                                        <Link href={ctaHref} className="theme-btn4">
                                            {ctaLabel}{" "}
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
                                        <AccountHeaderButton compact />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </header>
        </>
    );
}
