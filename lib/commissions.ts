import { randomBytes } from 'node:crypto'
import { CommissionBasis, Prisma, RewardType } from '@prisma/client'
import { prisma } from './prisma'

export { REFERRAL_COOKIE_NAME } from './referral-cookie'

export type ReferralChainNode = {
  level: number
  userId: string
  name: string
  email: string
  referralCode: string | null
  role: string
}

export type CommissionRuleInput = {
  id?: string
  level: number
  label?: string | null
  minQualifyingAmount: number
  maxQualifyingAmount?: number | null
  rewardType: RewardType
  rewardValue: number
  isActive: boolean
}

export type CommissionAllocation = {
  level: number
  beneficiaryUserId: string
  beneficiaryName: string
  beneficiaryEmail: string
  ruleId: string | null
  ruleLabel: string | null
  qualifyingBase: number
  calculatedAmount: number
}

export type CommissionCalculationResult = {
  qualifyingBase: number
  allocations: CommissionAllocation[]
  totalAmount: number
  capLimitAmount: number | null
  capExceeded: boolean
}

export function generateReferralCode(seed = 'SLH'): string {
  const clean = seed
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 3)
    .padEnd(3, 'X')
  const rand = randomBytes(3).toString('hex').toUpperCase().slice(0, 5)
  return `SLH-${clean}${rand}`
}

export async function ensureUniqueReferralCode(seed?: string): Promise<string> {
  for (let i = 0; i < 6; i++) {
    const candidate = generateReferralCode(seed)
    const exists = await prisma.user.findUnique({ where: { referralCode: candidate }, select: { id: true } })
    if (!exists) return candidate
  }
  return `SLH-${randomBytes(5).toString('hex').toUpperCase()}`
}

export async function ensureUserHasReferralCode(userId: string): Promise<string> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, firstName: true, referralCode: true },
  })
  if (!user) throw new Error('User not found')
  if (user.referralCode) return user.referralCode

  for (let attempt = 0; attempt < 4; attempt++) {
    const code = await ensureUniqueReferralCode(user.firstName)
    try {
      const updated = await prisma.user.updateMany({
        where: { id: userId, referralCode: null },
        data: { referralCode: code },
      })
      if (updated.count === 1) return code
      const current = await prisma.user.findUnique({ where: { id: userId }, select: { referralCode: true } })
      if (current?.referralCode) return current.referralCode
    } catch (err) {
      if (!(err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002')) {
        throw err
      }
    }
  }
  throw new Error('Could not assign referral code')
}

export async function validateReferralParent(
  targetUserId: string | null,
  candidateParentId: string | null | undefined,
): Promise<string | null> {
  if (!candidateParentId) return null
  if (targetUserId && candidateParentId === targetUserId) {
    throw new Error('A user cannot refer themselves.')
  }

  const visited = new Set<string>(targetUserId ? [targetUserId] : [])
  let cursor: string | null = candidateParentId
  let depth = 0

  while (cursor) {
    if (visited.has(cursor)) {
      throw new Error('Circular referral hierarchy detected.')
    }
    visited.add(cursor)
    const parentRow: { id: string; referredById: string | null } | null = await prisma.user.findUnique({
      where: { id: cursor },
      select: { id: true, referredById: true },
    })
    if (!parentRow) {
      if (depth === 0) throw new Error('Selected referrer account does not exist.')
      break
    }
    cursor = parentRow.referredById
    depth += 1
  }

  return candidateParentId
}

export async function resolveReferralChain(
  startUserId: string | null | undefined,
  maxDepth = 5,
  db: Pick<typeof prisma, 'user'> = prisma,
): Promise<ReferralChainNode[]> {
  if (!startUserId) return []
  const clampedDepth = Math.min(10, Math.max(1, Math.floor(maxDepth)))
  const chain: ReferralChainNode[] = []
  const visited = new Set<string>()
  let cursor: string | null = startUserId

  for (let level = 1; level <= clampedDepth && cursor; level++) {
    if (visited.has(cursor)) break
    visited.add(cursor)

    const row: {
      id: string
      firstName: string
      lastName: string
      email: string
      referralCode: string | null
      referredById: string | null
      role: string
    } | null = await db.user.findUnique({
      where: { id: cursor },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        referralCode: true,
        referredById: true,
        role: true,
      },
    })

    if (!row) break

    chain.push({
      level,
      userId: row.id,
      name: `${row.firstName} ${row.lastName}`.trim() || row.email,
      email: row.email,
      referralCode: row.referralCode,
      role: row.role,
    })

    cursor = row.referredById
  }

  return chain
}

export function selectQualifyingRuleForLevel(
  rules: CommissionRuleInput[],
  level: number,
  qualifyingBase: number,
): CommissionRuleInput | null {
  const candidates = rules.filter(
    (r) =>
      r.isActive &&
      r.level === level &&
      qualifyingBase >= r.minQualifyingAmount &&
      (r.maxQualifyingAmount === null ||
        r.maxQualifyingAmount === undefined ||
        qualifyingBase <= r.maxQualifyingAmount),
  )
  if (candidates.length === 0) return null
  // Pick the highest matching minimum slab (e.g., 10,000+ takes precedence over 5,000+)
  candidates.sort((a, b) => b.minQualifyingAmount - a.minQualifyingAmount)
  return candidates[0]
}

export function calculateCommissionAllocations(params: {
  basis: CommissionBasis
  dealAmount: number
  companyIncome: number
  bookingAmount?: number
  maxDepth: number
  maxTotalPayoutPct?: number | null
  rules: CommissionRuleInput[]
  chain: ReferralChainNode[]
}): CommissionCalculationResult {
  const qualifyingBase =
    params.basis === CommissionBasis.DEAL_AMOUNT
      ? Math.max(0, Math.round(params.dealAmount))
      : Math.max(0, Math.round(params.basis === 'BOOKING_FEE' ? params.bookingAmount ?? 0 : params.companyIncome))

  const allocations: CommissionAllocation[] = []
  let totalAmount = 0

  const activeChain = qualifyingBase === 0 ? [] : params.chain.filter((node) => node.level >= 1 && node.level <= params.maxDepth)

  for (const node of activeChain) {
    const matchedRule = selectQualifyingRuleForLevel(params.rules, node.level, qualifyingBase)
    if (!matchedRule) continue

    const rawAmount =
      matchedRule.rewardType === RewardType.PERCENTAGE
        ? (qualifyingBase * matchedRule.rewardValue) / 100
        : matchedRule.rewardValue

    const calculatedAmount = Math.max(0, Math.round(rawAmount))
    if (calculatedAmount <= 0) continue

    allocations.push({
      level: node.level,
      beneficiaryUserId: node.userId,
      beneficiaryName: node.name,
      beneficiaryEmail: node.email,
      ruleId: matchedRule.id ?? null,
      ruleLabel: matchedRule.label ?? `Level ${node.level}`,
      qualifyingBase,
      calculatedAmount,
    })
    totalAmount += calculatedAmount
  }

  const capLimitAmount =
    typeof params.maxTotalPayoutPct === 'number'
      ? Math.floor((qualifyingBase * params.maxTotalPayoutPct) / 100)
      : null

  const capExceeded = capLimitAmount !== null && totalAmount > capLimitAmount

  return {
    qualifyingBase,
    allocations,
    totalAmount,
    capLimitAmount,
    capExceeded,
  }
}
