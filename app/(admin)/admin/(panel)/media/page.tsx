import PageTitle from '@admin/components/PageTitle'
import type { Metadata } from 'next'
import MediaManagerClient from './components/MediaManagerClient'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'File Manager',
}

export default function MediaManagerPage() {
  return (
    <>
      <PageTitle title="File Manager & Photo Gallery" subName="Media" />
      <MediaManagerClient />
    </>
  )
}
