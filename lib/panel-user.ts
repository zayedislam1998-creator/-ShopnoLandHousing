import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getCurrentUser, isStaffRole } from './auth'
import { authLink, returnPath } from './auth-destination'

// Layouts and pages may render concurrently. Both must resolve the same return URL.
export async function requirePanelUser() {
  const user = await getCurrentUser()
  if (!user) {
    const path = (await headers()).get('x-panel-path')
    redirect(authLink('login', returnPath({ redirectTo: path ?? '' })))
  }
  if (!isStaffRole(user.role)) redirect('/account')
  return user
}
