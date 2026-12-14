import { NotificationCategory, Prisma } from '@prisma/client'
import { publishLiveEvent } from './live-events'
import { prisma } from './prisma'

export const NOTIFICATION_CATEGORIES: NotificationCategory[] = [
  NotificationCategory.REGISTRATION,
  NotificationCategory.ORDER,
  NotificationCategory.INQUIRY,
  NotificationCategory.KYC,
  NotificationCategory.LISTING,
  NotificationCategory.REVIEW,
  NotificationCategory.DEAL,
  NotificationCategory.SYSTEM,
]

export type NotificationInput = {
  actorId?: string | null
  category: NotificationCategory
  eventKey?: string | null
  title: string
  message: string
  href?: string | null
  entityType?: string | null
  entityId?: string | null
  createdAt?: Date
}

export async function notifyUsers(
  recipientIds: string[],
  input: NotificationInput,
  opts?: { staffOnly?: boolean },
) {
  const uniqueRecipients = [...new Set(recipientIds.filter(Boolean))]
  if (uniqueRecipients.length === 0) return

  try {
    await prisma.notification.createMany({
      data: uniqueRecipients.map((recipientId) => ({
        recipientId,
        actorId: input.actorId ?? null,
        category: input.category,
        eventKey: input.eventKey ?? null,
        title: input.title,
        message: input.message,
        href: input.href ?? null,
        entityType: input.entityType ?? null,
        entityId: input.entityId ?? null,
        ...(input.createdAt ? { createdAt: input.createdAt } : {}),
      })),
      skipDuplicates: true,
    })
    void publishLiveEvent({
      type: 'notifications',
      recipientIds: uniqueRecipients,
      staffOnly: opts?.staffOnly,
    })
  } catch (err) {
    console.error('Notification write failed:', err)
  }
}

export async function notifyUser(recipientId: string | null | undefined, input: NotificationInput) {
  if (!recipientId) return
  await notifyUsers([recipientId], input)
}

export async function notifyAdmins(input: NotificationInput) {
  try {
    const admins = await prisma.user.findMany({
      where: { role: 'ADMIN', isActive: true },
      select: { id: true },
    })
    if (admins.length === 0) return
    await notifyUsers(
      admins.map((a) => a.id),
      input,
      { staffOnly: true },
    )
  } catch (err) {
    console.error('Admin notification dispatch failed:', err)
  }
}

