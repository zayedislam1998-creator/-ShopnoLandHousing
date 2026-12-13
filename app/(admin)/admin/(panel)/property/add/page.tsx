import PageTitle from '@admin/components/PageTitle'
import type { Metadata } from 'next'
import { Suspense } from 'react'
import PropertyFormClient from './components/PropertyFormClient'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = { title: 'Add / Edit Property' }

export default function PropertyAddPage() {
  return (
    <>
      <PageTitle title="Add / Edit Property" subName="Properties" />
      <Suspense>
        <PropertyFormClient />
      </Suspense>
    </>
  )
}
