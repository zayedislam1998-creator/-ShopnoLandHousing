import GadgetRenderer from '@/components/gadgets/GadgetRenderer'
import Layout from '@/components/layout/Layout'
import { loadPageRenderData } from '@/lib/page-builder'

export const dynamic = 'force-dynamic'

export default async function Home() {
  const { settings, gadgets, extraData } = await loadPageRenderData('home')
  const headerStyle = settings.headerStyle ?? 4
  const footerStyle = settings.footerStyle ?? 4

  return (
    <Layout headerStyle={headerStyle} footerStyle={footerStyle}>
      {gadgets.map((gadget) => (
        <GadgetRenderer key={gadget.id} gadget={gadget} extraData={extraData} />
      ))}
    </Layout>
  )
}
