import PageTitle from '@admin/components/PageTitle'
import type { Metadata } from 'next'
import { Suspense } from 'react'
import PostFormClient from './components/PostFormClient'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Create / Edit Post' }

export default function PostCreatePage() {
  return (
    <>
      <PageTitle title="Create / Edit Blog Post" subName="Blog" />
      <Suspense>
        <PostFormClient />
      </Suspense>
    </>
  )
}
