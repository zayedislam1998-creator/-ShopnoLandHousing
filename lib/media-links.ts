import { prisma } from './prisma'

// Existing links can be retained when a reviewer edits a member's listing.
export async function mayAttachMedia(ids: string[], ownerId: string | null, propertyId?: string) {
  if (!ids.length) return true
  if (new Set(ids).size !== ids.length || ids.length > (ownerId ? 6 : 100)) return false
  const allowed = await prisma.mediaAsset.count({
    where: {
      id: { in: ids },
      OR: [
        ownerId ? { scope: 'member', ownerId } : { scope: 'site', ownerId: null },
        ...(propertyId ? [{ properties: { some: { propertyId } } }] : []),
      ],
    },
  })
  return allowed === ids.length
}