export async function syncAdminBacklog(adminId: string) {
  try {
    const [recentUsers, openInquiries, pendingKyc, pendingProps, pendingReviews] = await Promise.all([
      prisma.user.findMany({
        where: { role: { in: ['CUSTOMER', 'VENDOR'] } },
        orderBy: { createdAt: 'desc' },
        take: 25,
        select: { id: true, firstName: true, lastName: true, email: true, role: true, createdAt: true },
      }),
      prisma.inquiry.findMany({
        orderBy: { createdAt: 'desc' },
        take: 25,
        select: { id: true, name: true, subject: true, userId: true, createdAt: true },
      }),
      prisma.kycApplication.findMany({
        where: { status: 'PENDING' },
        orderBy: { submittedAt: 'desc' },
        take: 15,
        select: {
          id: true,
          userId: true,
          revision: true,
          submittedAt: true,
          user: { select: { firstName: true, lastName: true, email: true } },
        },
      }),
      prisma.property.findMany({
        where: { isPublished: false, submittedById: { not: null } },
        orderBy: { createdAt: 'desc' },
        take: 15,
        select: { id: true, title: true, submittedById: true, createdAt: true },
      }),
      prisma.review.findMany({
        where: { status: 'PENDING' },
        orderBy: { createdAt: 'desc' },
        take: 15,
        select: { id: true, authorName: true, propertyId: true, createdAt: true },
      }),
    ])

    const rows: Prisma.NotificationCreateManyInput[] = []

    for (const u of recentUsers) {
      const fullName = `${u.firstName} ${u.lastName}`.trim() || u.email
      rows.push({
        recipientId: adminId,
        actorId: u.id,
        category: NotificationCategory.REGISTRATION,
        eventKey: `reg:${u.id}`,
        title: `New Registration: ${fullName}`,
        message: `${u.role === 'VENDOR' ? 'Owner / Vendor' : 'Buyer / Customer'} · ${u.email}`,
        href: `/admin/customers/details?id=${encodeURIComponent(u.id)}`,
        entityType: 'User',
        entityId: u.id,
        createdAt: u.createdAt,
      })
    }

    for (const inq of openInquiries) {
      const isOrder = Boolean(inq.subject?.startsWith('Order') || inq.subject?.startsWith('Booking'))
      rows.push({
        recipientId: adminId,
        actorId: inq.userId ?? null,
        category: isOrder ? NotificationCategory.ORDER : NotificationCategory.INQUIRY,
        eventKey: `inq:${inq.id}`,
        title: `${isOrder ? 'Order / Booking' : 'New Inquiry'}: ${inq.name}`,
        message: inq.subject || 'Website contact inquiry',
        href: '/admin/messages',
        entityType: 'Inquiry',
        entityId: inq.id,
        createdAt: inq.createdAt,
      })
    }

    for (const kyc of pendingKyc) {
      const fullName = `${kyc.user.firstName} ${kyc.user.lastName}`.trim() || kyc.user.email
      rows.push({
        recipientId: adminId,
        actorId: kyc.userId,
        category: NotificationCategory.KYC,
        eventKey: `kyc:${kyc.id}:${kyc.revision}`,
        title: 'Identity verification pending',
        message: `${fullName} · Submission #${kyc.revision} waiting for manual review`,
        href: `/admin/kyc/${encodeURIComponent(kyc.id)}`,
        entityType: 'KycApplication',
        entityId: kyc.id,
        createdAt: kyc.submittedAt,
      })
    }

    for (const prop of pendingProps) {
      rows.push({
        recipientId: adminId,
        actorId: prop.submittedById,
        category: NotificationCategory.LISTING,
        eventKey: `listing-pending:${prop.id}`,
        title: 'Member Listing Pending Review',
        message: prop.title,
        href: `/admin/property/details?id=${encodeURIComponent(prop.id)}`,
        entityType: 'Property',
        entityId: prop.id,
        createdAt: prop.createdAt,
      })
    }

    for (const rev of pendingReviews) {
      rows.push({
        recipientId: adminId,
        category: NotificationCategory.REVIEW,
        eventKey: `review:${rev.id}`,
        title: `Pending Review from ${rev.authorName}`,
        message: 'A customer submitted a review awaiting moderation.',
        href: '/admin/reviews',
        entityType: 'Review',
        entityId: rev.id,
        createdAt: rev.createdAt,
      })
    }

    if (rows.length > 0) {
      await prisma.notification.createMany({ data: rows, skipDuplicates: true })
    }
  } catch (err) {
    console.error('Admin notification sync error:', err)
  }
}

export async function syncMemberBacklog(userId: string) {
  try {
    const [user, inquiries, listings, kyc] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, firstName: true, role: true, createdAt: true },
      }),
      prisma.inquiry.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 25,
        select: { id: true, subject: true, status: true, createdAt: true },
      }),
      prisma.property.findMany({
        where: { submittedById: userId },
        orderBy: { createdAt: 'desc' },
        take: 15,
        select: { id: true, title: true, isPublished: true, createdAt: true },
      }),
      prisma.kycApplication.findUnique({
        where: { userId },
        select: { id: true, status: true, revision: true, submittedAt: true },
      }),
    ])

    const rows: Prisma.NotificationCreateManyInput[] = []
    if (user) {
      rows.push({
        recipientId: user.id,
        actorId: user.id,
        category: NotificationCategory.REGISTRATION,
        eventKey: `welcome:${user.id}`,
        title: `Welcome, ${user.firstName}!`,
        message: `Your ${user.role === 'VENDOR' ? 'Business / Vendor' : 'Customer'} account was created.`,
        href: '/account?tab=overview',
        entityType: 'User',
        entityId: user.id,
        createdAt: user.createdAt,
      })
    }

    for (const inq of inquiries) {
      const isOrder = Boolean(inq.subject?.startsWith('Order') || inq.subject?.startsWith('Booking'))
      rows.push({
        recipientId: userId,
        actorId: userId,
        category: isOrder ? NotificationCategory.ORDER : NotificationCategory.INQUIRY,
        eventKey: `member-inq:${inq.id}`,
        title: isOrder ? `Submitted: ${inq.subject}` : `Inquiry Sent: ${inq.subject || 'Property Inquiry'}`,
        message: `Current status: ${inq.status}`,
        href: '/account?tab=inquiries',
        entityType: 'Inquiry',
        entityId: inq.id,
        createdAt: inq.createdAt,
      })
    }

    for (const prop of listings) {
      rows.push({
        recipientId: userId,
        actorId: userId,
        category: NotificationCategory.LISTING,
        eventKey: `member-listing:${prop.id}`,
        title: prop.isPublished ? `Listing Published: ${prop.title}` : `Listing Submitted: ${prop.title}`,
        message: prop.isPublished ? 'Your listing is live on ShopnoLand.' : 'Pending administrator review.',
        href: '/account?tab=listings',
        entityType: 'Property',
        entityId: prop.id,
        createdAt: prop.createdAt,
      })
    }

    if (kyc) {
      rows.push({
        recipientId: userId,
        actorId: userId,
        category: NotificationCategory.KYC,
        eventKey: `member-kyc:${kyc.id}:${kyc.revision}`,
        title: `KYC Submission #${kyc.revision}`,
        message: `Verification status: ${kyc.status}`,
        href: '/account?tab=profile',
        entityType: 'KycApplication',
        entityId: kyc.id,
        createdAt: kyc.submittedAt,
      })
    }

    if (rows.length > 0) {
      await prisma.notification.createMany({ data: rows, skipDuplicates: true })
    }
  } catch (err) {
    console.error('Member notification sync error:', err)
  }
}

