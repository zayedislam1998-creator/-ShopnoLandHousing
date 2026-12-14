import { Prisma } from '@prisma/client'
import { NextRequest, NextResponse } from 'next/server'
import { parseJsonObject } from '@/lib/api-utils'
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
    where: { userId: user.id, property: { isPublished: true } },
    orderBy: { createdAt: 'desc' },
    take: 100,
    include: {
      property: {
        include: propertyInclude,
      },
    },
  })

  return NextResponse.json({
    ids: rows.map((r) => r.propertyId),
    items: rows.map((r) => serializeProperty(r.property)),
  })
}

export async function POST(request: NextRequest) {
  let user
  try {
    user = await requireAuthUser()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const parsed = await parseJsonObject(request)
  if (!parsed.ok) return parsed.response
  const body = parsed.data

  try {
    const propertyId = typeof body.propertyId === 'string' ? body.propertyId.trim() : ''
    if (!propertyId) {
      return NextResponse.json({ error: 'Property ID is required.' }, { status: 400 })
    }

    const property = await prisma.property.findFirst({
      where: { id: propertyId, isPublished: true },
      include: propertyInclude,
    })
    if (!property) {
      return NextResponse.json({ error: 'Property not found.' }, { status: 404 })
    }

    const removed = await prisma.favorite.deleteMany({
      where: { userId: user.id, propertyId },
    })

    let saved = false
    if (removed.count === 0) {
      try {
        await prisma.favorite.create({ data: { userId: user.id, propertyId } })
      } catch (err) {
        if (!(err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002')) {
          throw err
        }
      }
      saved = true
    }

    const allFavs = await prisma.favorite.findMany({
      where: { userId: user.id },
      select: { propertyId: true },
    })

    return NextResponse.json({
      saved,
      ids: allFavs.map((f) => f.propertyId),
      ...(saved ? { item: serializeProperty(property) } : {}),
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
