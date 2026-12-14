import { cache } from 'react'
import { getServerSession } from 'next-auth'
import { getAuthOptions } from '@/app/api/auth/[...nextauth]/options'

export type SessionUser = {
  id: string
  email: string
  name?: string | null
  role: string
}

export class AuthError extends Error {
  constructor(message: string, readonly status: 401 | 403) {
    super(message)
  }
}

export function isStaffRole(role?: string | null): boolean {
  return role === 'ADMIN' || role === 'AGENT'
}

export const getCurrentSession = cache(async () => getServerSession(await getAuthOptions()))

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
  if (!user) throw new AuthError('Unauthorized', 401)
  if (user.role !== 'ADMIN') throw new AuthError('Administrator access required', 403)
  return user
}

export async function requireAuthUser(): Promise<SessionUser> {
  const user = await getCurrentUser()
  if (!user) {
    throw new AuthError('Unauthorized', 401)
  }
  return user
}

export async function requireAdminUser(): Promise<SessionUser> {
  const user = await getCurrentUser()
  if (!user) {
    throw new AuthError('Unauthorized', 401)
  }
  if (!isStaffRole(user.role)) {
    throw new AuthError('Unauthorized', 401)
  }
  return user
}

export function authErrorStatus(error: unknown, fallback: 401 | 403 = 401): 401 | 403 {
  return error instanceof AuthError ? error.status : fallback
}