export type NotificationFilterParams = {
  recipientId?: string
  status?: 'all' | 'unread' | 'read'
  category?: string | null
  actorId?: string | null
  q?: string | null
  limit?: number
  offset?: number
}

export async function queryNotifications(params: NotificationFilterParams) {
  const where: Prisma.NotificationWhereInput = {}
  if (params.recipientId) where.recipientId = params.recipientId
  if (params.status === 'unread') where.isRead = false
  else if (params.status === 'read') where.isRead = true

  if (
    params.category &&
    params.category !== 'ALL' &&
    NOTIFICATION_CATEGORIES.includes(params.category as NotificationCategory)
  ) {
    where.category = params.category as NotificationCategory
  }

  if (params.actorId) where.actorId = params.actorId

  const q = params.q?.trim()
  if (q) {
    where.OR = [
      { title: { contains: q, mode: 'insensitive' } },
      { message: { contains: q, mode: 'insensitive' } },
      { actor: { firstName: { contains: q, mode: 'insensitive' } } },
      { actor: { lastName: { contains: q, mode: 'insensitive' } } },
      { actor: { email: { contains: q, mode: 'insensitive' } } },
    ]
  }

  const take = Math.min(100, Math.max(1, params.limit ?? 30))
  const skip = Math.max(0, params.offset ?? 0)

  const unreadWhere: Prisma.NotificationWhereInput = {
    ...(params.recipientId ? { recipientId: params.recipientId } : {}),
    isRead: false,
  }

  const [items, totalCount, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take,
      skip,
      include: {
        actor: {
          select: { id: true, firstName: true, lastName: true, email: true, role: true },
        },
        recipient: {
          select: { id: true, firstName: true, lastName: true, role: true },
        },
      },
    }),
    prisma.notification.count({ where }),
    prisma.notification.count({ where: unreadWhere }),
  ])

  return {
    items: items.map((item) => ({
      id: item.id,
      category: item.category,
      title: item.title,
      message: item.message,
      href: item.href,
      entityType: item.entityType,
      entityId: item.entityId,
      isRead: item.isRead,
      readAt: item.readAt?.toISOString() ?? null,
      createdAt: item.createdAt.toISOString(),
      actor: item.actor
        ? {
            id: item.actor.id,
            name: `${item.actor.firstName} ${item.actor.lastName}`.trim() || item.actor.email,
            email: item.actor.email,
            role: item.actor.role,
          }
        : null,
      recipient: {
        id: item.recipient.id,
        name: `${item.recipient.firstName} ${item.recipient.lastName}`.trim(),
        role: item.recipient.role,
      },
    })),
    totalCount,
    unreadCount,
  }
}

export async function updateNotificationReadState(opts: {
  recipientId: string
  isAdminOverride?: boolean
  id?: string
  markAll?: boolean
  isRead?: boolean
}) {
  const isRead = opts.isRead ?? true
  const readAt = isRead ? new Date() : null

  if (opts.markAll) {
    await prisma.notification.updateMany({
      where: {
        ...(opts.isAdminOverride ? {} : { recipientId: opts.recipientId }),
        isRead: !isRead,
      },
      data: { isRead, readAt },
    })
  } else if (opts.id) {
    await prisma.notification.updateMany({
      where: {
        id: opts.id,
        ...(opts.isAdminOverride ? {} : { recipientId: opts.recipientId }),
      },
      data: { isRead, readAt },
    })
  }

  const unreadCount = await prisma.notification.count({
    where: {
      ...(opts.isAdminOverride ? {} : { recipientId: opts.recipientId }),
      isRead: false,
    },
  })
  void publishLiveEvent({
    type: 'notifications',
    recipientIds: [opts.recipientId],
    staffOnly: opts.isAdminOverride,
  })
  return { unreadCount }
}
