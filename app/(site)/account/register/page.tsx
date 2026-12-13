import AuthEntry, { type AuthPageProps } from '../auth-entry'

export const metadata = { title: 'Create Account — ShopnoLand Housing' }

export default function AccountPage({ searchParams }: AuthPageProps) {
  return <AuthEntry mode="register" searchParams={searchParams} />
}
