import type { ComponentType } from 'react'
import About1 from '@/components/sections/About1'
import About2 from '@/components/sections/About2'
import About3 from '@/components/sections/About3'
import About4 from '@/components/sections/About4'
import Blog from '@/components/sections/Blog'
import Cta1 from '@/components/sections/Cta1'
import Cta2 from '@/components/sections/Cta2'
import Cta3 from '@/components/sections/Cta3'
import Cta4 from '@/components/sections/Cta4'
import Hero1 from '@/components/sections/Hero1'
import Hero2 from '@/components/sections/Hero2'
import Hero3 from '@/components/sections/Hero3'
import Hero4 from '@/components/sections/Hero4'
import Items1 from '@/components/sections/Items1'
import Items2 from '@/components/sections/Items2'
import Items3 from '@/components/sections/Items3'
import Items4 from '@/components/sections/Items4'
import Others1 from '@/components/sections/Others1'
import Others2 from '@/components/sections/Others2'
import Others3 from '@/components/sections/Others3'
import Others4 from '@/components/sections/Others4'
import Project1 from '@/components/sections/Project1'
import Project2 from '@/components/sections/Project2'
import Properties1 from '@/components/sections/Properties1'
import Properties2 from '@/components/sections/Properties2'
import Properties3 from '@/components/sections/Properties3'
import Properties4 from '@/components/sections/Properties4'
import PropertyLocation1 from '@/components/sections/PropertyLocation1'
import PropertyLocation2 from '@/components/sections/PropertyLocation2'
import PropertyLocation3 from '@/components/sections/PropertyLocation3'
import PropertyLocation4 from '@/components/sections/PropertyLocation4'
import Team1 from '@/components/sections/Team1'
import Team2 from '@/components/sections/Team2'
import Team3 from '@/components/sections/Team3'
import Testimonial1 from '@/components/sections/Testimonial1'
import Testimonial2 from '@/components/sections/Testimonial2'
import Testimonial3 from '@/components/sections/Testimonial3'
import Testimonial4 from '@/components/sections/Testimonial4'
import Work from '@/components/sections/Work'
import AboutStorySection from '@/components/sections/page/AboutStorySection'
import BlogListSection from '@/components/sections/page/BlogListSection'
import ContactSection from '@/components/sections/page/ContactSection'
import FaqSection from '@/components/sections/page/FaqSection'
import PageBannerSection from '@/components/sections/page/PageBannerSection'
import PropertyCatalogSection from '@/components/sections/page/PropertyCatalogSection'
import ReviewsSection from '@/components/sections/page/ReviewsSection'
import ServicesGridSection from '@/components/sections/page/ServicesGridSection'
import { baseGadgetKey, type GadgetContent, type GadgetExtraData, type PageGadgetRecord } from './types'

type SectionComponent = ComponentType<{
  content?: GadgetContent
  extraData?: GadgetExtraData
  variant?: number
}>

const GADGET_REGISTRY: Record<string, Record<number, SectionComponent>> = {
  'page-banner': { 1: PageBannerSection },
  hero: { 1: Hero1, 2: Hero2, 3: Hero3, 4: Hero4 },
  others: { 1: Others1, 2: Others2, 3: Others3, 4: Others4 },
  about: { 1: About1, 2: About2, 3: About3, 4: About4 },
  'about-story': { 1: AboutStorySection },
  properties: { 1: Properties1, 2: Properties2, 3: Properties3, 4: Properties4 },
  'property-catalog': {
    1: PropertyCatalogSection,
    2: PropertyCatalogSection,
    3: PropertyCatalogSection,
    4: PropertyCatalogSection,
  },
  project: { 1: Project1, 2: Project2 },
  items: { 1: Items1, 2: Items2, 3: Items3, 4: Items4 },
  work: { 1: Work },
  'services-grid': { 1: ServicesGridSection },
  locations: {
    1: PropertyLocation1,
    2: PropertyLocation2,
    3: PropertyLocation3,
    4: PropertyLocation4,
  },
  testimonial: {
    1: Testimonial1,
    2: Testimonial2,
    3: Testimonial3,
    4: Testimonial4,
  },
  'reviews-section': { 1: ReviewsSection },
  team: { 1: Team1, 2: Team2, 3: Team3 },
  blog: { 1: Blog },
  'blog-list': { 1: BlogListSection, 2: BlogListSection },
  'contact-section': { 1: ContactSection },
  'faq-section': { 1: FaqSection },
  cta: { 1: Cta1, 2: Cta2, 3: Cta3, 4: Cta4 },
}

export default function GadgetRenderer({
  gadget,
  extraData,
}: {
  gadget: PageGadgetRecord
  extraData?: GadgetExtraData
}) {
  const baseKey = baseGadgetKey(gadget.gadgetKey)
  const variants = GADGET_REGISTRY[baseKey]
  if (!variants) return null

  const SelectedComponent = variants[gadget.variant] ?? variants[4] ?? Object.values(variants)[0]
  if (!SelectedComponent) return null

  return (
    <SelectedComponent
      content={gadget.content}
      extraData={extraData}
      variant={gadget.variant}
    />
  )
}
