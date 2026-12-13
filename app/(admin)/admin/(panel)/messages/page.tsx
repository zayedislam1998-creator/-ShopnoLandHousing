import PageTitle from '@admin/components/PageTitle'
import type { Metadata } from 'next'
import { requirePanelUser } from '@/lib/panel-user'
import { prisma } from '@/lib/prisma'
import InquiriesClient from './components/InquiriesClient'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = { title: 'Inquiries & Messages' }

export default async function MessagesPage() {
  await requirePanelUser()
  const rows = await prisma.inquiry.findMany({
    include: {
      property: { select: { id: true, title: true, slug: true } },
    },
    orderBy: { createdAt: 'desc' },
  })
  const items = rows.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() }))

  return (
    <>
      <PageTitle title="Inquiries & Customer Messages" subName="Leads" />
      <InquiriesClient initialItems={items} />
    </>
  )
}
