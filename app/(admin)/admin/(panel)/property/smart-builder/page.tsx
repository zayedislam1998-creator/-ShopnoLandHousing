import PageTitle from '@admin/components/PageTitle'
import type { Metadata } from 'next'
import SmartBuilderClient from './components/SmartBuilderClient'

export const metadata: Metadata = { title: 'Smart Builder — Properties & Products' }

export default function SmartBuilderPage() {
  return (
    <>
      <PageTitle title="Smart Builder" subName="Properties" />
      <SmartBuilderClient />
    </>
  )
}
