import { redirect } from 'next/navigation'

export default function LegacyMyPropertyRedirect() {
  redirect('/account?tab=listings')
}
