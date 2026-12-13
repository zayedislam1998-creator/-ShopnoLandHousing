import { prisma } from './prisma'
import { DealStatus, CommissionStatus } from '@prisma/client'
import { dealInclude } from './deal-include'
import { normalizeNavigationConfig, DEFAULT_NAVIGATION_CONFIG } from './menus'

export async function getDeals() {
  const [deals, properties, users, agents, programs, inquiries] = await Promise.all([
    prisma.deal.findMany({
      orderBy: { createdAt: 'desc' },
      include: dealInclude,
    }),
    prisma.property.findMany({
      orderBy: { createdAt: 'desc' },
      select: { id: true, title: true, city: true, priceMin: true },
    }),
    prisma.user.findMany({
      orderBy: { firstName: 'asc' },
      select: { id: true, firstName: true, lastName: true, email: true, role: true, referralCode: true, referredById: true },
    }),
    prisma.teamMember.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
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
  ])

  const stats = {
    totalDeals: deals.length,
    confirmedDeals: deals.filter((d) => d.status === DealStatus.CONFIRMED || d.status === DealStatus.CLOSED).length,
    totalDealAmount: deals.filter((d) => d.status !== DealStatus.CANCELLED).reduce((s, d) => s + d.dealAmount, 0),
    totalReceipts: deals
      .filter((d) => d.status === DealStatus.CONFIRMED || d.status === DealStatus.CLOSED)
      .reduce((s, d) => s + Math.max(0, d.confirmedReceiptAmount - d.refundedAmount), 0),
    totalCommissions: deals
      .flatMap((d) => d.commissions)
      .filter((c) => c.status !== 'VOIDED')
      .reduce((s, c) => s + c.netAmount, 0),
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
      include: {
        deal: { select: { id: true, dealNumber: true, companyIncome: true, confirmedReceiptAmount: true, status: true } },
        beneficiary: { select: { id: true, firstName: true, lastName: true, email: true, referralCode: true } },
        payout: { select: { id: true, receiptNumber: true, paidAt: true } },
      },
    }),
    prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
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
  const [approvedLedgers, payouts, allLedgers] = await Promise.all([
    prisma.commissionLedger.findMany({
      where: { status: CommissionStatus.APPROVED, payoutId: null, netAmount: { gt: 0 } },
      orderBy: { createdAt: 'asc' },
      include: {
        beneficiary: { select: { id: true, firstName: true, lastName: true, email: true, phone: true, referralCode: true } },
        deal: { select: { id: true, dealNumber: true, companyIncome: true, confirmedReceiptAmount: true, refundedAmount: true } },
      },
    }),
    prisma.agentPayout.findMany({
      orderBy: { paidAt: 'desc' },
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
    prisma.commissionLedger.findMany({
      where: { status: { not: CommissionStatus.VOIDED } },
      select: { status: true, netAmount: true, adjustmentAmount: true },
    }),
  ])

  const totals = {
    pendingAmount: allLedgers
      .filter((l) => l.status === CommissionStatus.PENDING)
      .reduce((s, l) => s + l.netAmount, 0),
    approvedPayableAmount: approvedLedgers.reduce((s, l) => s + l.netAmount, 0),
    paidAmount: payouts.reduce((s, p) => s + p.amount, 0),
    refundAdjustmentsTotal: allLedgers.reduce((s, l) => s + l.adjustmentAmount, 0),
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
