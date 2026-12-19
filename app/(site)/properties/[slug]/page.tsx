import FavoriteToggleButton from '@/components/elements/FavoriteToggleButton'
import PropertyImageGallery from '@/components/elements/PropertyImageGallery'
import PropertyMobileStickyBar from '@/components/elements/PropertyMobileStickyBar'
import PropertyOrderActions from '@/components/elements/PropertyOrderActions'
import Layout from '@/components/layout/Layout'
import { listingFlowFor } from '@/lib/listing-flow'
import { formatProductPrice, getProductSpecs, productName, listingLocation } from '@/lib/product-display'
import { formatPropertyDescription } from '@/lib/property-description'
import { getCachedPublishedPropertyBySlug } from '@/lib/properties'
import { getRenderSiteSettings } from '@/lib/site-settings'
import { MapPin } from 'lucide-react'
import Link from 'next/link'
import { notFound } from 'next/navigation'

export const dynamic = 'force-dynamic'

type PageProps = {
  params: Promise<{ slug: string }>
}

export default async function PropertyDetailPage({ params }: PageProps) {
  const { slug } = await params

  const [settings, property] = await Promise.all([
    getRenderSiteSettings(),
    getCachedPublishedPropertyBySlug(slug),
  ])

  if (!property) {
    notFound()
  }

  const description = property.description ? formatPropertyDescription(property.description) : null
  const currencySign = settings.currencySign ?? '৳'
  const priceLabel = formatProductPrice(property, currencySign)
  const specs = getProductSpecs(property)
  const specEntries =
    specs.specifications && typeof specs.specifications === 'object'
      ? Object.entries(specs.specifications as Record<string, unknown>).filter(([, v]) => v !== null && v !== '')
      : []
  const shareholderBenefits = typeof specs.shareholderBenefits === 'string' ? specs.shareholderBenefits : null
  const priceNote = typeof specs.priceNote === 'string' ? specs.priceNote : null
  const flow = listingFlowFor(property)
  const location = listingLocation(property, settings.address)
  const title = productName(property.title)
  const priceUnit = typeof specs.priceUnit === 'string' ? specs.priceUnit : null
  const stockQuantity = typeof specs.stockQuantity === 'number' ? specs.stockQuantity : null
  const availabilityLabel =
    stockQuantity && stockQuantity > 0
      ? `${stockQuantity} in stock`
      : specs.availabilityStatus === 'in_stock'
        ? 'In Stock'
        : null
  const categoryName = property.category?.parent?.name || property.category?.name
  const categorySlug = property.category?.parent?.slug || property.category?.slug
  const subCategoryName = property.category?.parent ? property.category.name : null
  const isResidential = property.bedrooms > 0 || property.bathrooms > 0
  const galleryImages =
    property.mediaList.length > 0
      ? property.mediaList.map((m) => ({ id: m.id, url: m.url }))
      : [{ id: 'cover', url: property.coverImage }]

  return (
    <Layout headerStyle={settings?.headerStyle ?? 4} footerStyle={settings?.footerStyle ?? 4}>
      <nav aria-label="Breadcrumb" className="bg-light border-bottom py-3 listing-crumbs">
        <div className="container">
          <ol className="breadcrumb mb-0 small flex-wrap">
            <li className="breadcrumb-item">
              <Link href="/" className="text-decoration-none text-dark fw-medium">
                Home
              </Link>
            </li>
            <li className="breadcrumb-item">
              <Link href="/properties" className="text-decoration-none text-dark fw-medium">
                Products &amp; Properties
              </Link>
            </li>
            {categoryName && categorySlug ? (
              <li className="breadcrumb-item">
                <Link
                  href={`/properties?category=${encodeURIComponent(categorySlug)}`}
                  className="text-decoration-none text-dark fw-medium"
                >
                  {categoryName}
                </Link>
              </li>
            ) : null}
            {subCategoryName ? <li className="breadcrumb-item text-secondary">{subCategoryName}</li> : null}
            <li className="breadcrumb-item active text-primary fw-semibold" aria-current="page">
              {title}
            </li>
          </ol>
        </div>
      </nav>

      <div className="properties-details1-area listing-detail py-4 py-md-5">
        <div className="container">
          <div className="row g-4 align-items-start">
            <div className="col-lg-6">
              <PropertyImageGallery images={galleryImages} title={property.title} />
            </div>

            <div className="col-lg-6">
              <div className="p-3 p-md-4 rounded-4 border bg-white shadow-sm mb-4">
                <h1 className="listing-title">{title}</h1>
                {property.nameBn && <p lang="bn" className="text-secondary mb-3">{productName(property.nameBn)}</p>}

                <div className="listing-price">
                  <div className="small fw-semibold text-muted">Price</div>
                  <div className="h4 fw-bold mb-0">{priceLabel}</div>
                  {flow.confirmPrice ? (
                    <p lang="bn" className="mb-0 mt-1">অনলাইনে অর্ডার দিন। আমাদের টিম আপনার সঙ্গে দাম নিশ্চিত করবে।</p>
                  ) : priceNote && <p className="mb-0 mt-1">{priceNote}</p>}
                </div>

                {isResidential ? (
                  <div className="row g-2 mb-3">
                    <div className="col-3">
                      <div className="p-2 rounded border bg-light text-center">
                        <div className="text-muted" style={{ fontSize: 11 }}>Bedrooms</div>
                        <div className="fw-bold">{property.bedrooms}</div>
                      </div>
                    </div>
                    <div className="col-3">
                      <div className="p-2 rounded border bg-light text-center">
                        <div className="text-muted" style={{ fontSize: 11 }}>Bathrooms</div>
                        <div className="fw-bold">{property.bathrooms}</div>
                      </div>
                    </div>
                    <div className="col-3">
                      <div className="p-2 rounded border bg-light text-center">
                        <div className="text-muted" style={{ fontSize: 11 }}>Garages</div>
                        <div className="fw-bold">{property.garages}</div>
                      </div>
                    </div>
                    <div className="col-3">
                      <div className="p-2 rounded border bg-light text-center">
                        <div className="text-muted" style={{ fontSize: 11 }}>Size</div>
                        <div className="fw-bold">
                          {property.minSize || 'N/A'} {property.minSize ? property.sizeUnit : ''}
                        </div>
                      </div>
                    </div>
                  </div>
                ) : null}

                {property.summary && <p className="text-secondary mb-0">{property.summary}</p>}

                <PropertyOrderActions
                  propertyId={property.id}
                  title={title}
                  sku={property.sku}
                  coverImage={property.coverImage}
                  priceMin={property.priceMin}
                  priceLabel={priceLabel}
                  priceUnit={priceUnit}
                  stockQuantity={stockQuantity}
                  availabilityLabel={availabilityLabel}
                  flow={flow}
                />

                <div className="listing-meta">
                  <div className="d-flex align-items-center gap-2 flex-wrap">
                    <strong>{property.statusLabel}</strong>
                    {categoryName && <span>{categoryName}</span>}
                    {subCategoryName && <span>{subCategoryName}</span>}
                    {property.sku && <span>SKU: {property.sku}</span>}
                  </div>
                  <FavoriteToggleButton propertyId={property.id} showLabel />
                </div>
                {location && (
                  <div className="d-flex gap-2 align-items-start pt-3 border-top">
                    <MapPin size={18} className="flex-shrink-0 mt-1 text-secondary" />
                    <div>
                      <strong>{flow.kind === 'product' ? 'Product location' : flow.kind === 'service' ? 'Service location' : 'Property location'}</strong>
                      <p className="mb-0 text-secondary">{location}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="row g-4 mt-2">
            {specEntries.length > 0 && (
              <div className="col-lg-6">
                <div className="p-4 rounded-4 bg-light border h-100">
                  <h3 className="h5 fw-bold mb-3">Specifications</h3>
                  <div className="row g-3">
                    {specEntries.map(([key, val]) => (
                      <div key={key} className="col-sm-6">
                        <div className="small text-muted text-capitalize">{key.replaceAll('_', ' ')}</div>
                        <div className="fw-semibold text-dark">{String(val)}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {shareholderBenefits && (
              <div className="col-lg-6">
                <div className="p-4 rounded-4 border border-warning bg-warning-subtle h-100">
                  <h3 className="h5 fw-bold mb-2">Shareholder Benefits</h3>
                  <p className="mb-0 text-dark">{shareholderBenefits}</p>
                </div>
              </div>
            )}

            {description && (
              <div className="col-12">
                <div className="p-4 rounded-4 bg-white border">
                  <h3 className="h5 fw-bold mb-3">Details &amp; Description</h3>
                  {description.html !== null
                    ? <div className="property-description-rich" dangerouslySetInnerHTML={{ __html: description.html }} />
                    : <p className="mb-0" style={{ whiteSpace: 'pre-line' }}>{description.text}</p>}
                </div>
              </div>
            )}

            {property.amenities.length > 0 && (
              <div className="col-12">
                <div className="p-4 rounded-4 bg-white border">
                  <h3 className="h5 fw-bold mb-3">Features &amp; Benefits</h3>
                  <div className="d-flex flex-wrap gap-2">
                    {property.amenities.map((amenity) => (
                      <span key={amenity} className="badge bg-light text-dark border px-3 py-2">
                        {amenity}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      <PropertyMobileStickyBar
        priceText={priceLabel}
        actionLabel={flow.isUnavailable ? 'Ask Details' : flow.primaryLabel}
      />
    </Layout>
  )
}
