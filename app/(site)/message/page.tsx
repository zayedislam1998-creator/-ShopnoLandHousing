import { redirect } from 'next/navigation'

export default function LegacyMessageRedirect() {
  redirect('/account?tab=inquiries')
}
