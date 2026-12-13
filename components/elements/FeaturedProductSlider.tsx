'use client'

import { useSiteSettings } from '@/components/common/SiteSettingsProvider'
import type { GadgetContent, GadgetExtraData } from '@/components/gadgets/types'
import { PRODUCT_FALLBACK_IMAGE } from '@/lib/brand-media'
import { formatProductPrice, getProductCardHighlights } from '@/lib/product-display'
import dynamic from 'next/dynamic'
import Link from 'next/link'

const Slider = dynamic(() => import('react-slick'), { ssr: false })

function PrevArrow({ onClick }: { className?: string; onClick?: () => void }) {
  return (
    <div className="testimonial-prev-arrow slick-arrow" onClick={onClick}>
      <button type="button" aria-label="Previous item">
        <i className="fa-solid fa-angle-left" />
      </button>
    </div>
  )
}

function NextArrow({ onClick }: { className?: string; onClick?: () => void }) {
  return (
    <div className="testimonial-next-arrow slick-arrow" onClick={onClick}>
      <button type="button" aria-label="Next item">
        <i className="fa-solid fa-angle-right" />
      </button>
    </div>
  )
}

export default function FeaturedProductSlider({
  sectionClassName,
  defaultBg,
  content,
  extraData,
}: {
  sectionClassName: string
  defaultBg: string
  content?: GadgetContent
  extraData?: GadgetExtraData
}) {
  const siteSettings = useSiteSettings()
  const currency = siteSettings.currencySign || '৳'
  const bgUrl = content?.backgroundImage || defaultBg
  const allProducts = extraData?.showcaseProperties ?? []
  const featuredProducts = allProducts.filter((item) => item.isFeatured)
  const products = (featuredProducts.length > 0 ? featuredProducts : allProducts).slice(0, 6)
  const eyebrow = content?.eyebrow || (featuredProducts.length > 0 ? 'Featured Picks' : 'What We Offer')
  const heading = content?.heading || (featuredProducts.length > 0 ? 'Featured Products & Services' : 'Latest Products & Services')

  const sliderSettings = {
    slidesToShow: 1,
    slidesToScroll: 1,
    arrows: products.length > 1,
    prevArrow: <PrevArrow />,
    nextArrow: <NextArrow />,
    autoplay: products.length > 1,
    autoplaySpeed: 4000,
    loop: products.length > 1,
    focusOnSelect: true,
    infinite: products.length > 1,
  }

  return (
    <div
      className={sectionClassName}
      style={
        bgUrl
          ? {
              backgroundImage: `url(${bgUrl})`,
              backgroundPosition: 'center',
              backgroundRepeat: 'no-repeat',
              backgroundSize: 'cover',
              backgroundAttachment: 'fixed',
            }
          : { backgroundColor: '#f8fafc' }
      }
    >
      <div className="container">
        <div className="row">
          <div className="col-lg-6 m-auto">
            <div className="item-header heading1 text-center space-margin60">
              <h5 data-aos="fade-left" data-aos-duration={800}>
                {eyebrow}
              </h5>
              <div className="space20" />
              <h2 className="text-anime-style-3">{heading}</h2>
            </div>
          </div>
        </div>
        <div className="row">
          <div className="items-images-area" data-aos="fade-up" data-aos-duration={1000}>
            {products.length === 0 ? (
              <div className="text-center py-5 bg-white rounded border">
                <p className="mb-3 text-muted">Explore our categories and services.</p>
                <Link href="/properties" className="theme-btn5">
                  View Catalog
                </Link>
              </div>
            ) : (
              <Slider {...sliderSettings} className="slider-content-area">
                {products.map((item, idx) => {
                  const href = item.slug ? `/properties/${item.slug}` : '/properties'
                  const imgSrc =
                    content?.images?.[idx] ||
                    item.coverImage ||
                    PRODUCT_FALLBACK_IMAGE
                  const categoryLabel =
                    item.category?.parent?.name ||
                    item.category?.name ||
                    item.statusLabel ||
                    'Featured'
                  const badge = item.badgeLabel || item.label || item.statusLabel || 'Available'
                  const highlights = getProductCardHighlights(item)
                  const priceLabel = formatProductPrice(item, currency)

                  return (
                    <div key={item.id}>
                      <div className="row">
                        <div className="col-lg-5">
                          <div className="img1 image-anime">
                            <img src={imgSrc} alt={item.title || heading} />
                          </div>
                        </div>
                        <div className="col-lg-7">
                          <div className="items-content-area">
                            <div className="category-list">
                              <ul>
                                <li>
                                  <Link href={href}>{categoryLabel}</Link>
                                </li>
                                <li>
                                  <Link href={href}>{badge}</Link>
                                </li>
                              </ul>
                            </div>
                            <div className="content-area">
                              <div className="space24" />
                              <Link href={href}>{item.title}</Link>
                              {item.summary && (
                                <p className="mt-2 mb-0 text-muted small">{item.summary}</p>
                              )}
                              <div className="space20" />
                              <p>
                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                                  <path d="M18.364 17.364L12 23.7279L5.63604 17.364C2.12132 13.8492 2.12132 8.15076 5.63604 4.63604C9.15076 1.12132 14.8492 1.12132 18.364 4.63604C21.8787 8.15076 21.8787 13.8492 18.364 17.364ZM12 15C14.2091 15 16 13.2091 16 11C16 8.79086 14.2091 7 12 7C9.79086 7 8 8.79086 8 11C8 13.2091 9.79086 15 12 15ZM12 13C10.8954 13 10 12.1046 10 11C10 9.89543 10.8954 9 12 9C13.1046 9 14 9.89543 14 11C14 12.1046 13.1046 13 12 13Z" />
                                </svg>{' '}
                                {[item.address, item.city].filter(Boolean).join(', ')}
                              </p>
                              <div className="space24" />
                              <ul>
                                {highlights.map((chip, cIdx) => (
                                  <li key={cIdx}>
                                    <Link href={href}>{chip}</Link>
                                  </li>
                                ))}
                              </ul>
                              <div className="space32" />
                              <div className="btn-area">
                                <div className="name-area">
                                  <div className="text">
                                    <Link href={href}>{siteSettings.siteName}</Link>
                                  </div>
                                </div>
                                <div className="space20 d-md-none d-block" />
                                <div className="btn-area">
                                  <Link href={href} className="nm-btn">
                                    {priceLabel}
                                  </Link>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </Slider>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
