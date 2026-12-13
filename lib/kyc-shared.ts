export const KYC_IMAGE_LIMIT = 3 * 1024 * 1024
export const KYC_DISCLOSURE_VERSION = '2026-12-11'

export type KycStatus = 'PENDING' | 'APPROVED' | 'CHANGES_REQUESTED'

export type KycSummary = {
  status: KycStatus
  revision: number
  submittedAt: string
  reviewedAt: string | null
  reason: string | null
}

export const KYC_STATUS_LABEL: Record<KycStatus, string> = {
  PENDING: 'Under review',
  APPROVED: 'Identity verified',
  CHANGES_REQUESTED: 'Changes requested',
}

export function isKycApplicant(role: string) {
  return role === 'CUSTOMER' || role === 'VENDOR'
}
