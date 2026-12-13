import PageTitle from '@admin/components/PageTitle'
import type { Metadata } from 'next'
import GadgetBuilderClient from './components/GadgetBuilderClient'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Theme & Page Builder',
}

export default function GadgetBuilderPage() {
  return (
    <>
      <PageTitle title="Theme & Page Builder" subName="Builder" />
      <GadgetBuilderClient />
    </>
  )
}
