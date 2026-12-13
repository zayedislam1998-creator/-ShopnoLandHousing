import { requirePanelUser } from '@/lib/panel-user'
import { prisma } from '@/lib/prisma'
import PageTitle from '@admin/components/PageTitle'
import type { Metadata } from 'next'
import PostsClient from './components/PostsClient'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Blog & News' }

export default async function PostsPage() {
  await requirePanelUser()
  const rows = await prisma.blogPost.findMany({
    select: { id: true, slug: true, title: true, category: true, coverImageUrl: true, isPublished: true, createdAt: true },
    orderBy: { createdAt: 'desc' },
  })
  const items = rows.map(row => ({ ...row, createdAt: row.createdAt.toISOString() }))
  return (
    <>
      <PageTitle title="Blog & News Management" subName="Blog" />
      <PostsClient items={items} />
    </>
  )
}
