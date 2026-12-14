import { NextResponse } from 'next/server'
import { requireAuthUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET() {
  let user
  try {
    user = await requireAuthUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const owner = await prisma.user.findUnique({
    where: { id: user.id },
    select: { createdAt: true, isActive: true },
  })
  if (!owner?.isActive) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const rows = await prisma.inquiry.findMany({
    where: {
      userId: user.id,
      // Ignore legacy links made by unverified email matching during registration.
      createdAt: { gte: owner.createdAt },
    },
    include: {
      property: {
        select: {
          id: true,
          slug: true,
          title: true,
          city: true,
          priceMin: true,
          status: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
  })

  return NextResponse.json({
    items: rows.map((row) => ({
      id: row.id,
      subject: row.subject,
      message: row.message,
      phone: row.phone,
      email: row.email,
      status: row.status,
      property: row.property,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    })),
  })
}
