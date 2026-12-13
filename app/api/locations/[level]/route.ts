import { prisma } from '@/lib/prisma'

const fields = { id: true, name: true, nameBn: true } as const
const options = { select: fields, orderBy: { name: 'asc' } } as const

export async function GET(request: Request, { params }: { params: Promise<{ level: string }> }) {
  const { level } = await params
  const query = new URL(request.url).searchParams
  const divisionId = query.get('divisionId')
  const districtId = query.get('districtId')
  let items
  if (level === 'divisions') {
    items = await prisma.registrationDivision.findMany(options)
  } else if (level === 'districts' && divisionId) {
    items = await prisma.registrationDistrict.findMany({ ...options, where: { divisionId } })
  } else if (level === 'thanas' && districtId) {
    items = await prisma.registrationThana.findMany({
      ...options, where: { districtId }, select: { ...fields, kind: true },
    })
  } else {
    return Response.json({ error: 'Invalid location or missing parent.' }, { status: 400 })
  }
  return Response.json({ items }, { headers: { 'Cache-Control': 'public, max-age=3600' } })
}
