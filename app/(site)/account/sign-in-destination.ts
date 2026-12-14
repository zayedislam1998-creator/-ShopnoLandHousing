'use server'

import { getOperationsAccess } from '@/lib/operations/access'
import { getCurrentUser } from '@/lib/auth'
import { destinationFor, returnPath } from '@/lib/auth-destination'
import { getRequestOrigin } from '@/lib/request-origin'

export async function signInDestination(redirectTo: string) {
  const [user, origin] = await Promise.all([getCurrentUser(), getRequestOrigin()])
  return user ? destinationFor(user.role, returnPath({ redirectTo }, origin), user.role === 'AGENT' ? (await getOperationsAccess()).allowed : []) : null
}
