import { requirePanelUser } from '@/lib/panel-user'
import { prisma } from '@/lib/prisma'
import PageTitle from '@admin/components/PageTitle'
import type { Metadata } from 'next'
import AgentsClient from './components/AgentsClient'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Team & Agents' }

export default async function AgentsListPage() {
  await requirePanelUser()
  const items = await prisma.teamMember.findMany({
    select: { id: true, name: true, designation: true, phone: true, email: true, photoUrl: true, experience: true, isActive: true, sortOrder: true, _count: { select: { properties: true } } },
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
  })
  return (
    <>
      <PageTitle title="Agents & Team Members" subName="Team" />
      <AgentsClient items={items} />
    </>
  )
}
