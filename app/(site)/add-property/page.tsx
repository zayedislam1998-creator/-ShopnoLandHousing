import { redirect } from 'next/navigation'

export default function LegacyAddPropertyRedirect() {
  redirect('/account?tab=listings')
}
