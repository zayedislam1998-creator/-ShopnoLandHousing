import GadgetRenderer from '@/components/gadgets/GadgetRenderer'
import Layout from '@/components/layout/Layout'
import { loadPageRenderData } from '@/lib/page-builder'
import type { PublicPropertyFilters } from '@/lib/properties'

export default async function DynamicPageView({
  pageSlug,
  filters,
}: {
  pageSlug: string
  filters?: PublicPropertyFilters
}) {
  const { settings, gadgets, extraData } = await loadPageRenderData(pageSlug, filters)

  return (
    <Layout headerStyle={settings.headerStyle} footerStyle={settings.footerStyle}>
      {gadgets.length === 0 ? (
        <div className="container py-5 text-center my-5">
          <h3>No Active Sections Configured</h3>
          <p className="text-muted">
            Enable or add sections for &quot;{pageSlug}&quot; inside Theme &amp; Page Builder.
          </p>
        </div>
      ) : (
        gadgets.map((gadget) => (
          <GadgetRenderer key={gadget.id} gadget={gadget} extraData={extraData} />
        ))
      )}
    </Layout>
  )
}
