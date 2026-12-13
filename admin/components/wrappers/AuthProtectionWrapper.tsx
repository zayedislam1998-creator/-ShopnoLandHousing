'use client'
import type { Session } from 'next-auth'
import { SessionProvider, useSession } from 'next-auth/react'
import Link from 'next/link'
import { Suspense } from 'react'

import type { ChildrenType } from '@admin/types/component-props'
import FallbackLoading from '../FallbackLoading'

const STAFF_ROLES = new Set(['ADMIN', 'AGENT'])

function AuthProtectionWrapper({ children, ownerId, session }: ChildrenType & { ownerId: string; session: Session | null }) {
  return (
    <SessionProvider session={session} refetchOnWindowFocus={false} refetchInterval={0}>
      <StaffSession ownerId={ownerId}>{children}</StaffSession>
    </SessionProvider>
  )
}

function StaffSession({ children, ownerId }: ChildrenType & { ownerId: string }) {
  const { data: session, status } = useSession()
  const role = (session?.user as { role?: string } | undefined)?.role ?? ''
  const isStaff = STAFF_ROLES.has(role)
  const currentId = (session?.user as { id?: string } | undefined)?.id

  if (status === 'loading') return <FallbackLoading />
  if (status === 'unauthenticated') {
    return <div role="alert" className="p-4">You are signed out. <Link href="/account/login">Sign in</Link></div>
  }
  if (!isStaff || currentId !== ownerId) {
    return <div role="alert" className="p-4">Account changed. <Link href="/account/login">Open your dashboard</Link></div>
  }

  return <Suspense fallback={<FallbackLoading />}>{children}</Suspense>
}

export default AuthProtectionWrapper
