import { NextRequest, NextResponse } from 'next/server'
import { requireAuthUser } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { propertyInclude, serializeProperty } from '@/lib/properties'

export async function GET() {
  let user
  try {
    user = await requireAuthUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const rows = await prisma.favorite.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: 'desc' },
    include: {
      property: {
        include: propertyInclude,
      },
    },
  })

  const published = rows.filter((r) => r.property && r.property.isPublished)
  return NextResponse.json({
    ids: published.map((r) => r.propertyId),
    items: published.map((r) => serializeProperty(r.property)),
  })
}

export async function POST(request: NextRequest) {
  let user
  try {
    user = await requireAuthUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const propertyId = typeof body.propertyId === 'string' ? body.propertyId.trim() : ''
    if (!propertyId) {
      return NextResponse.json({ error: 'Property ID is required.' }, { status: 400 })
    }

    const property = await prisma.property.findUnique({ where: { id: propertyId }, select: { id: true } })
    if (!property) {
      return NextResponse.json({ error: 'Property not found.' }, { status: 404 })
    }

    const existing = await prisma.favorite.findUnique({
      where: { userId_propertyId: { userId: user.id, propertyId } },
    })

    let saved = false
    if (existing) {
      await prisma.favorite.delete({ where: { id: existing.id } })
      saved = false
    } else {
      await prisma.favorite.create({ data: { userId: user.id, propertyId } })
      saved = true
    }

    const allFavs = await prisma.favorite.findMany({
      where: { userId: user.id },
      select: { propertyId: true },
    })

    return NextResponse.json({
      saved,
      ids: allFavs.map((f) => f.propertyId),
    })
  } catch (error) {
    console.error('Toggle favorite error:', error)
    return NextResponse.json({ error: 'Failed to update favorite.' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  let user
  try {
    user = await requireAuthUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const propertyId = new URL(request.url).searchParams.get('propertyId')?.trim()
  if (!propertyId) {
    return NextResponse.json({ error: 'Property ID is required.' }, { status: 400 })
  }

  await prisma.favorite.deleteMany({
    where: { userId: user.id, propertyId },
  })

  const allFavs = await prisma.favorite.findMany({
    where: { userId: user.id },
    select: { propertyId: true },
  })

  return NextResponse.json({
    saved: false,
    ids: allFavs.map((f) => f.propertyId),
  })
}
