import type { Metadata } from 'next'
import PeopleDashboard from '../PeopleDashboard'

export const metadata: Metadata = { title: 'Customer Dashboard' }

export default function CustomerPage() {
  return <PeopleDashboard view="customer" />
}
