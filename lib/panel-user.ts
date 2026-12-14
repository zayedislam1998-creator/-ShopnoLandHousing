import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getCurrentUser, isStaffRole } from './auth'
import { authLink, returnPath } from './auth-destination'
import { getRequestOrigin } from './request-origin'

// Layouts and pages may render concurrently. Both must resolve the same return URL.
export async function requirePanelUser() {
  const user = await getCurrentUser()
  if (!user) {
    const [hdrs, origin] = await Promise.all([headers(), getRequestOrigin()])
    const path = hdrs.get('x-panel-path')
    redirect(authLink('login', returnPath({ redirectTo: path ?? '' }, origin)))
  }
  if (!isStaffRole(user.role)) redirect('/account')
  return user
}
