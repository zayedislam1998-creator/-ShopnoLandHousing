import DynamicPageView from '@/components/gadgets/DynamicPageView'
import { PUBLIC_CATALOG_PAGE_SIZE } from '@/lib/properties'

export const dynamic = 'force-dynamic'

export default async function PropertiesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const params = await searchParams
  const pick = (k: string) => (typeof params[k] === 'string' ? params[k] : undefined)

  const page = Math.min(10000, Math.max(1, Number.parseInt(pick('page') ?? '', 10) || 1))

  return (
    <DynamicPageView
      pageSlug="properties"
      filters={{
        status: pick('status'),
        type: pick('type'),
        category: pick('category'),
        city: pick('city'),
        q: pick('q')?.slice(0, 120),
        offset: (page - 1) * PUBLIC_CATALOG_PAGE_SIZE,
      }}
    />
  )
}
