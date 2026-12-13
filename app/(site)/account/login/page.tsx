import AuthEntry, { type AuthPageProps } from '../auth-entry'

export const metadata = { title: 'Sign In — ShopnoLand Housing' }

export default function AccountPage({ searchParams }: AuthPageProps) {
  return <AuthEntry mode="login" searchParams={searchParams} />
}
