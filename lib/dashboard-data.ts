import { prisma } from './prisma'
import { DealStatus, CommissionStatus } from '@prisma/client'
import { dealInclude } from './deal-include'
import { normalizeNavigationConfig, DEFAULT_NAVIGATION_CONFIG } from './menus'

export async function getDeals() {
  const [deals, properties, users, agents, programs, inquiries, totalDeals, confirmedDeals, dealAmountAgg, receiptAgg, commissionAgg] = await Promise.all([
    prisma.deal.findMany({
      orderBy: { createdAt: 'desc' },
      take: 200,
      include: dealInclude,
    }),
    prisma.property.findMany({
      orderBy: { createdAt: 'desc' },
      take: 250,
      select: { id: true, title: true, city: true, priceMin: true },
    }),
    prisma.user.findMany({
      orderBy: { firstName: 'asc' },
      take: 250,
      select: { id: true, firstName: true, lastName: true, email: true, role: true, referralCode: true, referredById: true },
    }),
    prisma.teamMember.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
      take: 250,
      select: { id: true, name: true, designation: true, userId: true },
    }),
    prisma.commissionProgram.findMany({
      where: { isActive: true },
      orderBy: [{ isDefault: 'desc' }, { name: 'asc' }],
      select: { id: true, name: true, basis: true, maxDepth: true, isDefault: true },
    }),
    prisma.inquiry.findMany({
      where: { convertedDeal: null },
      orderBy: { createdAt: 'desc' },
      take: 30,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        propertyId: true,
        userId: true,
        referredByUserId: true,
        referralCode: true,
        property: { select: { title: true, priceMin: true } },
      },
    }),
    prisma.deal.count(),
    prisma.deal.count({ where: { status: { in: [DealStatus.CONFIRMED, DealStatus.CLOSED] } } }),
    prisma.deal.aggregate({ where: { status: { not: DealStatus.CANCELLED } }, _sum: { dealAmount: true } }),
    prisma.deal.aggregate({
      where: { status: { in: [DealStatus.CONFIRMED, DealStatus.CLOSED] } },
      _sum: { confirmedReceiptAmount: true, refundedAmount: true },
    }),
    prisma.commissionLedger.aggregate({ where: { status: { not: CommissionStatus.VOIDED } }, _sum: { netAmount: true } }),
  ])

  const stats = {
    totalDeals,
    confirmedDeals,
    totalDealAmount: dealAmountAgg._sum.dealAmount ?? 0,
    totalReceipts: Math.max(0, (receiptAgg._sum.confirmedReceiptAmount ?? 0) - (receiptAgg._sum.refundedAmount ?? 0)),
    totalCommissions: commissionAgg._sum.netAmount ?? 0,
  }

  return {
    items: deals,
    stats,
    options: { properties, users, agents, programs, inquiries },
  }
}

export async function getCommissions() {
  const [programs, ledgerRows, users] = await Promise.all([
    prisma.commissionProgram.findMany({
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
      include: {
        rules: { orderBy: [{ level: 'asc' }, { minQualifyingAmount: 'asc' }] },
        _count: { select: { deals: true } },
      },
    }),
    prisma.commissionLedger.findMany({
      orderBy: { createdAt: 'desc' },
      take: 200,
      include: {
        deal: { select: { id: true, dealNumber: true, companyIncome: true, confirmedReceiptAmount: true, status: true } },
        beneficiary: { select: { id: true, firstName: true, lastName: true, email: true, referralCode: true } },
        payout: { select: { id: true, receiptNumber: true, paidAt: true } },
      },
    }),
    prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      take: 200,
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
        referralCode: true,
        referredById: true,
        referredBy: { select: { id: true, firstName: true, lastName: true, referralCode: true } },
        _count: { select: { referrals: true } },
      },
    }),
  ])

  return {
    programs,
    ledger: ledgerRows,
    users,
  }
}

export async function getPayouts() {
  const [approvedLedgers, payouts, ledgerByStatus, approvedPayableAgg, payoutTotalAgg] = await Promise.all([
    prisma.commissionLedger.findMany({
      where: { status: CommissionStatus.APPROVED, payoutId: null, netAmount: { gt: 0 } },
      orderBy: { createdAt: 'asc' },
      take: 200,
      include: {
        beneficiary: { select: { id: true, firstName: true, lastName: true, email: true, phone: true, referralCode: true } },
        deal: { select: { id: true, dealNumber: true, companyIncome: true, confirmedReceiptAmount: true, refundedAmount: true } },
      },
    }),
    prisma.agentPayout.findMany({
      orderBy: { paidAt: 'desc' },
      take: 200,
      include: {
        beneficiary: { select: { id: true, firstName: true, lastName: true, email: true, referralCode: true } },
        commissions: {
          select: {
            id: true,
            level: true,
            netAmount: true,
            adjustmentAmount: true,
            paidAmount: true,
            deal: { select: { id: true, dealNumber: true } },
          },
        },
      },
    }),
    prisma.commissionLedger.groupBy({
      by: ['status'],
      where: { status: { not: CommissionStatus.VOIDED } },
      _sum: { netAmount: true, adjustmentAmount: true },
    }),
    prisma.commissionLedger.aggregate({
      where: { status: CommissionStatus.APPROVED, payoutId: null, netAmount: { gt: 0 } },
      _sum: { netAmount: true },
    }),
    prisma.agentPayout.aggregate({ _sum: { amount: true } }),
  ])

  const pendingAmount = ledgerByStatus
    .filter((l) => l.status === CommissionStatus.PENDING)
    .reduce((s, l) => s + (l._sum.netAmount ?? 0), 0)
  const refundAdjustmentsTotal = ledgerByStatus.reduce((s, l) => s + (l._sum.adjustmentAmount ?? 0), 0)

  const totals = {
    pendingAmount,
    approvedPayableAmount: approvedPayableAgg._sum.netAmount ?? 0,
    paidAmount: payoutTotalAgg._sum.amount ?? 0,
    refundAdjustmentsTotal,
  }

  return {
    approvedLedgers,
    payouts,
    totals,
  }
}

export async function getMenuEditor() {
  const [navRow, settings] = await Promise.all([
    prisma.pageGadget.findUnique({
      where: {
        pageSlug_gadgetKey: {
          pageSlug: 'global',
          gadgetKey: 'navigation-menus',
        },
      },
    }),
    prisma.siteSettings.findUnique({ where: { id: 'default' } }),
  ])

  const navigation = navRow ? normalizeNavigationConfig(navRow.content) : DEFAULT_NAVIGATION_CONFIG

  return {
    navigation,
    headerStyle: settings?.headerStyle ?? 4,
    footerStyle: settings?.footerStyle ?? 4,
  }
}
