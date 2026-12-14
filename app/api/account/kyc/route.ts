import { randomUUID } from 'node:crypto'
import { NotificationCategory, Prisma } from '@prisma/client'
import { getCurrentUser } from '@/lib/auth'
import { getKycEncryptionKey, KycInputError, kycJson, kycSummary, kycSummarySelect, readKycSubmission, requireKycRequest, sealKycData } from '@/lib/kyc'
import { isKycApplicant, KYC_DISCLOSURE_VERSION } from '@/lib/kyc-shared'
import { notifyAdmins, notifyUser } from '@/lib/notifications'
import { prisma } from '@/lib/prisma'

const conflict = 'Your verification status changed. Reload your profile before submitting again.'

export async function GET() {
  const user = await getCurrentUser()
  if (!user) return kycJson({ error: 'Sign in to see your verification status.' }, 401)
  if (!isKycApplicant(user.role)) return kycJson({ error: 'Verification is for customer and vendor accounts.' }, 403)
  const application = await prisma.kycApplication.findUnique({ where: { userId: user.id }, select: kycSummarySelect })
  return kycJson({ application: kycSummary(application), acceptingSubmissions: Boolean(await getKycEncryptionKey()) })
}

export async function POST(request: Request) {
  const user = await getCurrentUser()
  if (!user) return kycJson({ error: 'Sign in to submit your verification.' }, 401)
  if (!isKycApplicant(user.role)) return kycJson({ error: 'Verification is for customer and vendor accounts.' }, 403)

  try {
    requireKycRequest(request)
    const key = await getKycEncryptionKey()
    if (!key) return kycJson({ error: 'Identity verification is temporarily unavailable.' }, 503)

    const existing = await prisma.kycApplication.findUnique({
      where: { userId: user.id }, select: { id: true, status: true, revision: true },
    })
    if (existing && existing.status !== 'CHANGES_REQUESTED') return kycJson({ error: conflict }, 409)
    const { identity, front, back, revision } = await readKycSubmission(request)
    if (revision !== (existing?.revision ?? 0)) return kycJson({ error: conflict }, 409)

    const id = existing?.id ?? randomUUID()
    const scope = `${id}:${revision + 1}`
    const data = {
      identity: sealKycData(Buffer.from(JSON.stringify(identity)), key, `${scope}:identity`),
      nidFront: sealKycData(front.bytes, key, `${scope}:front`),
      nidFrontMime: front.mime,
      nidBack: sealKycData(back.bytes, key, `${scope}:back`),
      nidBackMime: back.mime,
      revision: revision + 1,
      status: 'PENDING' as const,
      disclosureVersion: KYC_DISCLOSURE_VERSION,
      submittedAt: new Date(),
    }
    if (existing) {
      const updated = await prisma.kycApplication.updateMany({
        where: { id, userId: user.id, revision, status: 'CHANGES_REQUESTED' }, data,
      })
      if (updated.count !== 1) return kycJson({ error: conflict }, 409)
    } else {
      await prisma.kycApplication.create({ data: { ...data, id, userId: user.id }, select: { id: true } })
    }
    const applicantName = user.name?.trim() || user.email
    await Promise.all([
      notifyUser(user.id, {
        actorId: user.id,
        category: NotificationCategory.KYC,
        eventKey: `member-kyc:${id}:${data.revision}`,
        title: `KYC Submission #${data.revision} Received`,
        message: 'Your identity verification documents are under review.',
        href: '/account?tab=profile',
        entityType: 'KycApplication',
        entityId: id,
      }),
      notifyAdmins({
        actorId: user.id,
        category: NotificationCategory.KYC,
        eventKey: `kyc:${id}:${data.revision}`,
        title: 'Identity verification pending',
        message: `${applicantName} · Submission #${data.revision} awaiting verification review`,
        href: `/admin/kyc/${encodeURIComponent(id)}`,
        entityType: 'KycApplication',
        entityId: id,
      }),
    ])

    return kycJson({ application: { status: data.status, revision: data.revision, submittedAt: data.submittedAt.toISOString(), reviewedAt: null, reason: null } }, 201)
  } catch (error) {
    if (error instanceof KycInputError) return kycJson({ error: error.message }, error.status)
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') return kycJson({ error: conflict }, 409)
    console.error('KYC submission could not be saved.')
    return kycJson({ error: 'We could not save your verification. Please try again.' }, 500)
  }
}
