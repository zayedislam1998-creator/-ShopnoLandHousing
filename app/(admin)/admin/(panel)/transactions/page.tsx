import { redirect } from 'next/navigation'

export default function TransactionsRedirectPage() {
  redirect('/admin/finance/commissions')
}
