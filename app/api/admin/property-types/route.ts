import { requireAdminUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { NextRequest, NextResponse } from 'next/server'

function toSlug(val: string): string {
  return val
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

export async function GET() {
  try {
    await requireAdminUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const items = await prisma.propertyTypeConfig.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
  })

  return NextResponse.json({ items })
}

export async function POST(request: NextRequest) {
  try {
    await requireAdminUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const name = typeof body.name === 'string' ? body.name.trim() : ''
    if (!name) {
      return NextResponse.json({ error: 'Type name is required' }, { status: 400 })
    }

    const baseSlug = toSlug(body.slug || name) || `type-${Date.now()}`
    let slug = baseSlug
    let counter = 1
    while (await prisma.propertyTypeConfig.findUnique({ where: { slug } })) {
      slug = `${baseSlug}-${counter++}`
    }

    const created = await prisma.propertyTypeConfig.create({
      data: {
        name,
        slug,
        icon: typeof body.icon === 'string' ? body.icon.trim() || null : null,
      },
    })

    return NextResponse.json({ item: created }, { status: 201 })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to create type' },
      { status: 500 },
    )
  }
}
