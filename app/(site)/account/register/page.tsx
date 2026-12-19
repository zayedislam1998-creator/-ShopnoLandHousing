import AuthEntry, { type AuthPageProps } from '../auth-entry'

export const metadata = { title: 'Create Account — Shopno Green City Ltd.' }

export default function AccountPage({ searchParams }: AuthPageProps) {
  return <AuthEntry mode="register" searchParams={searchParams} />
}
