import { InquiryStatus } from '@prisma/client'
import { NextRequest, NextResponse } from 'next/server'
import { requireAdminUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    await requireAdminUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const statusParam = new URL(request.url).searchParams.get('status')?.toUpperCase()
  const where =
    statusParam && statusParam !== 'ALL' && statusParam in InquiryStatus
      ? { status: statusParam as InquiryStatus }
      : {}

  const items = await prisma.inquiry.findMany({
    where,
    include: {
      property: { select: { id: true, title: true, slug: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 200,
  })

  return NextResponse.json({ items })
}
