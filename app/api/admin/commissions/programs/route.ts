import { getCommissions } from '@/lib/dashboard-data'
import { CommissionBasis, RewardType } from '@prisma/client'
import { NextRequest, NextResponse } from 'next/server'
import { requireOperationsAdmin } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

type RulePayload = {
  level: number
  label?: string | null
  minQualifyingAmount: number
  maxQualifyingAmount?: number | null
  rewardType: RewardType
  rewardValue: number
  isActive?: boolean
}

function validateProgramRules(rules: RulePayload[], maxDepth: number): string | null {
  for (const r of rules) {
    if (!Number.isInteger(r.level) || r.level < 1 || r.level > maxDepth) {
      return `Rule level must be between 1 and ${maxDepth}.`
    }
    if (r.minQualifyingAmount < 0) return 'Minimum qualifying amount cannot be negative.'
    if (r.maxQualifyingAmount != null && r.maxQualifyingAmount < r.minQualifyingAmount) {
      return `Max qualifying amount must be >= min qualifying amount on Level ${r.level}.`
    }
    if (r.rewardValue < 0) return `Reward value cannot be negative on Level ${r.level}.`
    if (r.rewardType === RewardType.PERCENTAGE && r.rewardValue > 100) {
      return `Percentage reward cannot exceed 100% on Level ${r.level}.`
    }
  }

  // Reject exact duplicate min+level active bands to prevent ambiguous evaluation
  const seen = new Set<string>()
  for (const r of rules) {
    if (r.isActive === false) continue
    const key = `${r.level}:${r.minQualifyingAmount}`
    if (seen.has(key)) {
      return `Duplicate/ambiguous slab band on Level ${r.level} (min ৳${r.minQualifyingAmount}).`
    }
    seen.add(key)
  }

  return null
}

function parseRules(rawRules: unknown): RulePayload[] {
  if (!Array.isArray(rawRules)) return []
  return rawRules.map((item) => ({
    level: Number(item.level) || 1,
    label: typeof item.label === 'string' ? item.label.trim() || null : null,
    minQualifyingAmount: Math.max(0, Math.round(Number(item.minQualifyingAmount ?? 0) || 0)),
    maxQualifyingAmount:
      item.maxQualifyingAmount !== null && item.maxQualifyingAmount !== undefined && item.maxQualifyingAmount !== ''
        ? Math.round(Number(item.maxQualifyingAmount))
        : null,
    rewardType: item.rewardType === RewardType.PERCENTAGE ? RewardType.PERCENTAGE : RewardType.FLAT,
    rewardValue: Number(item.rewardValue ?? 0) || 0,
    isActive: item.isActive !== false,
  }))
}

export async function GET() {
  try {
    await requireOperationsAdmin()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  return NextResponse.json(await getCommissions())
}

export async function POST(request: NextRequest) {
  try {
    await requireOperationsAdmin()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const name = typeof body.name === 'string' ? body.name.trim() : ''
    if (!name) return NextResponse.json({ error: 'Program name is required.' }, { status: 400 })

    const maxDepth = Math.min(10, Math.max(1, Math.round(Number(body.maxDepth ?? 5) || 5)))
    const basis =
      body.basis === CommissionBasis.BOOKING_FEE ? CommissionBasis.BOOKING_FEE : body.basis === CommissionBasis.DEAL_AMOUNT ? CommissionBasis.DEAL_AMOUNT : CommissionBasis.COMPANY_INCOME
    const maxTotalPayoutPct =
      body.maxTotalPayoutPct !== null && body.maxTotalPayoutPct !== undefined && body.maxTotalPayoutPct !== ''
        ? Math.min(100, Math.max(0, Number(body.maxTotalPayoutPct)))
        : null
    const isDefault = Boolean(body.isDefault)
    const rules = parseRules(body.rules)

    const validationError = validateProgramRules(rules, maxDepth)
    if (validationError) {
      return NextResponse.json({ error: validationError }, { status: 400 })
    }

    const created = await prisma.$transaction(async (tx) => {
      if (isDefault) {
        await tx.commissionProgram.updateMany({ data: { isDefault: false } })
      }
      return tx.commissionProgram.create({
        data: {
          name,
          description: typeof body.description === 'string' ? body.description.trim() || null : null,
          maxDepth,
          basis,
          maxTotalPayoutPct,
          isDefault,
          isActive: body.isActive !== false,
          rules: {
            create: rules,
          },
        },
        include: {
          rules: { orderBy: [{ level: 'asc' }, { minQualifyingAmount: 'asc' }] },
          _count: { select: { deals: true } },
        },
      })
    })

    return NextResponse.json({ program: created }, { status: 201 })
  } catch (error) {
    console.error('Create commission program error:', error)
    return NextResponse.json({ error: 'Could not save commission program.' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    await requireOperationsAdmin()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const id = typeof body.id === 'string' ? body.id.trim() : ''
    const name = typeof body.name === 'string' ? body.name.trim() : ''
    if (!id || !name) {
      return NextResponse.json({ error: 'Program ID and name are required.' }, { status: 400 })
    }

    const maxDepth = Math.min(10, Math.max(1, Math.round(Number(body.maxDepth ?? 5) || 5)))
    const basis =
      body.basis === CommissionBasis.BOOKING_FEE ? CommissionBasis.BOOKING_FEE : body.basis === CommissionBasis.DEAL_AMOUNT ? CommissionBasis.DEAL_AMOUNT : CommissionBasis.COMPANY_INCOME
    const maxTotalPayoutPct =
      body.maxTotalPayoutPct !== null && body.maxTotalPayoutPct !== undefined && body.maxTotalPayoutPct !== ''
        ? Math.min(100, Math.max(0, Number(body.maxTotalPayoutPct)))
        : null
    const isDefault = Boolean(body.isDefault)
    const rules = parseRules(body.rules)

    const validationError = validateProgramRules(rules, maxDepth)
    if (validationError) {
      return NextResponse.json({ error: validationError }, { status: 400 })
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (isDefault) {
        await tx.commissionProgram.updateMany({ where: { id: { not: id } }, data: { isDefault: false } })
      }
      await tx.commissionTierRule.deleteMany({ where: { programId: id } })
      return tx.commissionProgram.update({
        where: { id },
        data: {
          name,
          description: typeof body.description === 'string' ? body.description.trim() || null : null,
          maxDepth,
          basis,
          maxTotalPayoutPct,
          isDefault,
          isActive: body.isActive !== false,
          rules: {
            create: rules,
          },
        },
        include: {
          rules: { orderBy: [{ level: 'asc' }, { minQualifyingAmount: 'asc' }] },
          _count: { select: { deals: true } },
        },
      })
    })

    return NextResponse.json({ program: updated })
  } catch (error) {
    console.error('Update commission program error:', error)
    return NextResponse.json({ error: 'Could not update commission program.' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    await requireOperationsAdmin()
  } catch {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const id = new URL(request.url).searchParams.get('id')?.trim()
  if (!id) return NextResponse.json({ error: 'Program ID is required.' }, { status: 400 })

  const dealCount = await prisma.deal.count({ where: { programId: id } })
  if (dealCount > 0) {
    return NextResponse.json(
      { error: `Cannot delete: ${dealCount} deal(s) already reference this commission program.` },
      { status: 409 },
    )
  }

  await prisma.commissionProgram.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}
