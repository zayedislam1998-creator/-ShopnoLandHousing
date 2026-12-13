import DynamicPageView from '@/components/gadgets/DynamicPageView'

export const dynamic = 'force-dynamic'

export default function BlogPage() {
  return <DynamicPageView pageSlug="blog" />
}
