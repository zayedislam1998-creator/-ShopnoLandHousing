import type { Metadata } from 'next'
import PeopleDashboard from '../PeopleDashboard'

export const metadata: Metadata = { title: 'Agent Dashboard' }

export default function AgentPage() {
  return <PeopleDashboard view="agent" />
}
