import PageTitle from '@admin/components/PageTitle'
import type { Metadata } from 'next'
import { Suspense } from 'react'
import AgentFormClient from './components/AgentFormClient'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Add / Edit Team Member' }

export default function AgentAddPage() {
  return (
    <>
      <PageTitle title="Add / Edit Team Member" subName="Team" />
      <Suspense>
        <AgentFormClient />
      </Suspense>
    </>
  )
}
