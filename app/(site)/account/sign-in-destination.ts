'use server'

import { getOperationsAccess } from '@/lib/operations/access'
import { getCurrentUser } from '@/lib/auth'
import { destinationFor, returnPath } from '@/lib/auth-destination'

export async function signInDestination(redirectTo: string) {
  const user = await getCurrentUser()
  return user ? destinationFor(user.role, returnPath({ redirectTo }), user.role === 'AGENT' ? (await getOperationsAccess()).allowed : []) : null
}
