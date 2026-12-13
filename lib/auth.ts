import { cache } from 'react'
import { getServerSession } from 'next-auth'
import { options } from '@/app/api/auth/[...nextauth]/options'

export type SessionUser = {
  id: string
  email: string
  name?: string | null
  role: string
}

export function isStaffRole(role?: string | null): boolean {
  return role === 'ADMIN' || role === 'AGENT'
}

export const getCurrentSession = cache(() => getServerSession(options))

export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const session = await getCurrentSession()
  const user = session?.user as Partial<SessionUser> | undefined
  if (!user?.id || !user?.email) return null
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role ?? 'CUSTOMER',
  }
})

export async function requireOperationsAdmin(): Promise<SessionUser> {
  const user = await getCurrentUser()
  if (!user || user.role !== 'ADMIN') throw new Error('Administrator access required')
  const { prisma } = await import('./prisma')
  const current = await prisma.user.findUnique({ where: { id: user.id }, select: { role: true, isActive: true } })
  if (!current?.isActive || current.role !== 'ADMIN') throw new Error('Administrator access required')
  return user
}

export async function requireAuthUser(): Promise<SessionUser> {
  const user = await getCurrentUser()
  if (!user) {
    throw new Error('Unauthorized')
  }
  return user
}

export async function requireAdminUser(): Promise<SessionUser> {
  const user = await getCurrentUser()
  if (!user || !isStaffRole(user.role)) {
    throw new Error('Unauthorized')
  }
  return user
}
