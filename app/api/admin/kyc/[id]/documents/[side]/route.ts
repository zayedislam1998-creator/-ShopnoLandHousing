import { requireOperationsAdmin } from '@/lib/auth'
import { getKycEncryptionKey, kycJson, openKycData } from '@/lib/kyc'
import { prisma } from '@/lib/prisma'

export async function GET(request: Request, { params }: RouteContext<'/api/admin/kyc/[id]/documents/[side]'>) {
  try {
    await requireOperationsAdmin()
  } catch {
    return kycJson({ error: 'Administrator access required.' }, 403)
  }

  const { id, side } = await params
  const rawRevision = new URL(request.url).searchParams.get('revision')
  const revision = Number(rawRevision)
  if ((side !== 'front' && side !== 'back') || !rawRevision || !/^\d{1,9}$/.test(rawRevision) || revision < 1) {
    return kycJson({ error: 'Document not found.' }, 404)
  }
  const key = await getKycEncryptionKey()
  if (!key) return kycJson({ error: 'Verification documents are unavailable.' }, 503)

  const row = await prisma.kycApplication.findUnique({
    where: { id, revision },
    select: { nidFront: side === 'front', nidBack: side === 'back', nidFrontMime: side === 'front', nidBackMime: side === 'back' },
  })
  const sealed = side === 'front' ? row?.nidFront : row?.nidBack
  const mime = side === 'front' ? row?.nidFrontMime : row?.nidBackMime
  if (!sealed || (mime !== 'image/jpeg' && mime !== 'image/png')) return kycJson({ error: 'Document not found.' }, 404)

  try {
    const image = openKycData(sealed, key, `${id}:${revision}:${side}`)
    return new Response(new Uint8Array(image), {
      headers: {
        'Content-Type': mime,
        'Content-Disposition': `inline; filename="nid-${side}.${mime === 'image/png' ? 'png' : 'jpg'}"`,
        'Cache-Control': 'private, no-store',
        'Content-Security-Policy': 'sandbox',
        'Cross-Origin-Resource-Policy': 'same-origin',
        'X-Content-Type-Options': 'nosniff',
        'X-Robots-Tag': 'noindex',
      },
    })
  } catch {
    console.error('KYC document could not be decrypted.')
    return kycJson({ error: 'Verification document is unavailable.' }, 503)
  }
}
