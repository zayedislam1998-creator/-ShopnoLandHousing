import { BRAND_LOGO_URL } from '../lib/brand-media'
import { PrismaClient } from '@prisma/client'

import { DEFAULT_PAGE_SECTIONS } from '../lib/page-builder'

const prisma = new PrismaClient()

async function main() {
  // 1. Site Settings (Home 4 default)
  await prisma.siteSettings.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      logoUrl: BRAND_LOGO_URL,
      logoLightUrl: BRAND_LOGO_URL,
      faviconUrl: BRAND_LOGO_URL,
      siteName: 'Shopno Green City Ltd.',
      tagline: 'স্বপ্ন গ্রীন সিটি লিমিটেড — Real Estate, AAC Blocks, Hospitality, Hostel & Healthcare',
      phone: '01639-725217',
      email: 'shopnoland17@gmail.com',
      address: 'মমতা কমপ্লেক্স, ক্লাব রোড, টাঙ্গাইল',
      currencyCode: 'BDT',
      currencySign: '৳',
      headerStyle: 4,
      footerStyle: 4,
      contactConfig: {
        secondaryPhone: '',
        salesEmail: 'shopnoland17@gmail.com',
        websiteUrl: 'shopnolandhousing.com',
        googleMapUrl: 'https://maps.google.com/?q=Mamata+Complex,Club+Road,Tangail,Bangladesh',
        googleMapEmbedUrl:
          'https://maps.google.com/maps?q=Mamata+Complex,Club+Road,Tangail,Bangladesh&t=&z=13&ie=UTF8&iwloc=&output=embed',
      },
      socialLinks: {
        facebook: 'https://facebook.com',
        youtube: 'https://youtube.com',
        instagram: 'https://instagram.com',
        linkedin: 'https://linkedin.com',
      },
    },
  })

  // 3. Default Home 4 Page Gadgets
  const homeGadgets = [
    {
      gadgetKey: 'hero',
      title: 'Hero Banner',
      variant: 4,
      isActive: true,
      sortOrder: 1,
      content: {
        eyebrow: 'স্বপ্ন গ্রীন সিটি লিমিটেড | Shopno Green City Ltd.',
        heading: 'আস্থা, সততা ও স্বচ্ছতায় গড়া বহুমুখী ব্যবসায়িক ও আবাসন উদ্যোগ',
        subheading:
          'নির্মাণসামগ্রী (AAC ব্লক), আবাসিক জমি ও মডেল হাউজিং, হোটেল ও রেস্টুরেন্ট, ছাত্রাবাস এবং আধুনিক স্বাস্থ্যসেবা — এক ছাতার নিচে সব সেবা।',
        primaryCtaLabel: 'বিস্তারিত দেখুন',
        primaryCtaHref: '/properties',
      },
    },
    {
      gadgetKey: 'others',
      title: 'Highlights & Quick Features',
      variant: 4,
      isActive: true,
      sortOrder: 2,
      content: {
        heading: 'Why Choose Shopno Green City Ltd.',
      },
    },
    {
      gadgetKey: 'about',
      title: 'About Section',
      variant: 4,
      isActive: true,
      sortOrder: 3,
      content: {
        eyebrow: 'About Shopno Green City Ltd.',
        heading: 'স্বপ্ন গ্রীন সিটি লিমিটেড — আস্থা, সততা ও স্বচ্ছতায় গড়া বহুমুখী উদ্যোগ',
        description:
          'নির্মাণসামগ্রী (AAC ব্লক), আবাসিক জমি ও মডেল হাউজিং, হোটেল ও রেস্টুরেন্ট, নিরাপদ ছাত্রাবাস এবং স্বাস্থ্যসেবায় মানসম্মত ও স্বচ্ছ সেবা প্রদানে আমরা প্রতিশ্রুতিবদ্ধ।',
        primaryCtaLabel: 'বিস্তারিত জানুন',
        primaryCtaHref: '/about-us',
      },
    },
    {
      gadgetKey: 'properties',
      title: 'Featured Properties',
      variant: 4,
      isActive: true,
      sortOrder: 4,
      content: {
        eyebrow: 'Featured Listings',
        heading: 'Discover Properties For Sale & Rent',
        primaryCtaLabel: 'View All Properties',
        primaryCtaHref: '/sidebar-grid',
      },
    },
    {
      gadgetKey: 'project',
      title: 'Signature Projects',
      variant: 2,
      isActive: true,
      sortOrder: 5,
      content: {
        eyebrow: 'Ongoing Projects',
        heading: 'Featured Housing & Land Developments',
      },
    },
    {
      gadgetKey: 'items',
      title: 'Property Categories / Services',
      variant: 4,
      isActive: true,
      sortOrder: 6,
      content: {
        eyebrow: 'What We Offer',
        heading: 'Explore By Property Category',
      },
    },
    {
      gadgetKey: 'locations',
      title: 'Popular Locations',
      variant: 4,
      isActive: false,
      sortOrder: 7,
      content: {
        eyebrow: 'Top Locations',
        heading: 'Properties Across Prime Areas',
      },
    },
    {
      gadgetKey: 'testimonial',
      title: 'Client Testimonials',
      variant: 4,
      isActive: true,
      sortOrder: 8,
      content: {
        eyebrow: 'Client Feedback',
        heading: 'What Our Homeowners & Investors Say',
      },
    },
    {
      gadgetKey: 'team',
      title: 'Our Agents & Team',
      variant: 3,
      isActive: true,
      sortOrder: 9,
      content: {
        eyebrow: 'Meet Our Experts',
        heading: 'Dedicated Real Estate Advisors',
      },
    },
    {
      gadgetKey: 'blog',
      title: 'Latest News & Guides',
      variant: 1,
      isActive: false,
      sortOrder: 10,
      content: {
        eyebrow: 'Market Insights',
        heading: 'Latest Real Estate News & Tips',
      },
    },
    {
      gadgetKey: 'cta',
      title: 'Call To Action',
      variant: 4,
      isActive: true,
      sortOrder: 11,
      content: {
        heading: 'Ready To Buy, Sell Or Rent Property?',
        subheading: 'Talk to our property specialists today for a free consultation.',
        primaryCtaLabel: 'Contact Us Now',
        primaryCtaHref: '/contact',
      },
    },
  ]

  for (const gadget of homeGadgets) {
    await prisma.pageGadget.upsert({
      where: {
        pageSlug_gadgetKey: {
          pageSlug: 'home',
          gadgetKey: gadget.gadgetKey,
        },
      },
      update: {},
      create: {
        pageSlug: 'home',
        ...gadget,
      },
    })
  }

  for (const [pageSlug, defaults] of Object.entries(DEFAULT_PAGE_SECTIONS)) {
    if (pageSlug === 'home' || await prisma.pageGadget.count({ where: { pageSlug } })) continue
    await prisma.pageGadget.createMany({
      data: defaults.map(section => ({ ...section, pageSlug, content: section.content as object })),
      skipDuplicates: true,
    })
  }

  console.log('Site configuration ready. Existing catalog and media preserved.')
}

main()
  .catch((e) => {
    console.error('Seed failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
