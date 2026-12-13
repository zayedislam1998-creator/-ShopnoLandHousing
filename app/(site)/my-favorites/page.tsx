import { redirect } from 'next/navigation'

export default function LegacyMyFavoritesRedirect() {
  redirect('/account?tab=favorites')
}
