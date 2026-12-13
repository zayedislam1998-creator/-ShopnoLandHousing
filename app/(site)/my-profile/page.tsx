import { redirect } from 'next/navigation'

export default function LegacyMyProfileRedirect() {
  redirect('/account?tab=profile')
}
