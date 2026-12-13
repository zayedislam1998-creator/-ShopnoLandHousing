export const dealInclude = {
  property: { select: { id: true, title: true, slug: true, city: true, priceMin: true } },
  buyerUser: { select: { id: true, firstName: true, lastName: true, email: true, referralCode: true } },
  closingAgent: { select: { id: true, name: true, designation: true } },
  referrerUser: { select: { id: true, firstName: true, lastName: true, email: true, referralCode: true } },
  program: { select: { id: true, name: true, basis: true, maxDepth: true, maxTotalPayoutPct: true } },
  commissions: {
    orderBy: { level: 'asc' as const },
    include: {
      beneficiary: { select: { id: true, firstName: true, lastName: true, email: true, referralCode: true } },
      payout: { select: { id: true, receiptNumber: true, paidAt: true } },
    },
  },
}
