import { NotificationCategory } from '@prisma/client'
import { revalidatePath } from 'next/cache'
import { requireOperationsAdmin } from '@/lib/auth'
import { getKycEncryptionKey, KycInputError, kycJson, requireKycRequest } from '@/lib/kyc'
import { notifyUser } from '@/lib/notifications'
import { prisma } from '@/lib/prisma'

export async function PATCH(request: Request, { params }: RouteContext<'/api/admin/kyc/[id]'>) {
  let reviewer
  try {
    reviewer = await requireOperationsAdmin()
  } catch {
    return kycJson({ error: 'Administrator access required.' }, 403)
  }

  try {
    requireKycRequest(request)
    const { id } = await params
    const data = await request.json().catch(() => null)
    const status = data?.status
    const revision = data?.revision
    const reason = typeof data?.reason === 'string' ? data.reason.trim() : ''
    if ((status !== 'APPROVED' && status !== 'CHANGES_REQUESTED') || !Number.isInteger(revision) || revision < 1) {
      return kycJson({ error: 'Select a valid review decision.' }, 400)
    }
    if (status === 'APPROVED' && data.confirmed !== true) return kycJson({ error: 'Confirm that you checked the NID and identity details.' }, 400)
    if (status === 'APPROVED' && !(await getKycEncryptionKey())) return kycJson({ error: 'Verification documents are unavailable.' }, 503)
    if (status === 'CHANGES_REQUESTED' && (reason.length < 5 || reason.length > 400)) {
      return kycJson({ error: 'Enter a reason of 5 to 400 characters for the applicant.' }, 400)
    }

    const reviewed = await prisma.$transaction(async (tx) => {
      const result = await tx.kycApplication.updateMany({
        where: { id, status: 'PENDING', revision, user: { isActive: true, role: { in: ['CUSTOMER', 'VENDOR'] } } }, data: { status },
      })
      if (result.count !== 1) return false
      await tx.kycReview.create({ data: {
        applicationId: id, revision, decision: status, reviewerId: reviewer.id,
        reason: status === 'CHANGES_REQUESTED' ? reason : null,
      } })
      return true
    })
    if (!reviewed) return kycJson({ error: 'This submission has changed or is no longer eligible. Refresh the review page.' }, 409)

    const targetApp = await prisma.kycApplication.findUnique({ where: { id }, select: { userId: true } })
    if (targetApp?.userId) {
      await notifyUser(targetApp.userId, {
        actorId: reviewer.id,
        category: NotificationCategory.KYC,
        eventKey: `kyc-decision:${id}:${revision}:${status}`,
        title: status === 'APPROVED' ? 'Identity Verified!' : 'KYC Needs Changes',
        message:
          status === 'APPROVED'
            ? 'Your Shopno Green City Ltd. identity verification has been approved.'
            : reason || 'Please review the feedback and resubmit your NID details.',
        href: '/account?tab=profile',
        entityType: 'KycApplication',
        entityId: id,
      })
    }

    revalidatePath('/admin/kyc')
    revalidatePath(`/admin/kyc/${id}`)
    return kycJson({ status })
  } catch (error) {
    if (error instanceof KycInputError) return kycJson({ error: error.message }, error.status)
    console.error('KYC review could not be saved.')
    return kycJson({ error: 'We could not save this decision. Please try again.' }, 500)
  }
}
