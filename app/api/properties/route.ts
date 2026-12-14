import { NextRequest, NextResponse } from 'next/server'
import { getPublicProperties } from '@/lib/properties'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const status = searchParams.get('status') ?? undefined
  const type = searchParams.get('type') ?? undefined
  const city = searchParams.get('city') ?? undefined
  const q = searchParams.get('q') ?? undefined
  const featured = searchParams.get('featured') === '1'
  const limitParam = searchParams.get('limit')
  const limit = Math.min(60, Math.max(1, Number.parseInt(limitParam ?? '', 10) || 24))

  const items = await getPublicProperties({
    status,
    type,
    city,
    q,
    featured,
    limit,
    offset: (Math.min(10000, Math.max(1, Number.parseInt(searchParams.get('page') ?? '', 10) || 1)) - 1) * limit,
  })

  return NextResponse.json({ items, total: items.length }, { headers: { 'Cache-Control': 'no-store' } })
}
