import { BRAND_BANNER_1, BRAND_BANNER_2, BRAND_BANNER_3, BRAND_LOGO_URL } from './brand-media'
import { DEFAULT_NAVIGATION_CONFIG, type NavigationConfig } from './menus'
import { defaultHeaderLogo, type HeaderLogo } from './header-logo'

export type ContactConfig = {
  secondaryPhone?: string
  salesEmail?: string
  websiteUrl?: string
  googleMapUrl?: string
  googleMapEmbedUrl?: string
}

export type AboutConfig = {
  eyebrow?: string
  heading?: string
  description?: string
  mission?: string
  vision?: string
  primaryImage?: string
  secondaryImage?: string
  stat1Value?: string
  stat1Label?: string
  stat2Value?: string
  stat2Label?: string
  stat3Value?: string
  stat3Label?: string
}

export type SocialLinksConfig = {
  facebook?: string
  youtube?: string
  instagram?: string
  linkedin?: string
}

export type SeoMetaConfig = {
  title?: string
  description?: string
  ogImage?: string
}

export type PublicSiteSettings = {
  headerLogo: HeaderLogo
  siteName: string
  tagline: string
  logoUrl: string
  logoLightUrl: string
  faviconUrl: string
  phone: string
  email: string
  address: string
  currencyCode: string
  currencySign: string
  headerStyle: number
  footerStyle: number
  footerText: string
  contactConfig: ContactConfig
  aboutConfig: AboutConfig
  socialLinks: SocialLinksConfig
  seoMeta: SeoMetaConfig
  navigation: NavigationConfig
}

export const DEFAULT_SITE_SETTINGS: PublicSiteSettings = {
  headerLogo: defaultHeaderLogo,
  siteName: 'Shopno Green City Ltd.',
  tagline: 'স্বপ্ন গ্রীন সিটি লিমিটেড — Real Estate, AAC Blocks, Hospitality, Hostel & Healthcare',
  logoUrl: BRAND_LOGO_URL,
  logoLightUrl: BRAND_LOGO_URL,
  faviconUrl: BRAND_LOGO_URL,
  phone: '01639-725217',
  email: 'shopnoland17@gmail.com',
  address: 'মমতা কমপ্লেক্স, ক্লাব রোড, টাঙ্গাইল',
  currencyCode: 'BDT',
  currencySign: '৳',
  headerStyle: 4,
  footerStyle: 4,
  footerText:
    'স্বপ্ন গ্রীন সিটি লিমিটেড (Shopno Green City Ltd.) — টাঙ্গাইলভিত্তিক একটি আস্থাভাজন বহুমুখী ব্যবসায়িক উদ্যোগ: নির্মাণসামগ্রী (AAC ব্লক), রিয়েল এস্টেট ও হাউজিং, হোটেল ও রেস্টুরেন্ট, ছাত্রাবাস এবং স্বাস্থ্যসেবা।',
  contactConfig: {
    secondaryPhone: '',
    salesEmail: 'shopnoland17@gmail.com',
    websiteUrl: 'shopnolandhousing.com',
    googleMapUrl: 'https://maps.google.com/?q=Mamata+Complex,Club+Road,Tangail,Bangladesh',
    googleMapEmbedUrl:
      'https://maps.google.com/maps?q=Mamata+Complex,Club+Road,Tangail,Bangladesh&t=&z=13&ie=UTF8&iwloc=&output=embed',
  },
  aboutConfig: {
    eyebrow: 'About Shopno Green City Ltd.',
    heading: 'স্বপ্ন গ্রীন সিটি লিমিটেড — আস্থা, সততা ও স্বচ্ছতায় গড়া বহুমুখী উদ্যোগ',
    description:
      'স্বপ্ন গ্রীন সিটি লিমিটেড (Shopno Green City Ltd.) একটি আস্থা, সততা ও স্বচ্ছতার ভিত্তিতে পরিচালিত বহুমুখী ব্যবসায়িক ও আবাসন উদ্যোগ। নির্মাণসামগ্রী (AAC ব্লক), আবাসিক জমি ও মডেল হাউজিং, হোটেল ও রেস্টুরেন্ট, নিরাপদ ছাত্রাবাস এবং আধুনিক স্বাস্থ্যসেবা ও ডায়াগনস্টিক সেন্টারের মাধ্যমে মানসম্মত সেবা প্রদান আমাদের মূল লক্ষ্য।',
    mission:
      'নির্মাণসামগ্রী, আবাসন, আতিথেয়তা, শিক্ষার্থী আবাসন ও স্বাস্থ্যসেবায় স্বচ্ছ লেনদেন, ন্যায্য মূল্য এবং মানসম্মত সেবা নিশ্চিত করা।',
    vision:
      'টাঙ্গাইলসহ সারাদেশে একটি নির্ভরযোগ্য, পরিকল্পিত ও টেকসই বহুমুখী ব্যবসায়িক ও আবাসন প্রতিষ্ঠান হিসেবে আস্থার শীর্ষে থাকা।',
    primaryImage: BRAND_BANNER_2,
    secondaryImage: BRAND_BANNER_3,
    stat1Value: '',
    stat1Label: 'Business Categories',
    stat2Value: '',
    stat2Label: 'Products & Services',
    stat3Value: '',
    stat3Label: 'Shareholder Benefits',
  },
  socialLinks: {
    facebook: 'https://facebook.com',
    youtube: 'https://youtube.com',
    instagram: 'https://instagram.com',
    linkedin: 'https://linkedin.com',
  },
  seoMeta: {
    title: 'Shopno Green City Ltd. | স্বপ্ন গ্রীন সিটি লিমিটেড — Multi-Business Enterprise',
    description:
      'স্বপ্ন গ্রীন সিটি লিমিটেড (Shopno Green City Ltd.) — AAC ব্লক নির্মাণসামগ্রী, আবাসিক জমি ও মডেল হাউজিং, হোটেল ও রেস্টুরেন্ট, ছাত্রাবাস এবং ক্লিনিক ও ডায়াগনস্টিক সেবা।',
    ogImage: BRAND_BANNER_1,
  },
  navigation: DEFAULT_NAVIGATION_CONFIG,
}

export function getSiteIcon(settings: Pick<PublicSiteSettings, 'faviconUrl' | 'logoUrl' | 'logoLightUrl'>): string {
  return settings.faviconUrl || settings.logoUrl || settings.logoLightUrl
}

export function resolveAboutStats(
  about: AboutConfig | undefined,
  categoriesCount?: number,
  productCount?: number,
) {
  const stat1Label = about?.stat1Label || DEFAULT_SITE_SETTINGS.aboutConfig.stat1Label || 'Business Categories'
  const stat2Label = about?.stat2Label || DEFAULT_SITE_SETTINGS.aboutConfig.stat2Label || 'Products & Services'
  const stat3Label = about?.stat3Label || DEFAULT_SITE_SETTINGS.aboutConfig.stat3Label || 'Shareholder Benefits'
  const stat1Value =
    stat1Label === 'Business Categories'
      ? String(categoriesCount ?? (about?.stat1Value || 0))
      : about?.stat1Value || '-'
  const stat2Value =
    stat2Label === 'Products & Services'
      ? String(productCount ?? (about?.stat2Value || 0))
      : about?.stat2Value || '-'
  const stat3Value = about?.stat3Value || '-'
  return { stat1Label, stat1Value, stat2Label, stat2Value, stat3Label, stat3Value }
}
