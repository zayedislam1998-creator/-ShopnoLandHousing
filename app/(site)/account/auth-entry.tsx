import AuthPortalForm from '@/components/account/AuthPortalForm'
import { getOperationsAccess } from '@/lib/operations/access'
import { getCurrentUser } from '@/lib/auth'
import { destinationFor, returnPath } from '@/lib/auth-destination'
import { getRequestOrigin } from '@/lib/request-origin'
import { redirect } from 'next/navigation'

export type AuthPageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> }

export default async function AuthEntry({ mode, searchParams }: AuthPageProps & { mode: 'login' | 'register' }) {
  const [user, query, origin] = await Promise.all([getCurrentUser(), searchParams, getRequestOrigin()])
  const redirectTo = returnPath(query, origin)
  const target = user && destinationFor(user.role, redirectTo, user.role === 'AGENT' ? (await getOperationsAccess()).allowed : [])
  if (target) redirect(target)

  return <AuthPortalForm mode={mode} redirectTo={redirectTo} />
}
