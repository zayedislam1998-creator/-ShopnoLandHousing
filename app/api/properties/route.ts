import { NextRequest, NextResponse } from 'next/server'
import { countCachedPublicProperties, getCachedPublicProperties } from '@/lib/properties'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const status = searchParams.get('status') ?? undefined
  const type = searchParams.get('type') ?? undefined
  const category = searchParams.get('category') ?? undefined
  const city = searchParams.get('city') ?? undefined
  const q = searchParams.get('q') ?? undefined
  const featured = searchParams.get('featured') === '1'
  const limitParam = searchParams.get('limit')
  const limit = Math.min(60, Math.max(1, Number.parseInt(limitParam ?? '', 10) || 24))
  const page = Math.min(10000, Math.max(1, Number.parseInt(searchParams.get('page') ?? '', 10) || 1))

  const filters = {
    status,
    type,
    category,
    city,
    q,
    featured,
    limit,
    offset: (page - 1) * limit,
  }

  const [items, total] = await Promise.all([
    getCachedPublicProperties(filters),
    countCachedPublicProperties(filters),
  ])

  return NextResponse.json(
    { items, total },
    { headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300' } },
  )
}
