import { ListingStatus } from '@prisma/client'
import { propertyInclude, serializeProperty } from './properties'
import { prisma } from './prisma'

export async function getAdminPropertyList(q:string|undefined,status:string|undefined,pendingOnly:boolean,page?:number) {
  const where = {
    ...(pendingOnly ? { isPublished: false, submittedById: { not: null } } : {}),
    ...(status && status !== 'ALL' && status in ListingStatus ? { status: status as ListingStatus } : {}),
    ...(q
      ? {
          OR: [
            { sku: { contains: q, mode: 'insensitive' as const } },
            { nameBn: { contains: q, mode: 'insensitive' as const } },
            { title: { contains: q, mode: 'insensitive' as const } },
            { address: { contains: q, mode: 'insensitive' as const } },
            { city: { contains: q, mode: 'insensitive' as const } },
          ],
        }
      : {}),
  }

  const [rows, total, forSale, forRent, featured, pendingReview] = await Promise.all([
    prisma.property.findMany({
      where,
      include: propertyInclude,
      orderBy: [{ createdAt: 'desc' },{ id: 'desc' }],
      skip: page ? (page - 1) * 10 : undefined,
      take: page ? 11 : 200,
    }),
    prisma.property.count(),
    prisma.property.count({ where: { status: ListingStatus.SALE } }),
    prisma.property.count({ where: { status: ListingStatus.RENT } }),
    prisma.property.count({ where: { isFeatured: true } }),
    prisma.property.count({ where: { isPublished: false, submittedById: { not: null } } }),
  ])

  return {
    items: (page?rows.slice(0,10):rows).map(serializeProperty),
    hasNext: !!page && rows.length>10,
    stats: { total, forSale, forRent, featured, pendingReview },
  }
}
