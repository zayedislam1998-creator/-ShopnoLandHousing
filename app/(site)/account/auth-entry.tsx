import AuthPortalForm from '@/components/account/AuthPortalForm'
import { getOperationsAccess } from '@/lib/operations/access'
import { getCurrentUser } from '@/lib/auth'
import { destinationFor, returnPath } from '@/lib/auth-destination'
import { redirect } from 'next/navigation'

export type AuthPageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> }

export default async function AuthEntry({ mode, searchParams }: AuthPageProps & { mode: 'login' | 'register' }) {
  const [user, query] = await Promise.all([getCurrentUser(), searchParams])
  const redirectTo = returnPath(query)
  const target = user && destinationFor(user.role, redirectTo, user.role === 'AGENT' ? (await getOperationsAccess()).allowed : [])
  if (target) redirect(target)

  return <AuthPortalForm mode={mode} redirectTo={redirectTo} />
}
