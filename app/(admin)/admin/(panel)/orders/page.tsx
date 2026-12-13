import { redirect } from 'next/navigation'

export default function OrdersRedirectPage() {
  redirect('/admin/sales/deals')
}
