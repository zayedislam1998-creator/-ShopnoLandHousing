"use client";
import { ArrowUpRight } from "lucide-react";
import CatalogSearch from "../Search";
import SiteLogo from "@/components/common/SiteLogo";
import { useSiteSettings } from "@/components/common/SiteSettingsProvider";
import AccountHeaderButton from "./AccountHeaderButton";
import HeaderNavMenu from "./HeaderNavMenu";
import Link from "next/link";

export default function Header4({ scroll, isMobileMenu, handleMobileMenu }: any) {
    const settings = useSiteSettings();
    const ctaLabel = settings.navigation?.headerCtaLabel || "View Listing";
    const ctaHref = settings.navigation?.headerCtaHref || "/properties";

    return (
        <>
            <header>
                <div className="header-area homepage4 header header-sticky d-none d-lg-block " id="header">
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
                                        <Link href={ctaHref} className="theme-btn5">
                                            {ctaLabel}
                                            <ArrowUpRight size={17} aria-hidden="true" />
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
