"use client";

import { useSiteSettings } from "@/components/common/SiteSettingsProvider";
import FavoriteToggleButton from "@/components/elements/FavoriteToggleButton";
import PropertyCard from "@/components/elements/PropertyCard";
import type { GadgetContent, GadgetExtraData } from "@/components/gadgets/types";
import { PRODUCT_FALLBACK_IMAGE } from "@/lib/brand-media";
import { formatProductPrice, getProductCardHighlights } from "@/lib/product-display";
import type { PropertyDTO } from "@/lib/properties";
import { DEFAULT_SITE_SETTINGS } from "@/lib/site-settings-shared";
import { ArrowLeft, ArrowRight, Filter, MapPin, RotateCcw, Search } from "lucide-react";
import Link from "next/link";

export default function PropertyCatalogSection({
  content,
  extraData,
  variant = 2,
}: {
  content?: GadgetContent;
  extraData?: GadgetExtraData;
  variant?: number;
}) {
  const settings = useSiteSettings();
  const properties = extraData?.properties ?? [];
  const categories = extraData?.categories ?? [];
  const init = extraData?.initialFilters;
  const page = extraData?.propertyPage;
  const cities = page?.cities ?? [];
  const pageLink = (number: number) => {
    const params = new URLSearchParams({ page: String(number) });
    for (const field of ["q", "category", "status", "type", "city"] as const) {
      if (init?.[field]) params.set(field, init[field]);
    }
    return "/properties?" + params.toString();
  };

  const currency = settings.currencySign || "৳";
  const showSidebar = variant === 2 || variant === 3;
  const isListLayout = variant === 3;
  const showMap = variant === 4;

  const renderCard = (property: PropertyDTO) => {
    if (!isListLayout) {
      return (
        <div className={showSidebar ? "col-md-6" : "col-lg-4 col-md-6"} key={property.id}>
          <PropertyCard property={property as never} />
        </div>
      );
    }

    const imgSrc =
      property.coverImage ||
      Object.values(property.images ?? {})[0] ||
      PRODUCT_FALLBACK_IMAGE;
    const href = `/properties/${property.slug}`;
    const priceLabel = formatProductPrice(property, currency);
    const highlights = getProductCardHighlights(property);
    const categoryLabel = property.category?.parent?.name || property.category?.name || property.typeLabel;
    const badge = property.badgeLabel || property.label;

    return (
      <div className="col-12" key={property.id}>
        <div className="card border rounded-4 overflow-hidden shadow-sm">
          <div className="row g-0 align-items-stretch">
            <div className="col-md-4 bg-light d-flex align-items-center justify-content-center p-2">
              <Link href={href} className="d-block w-100 text-center">
                <img
                  src={imgSrc}
                  loading="lazy"
                  alt={property.title}
                  className="rounded-3"
                  style={{ width: "100%", maxHeight: 220, objectFit: "contain", background: "#f8fafc" }}
                />
              </Link>
            </div>
            <div className="col-md-8 p-3 p-md-4 d-flex flex-column justify-content-between">
              <div>
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
                  <div className="d-flex flex-wrap gap-1">
                    {badge && <span className="badge text-bg-dark">{badge}</span>}
                    <span className="badge text-bg-warning">{categoryLabel}</span>
                    <span className="badge bg-light text-dark border">{property.statusLabel}</span>
                  </div>
                  <FavoriteToggleButton propertyId={property.id} />
                </div>
                <Link href={href} className="h5 fw-bold text-dark text-decoration-none d-block mb-1">
                  {property.title}
                </Link>
                <p className="text-muted small d-flex align-items-center gap-1 mb-2">
                  <MapPin size={14} className="text-primary flex-shrink-0" />
                  <span>
                    {property.address}, {property.city}
                  </span>
                </p>
                <div className="d-flex flex-wrap gap-2 mb-3">
                  {highlights.map((chip, idx) => (
                    <span key={idx} className="badge bg-light text-dark border fw-normal">
                      {chip}
                    </span>
                  ))}
                </div>
              </div>
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 pt-2 border-top">
                <span className="h6 fw-bold text-primary mb-0">{priceLabel}</span>
                <Link href={href} className="btn btn-sm btn-dark fw-semibold px-3">
                  Details
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderFilters = () => (
    <form
      action="/properties"
      method="get"
      className="p-3 p-md-4 rounded-4 border bg-white shadow-sm mb-4"
      style={showSidebar ? { position: "sticky", top: 96 } : undefined}
    >
      <div className="d-flex align-items-center justify-content-between mb-3 pb-2 border-bottom">
        <h4 className="h5 fw-bold text-dark mb-0 d-flex align-items-center gap-2">
          <Filter size={17} className="text-primary" />
          <span>Filter Properties</span>
        </h4>
        <Link href="/properties" className="small text-muted text-decoration-none d-inline-flex align-items-center gap-1">
          <RotateCcw size={13} />
          <span>Reset</span>
        </Link>
      </div>

      <div className={showSidebar ? "d-flex flex-column gap-3" : "row g-3 align-items-end"}>
        <div className={showSidebar ? "w-100" : "col-lg-3 col-md-6"}>
          <label htmlFor="cat-q" className="form-label d-block small fw-semibold text-dark mb-1">
            Search Keyword
          </label>
          <div className="position-relative">
            <input
              id="cat-q"
              type="search"
              className="form-control"
              placeholder="Title, area, city..."
              name="q"
              defaultValue={init?.q}
            />
          </div>
        </div>

        {categories.length > 0 && (
          <div className={showSidebar ? "w-100" : "col-lg-2 col-md-6"}>
            <label htmlFor="cat-category" className="form-label d-block small fw-semibold text-dark mb-1">
              Category
            </label>
            <select
              id="cat-category"
              data-native-select
              className="form-select w-100"
              name="category"
              defaultValue={init?.category ?? ""}
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.slug}>
                  {cat.nameBn ? `${cat.name} (${cat.nameBn})` : cat.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className={showSidebar ? "w-100" : "col-lg-2 col-md-4"}>
          <label htmlFor="cat-status" className="form-label d-block small fw-semibold text-dark mb-1">
            Status
          </label>
          <select
            id="cat-status"
            data-native-select
            className="form-select w-100"
            name="status"
            defaultValue={init?.status?.toUpperCase() ?? ""}
          >
            <option value="">All Status</option>
            <option value="SALE">For Sale / Order</option>
            <option value="RENT">For Rent / Monthly</option>
          </select>
        </div>

        <div className={showSidebar ? "w-100" : "col-lg-2 col-md-4"}>
          <label htmlFor="cat-type" className="form-label d-block small fw-semibold text-dark mb-1">
            Type
          </label>
          <select
            id="cat-type"
            data-native-select
            className="form-select w-100"
            name="type"
            defaultValue={init?.type?.toUpperCase() ?? ""}
          >
            <option value="">All Types</option>
            <option value="COMMERCIAL">Products, Hotel &amp; Clinic</option>
            <option value="HOUSE">Housing Project</option>
            <option value="LAND">Residential Land / Plot</option>
            <option value="APARTMENT">Student Hostel / Room</option>
          </select>
        </div>

        <div className={showSidebar ? "w-100" : "col-lg-2 col-md-4"}>
          <label htmlFor="cat-city" className="form-label d-block small fw-semibold text-dark mb-1">
            City
          </label>
          <select
            id="cat-city"
            data-native-select
            className="form-select w-100"
            name="city"
            defaultValue={init?.city ?? ""}
          >
            <option value="">All Cities</option>
            {cities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className={showSidebar ? "w-100 pt-1" : "col-lg-1 col-md-12"}>
          <button
            type="submit"
            className="btn btn-primary w-100 fw-semibold d-inline-flex align-items-center justify-content-center gap-2"
          >
            <Search size={15} />
            <span>Apply Filters</span>
          </button>
        </div>
      </div>
    </form>
  );

  return (
    <div className="properties4-section-area properties4-modern py-4 py-md-5" style={{ background: "#f8fafc" }}>
      <div className="container">
        {(content?.eyebrow || content?.heading) && (
          <div className="row mb-4 align-items-end">
            <div className="col-lg-8">
              <div className="heading1">
                {content?.eyebrow && <h5>{content.eyebrow}</h5>}
                {content?.heading && <h2 className="mt-2">{content.heading}</h2>}
              </div>
            </div>
            <div className="col-lg-4 d-flex align-items-end justify-content-lg-end">
              <span className="badge bg-white text-dark border px-3 py-2 rounded-pill small">
                Showing {properties.length} items{page ? ` · Page ${page.number}` : ""}
              </span>
            </div>
          </div>
        )}

        {showMap && (
          <div className="mb-4 rounded-4 overflow-hidden border bg-white">
            <iframe
              src={
                settings.contactConfig.googleMapEmbedUrl ||
                DEFAULT_SITE_SETTINGS.contactConfig.googleMapEmbedUrl
              }
              width="100%"
              height="320"
              style={{ border: 0 }}
              loading="lazy"
            />
          </div>
        )}

        {!showSidebar && renderFilters()}

        <div className="row g-4 align-items-start">
          {showSidebar && <div className="col-lg-4 col-xl-3">{renderFilters()}</div>}
          <div className={showSidebar ? "col-lg-8 col-xl-9" : "col-12"}>
            <div className="row g-3 g-md-4 mobile-two-col-grid">
              {properties.length === 0 ? (
                <div className="col-12">
                  <div className="text-center py-5 border rounded-4 bg-white">
                    <h5 className="fw-bold">No properties match your selected filters.</h5>
                    <p className="text-muted mb-3">Try resetting filters or check back for new listings.</p>
                    <Link href="/properties" className="btn btn-sm btn-outline-dark">
                      Reset Filters
                    </Link>
                  </div>
                </div>
              ) : (
                properties.map(renderCard)
              )}
            </div>

            {page && (page.hasNext || page.number > 1) ? (
              <nav
                aria-label="Property pages"
                className="d-flex flex-wrap justify-content-between align-items-center gap-3 mt-4 p-3 rounded-4 border bg-white shadow-sm"
              >
                <div>
                  {page.number > 1 ? (
                    <Link
                      href={pageLink(page.number - 1)}
                      className="btn btn-outline-dark btn-sm fw-semibold d-inline-flex align-items-center gap-1 px-3"
                    >
                      <ArrowLeft size={15} />
                      <span>Previous</span>
                    </Link>
                  ) : (
                    <span className="btn btn-light btn-sm text-muted disabled px-3">Previous</span>
                  )}
                </div>

                <span className="small fw-semibold text-dark px-3 py-1 rounded-pill bg-light border">
                  Page {page.number}
                </span>

                <div>
                  {page.hasNext ? (
                    <Link
                      href={pageLink(page.number + 1)}
                      className="btn btn-primary btn-sm fw-semibold d-inline-flex align-items-center gap-1 px-3"
                    >
                      <span>Next</span>
                      <ArrowRight size={15} />
                    </Link>
                  ) : (
                    <span className="btn btn-light btn-sm text-muted disabled px-3">End of results</span>
                  )}
                </div>
              </nav>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
