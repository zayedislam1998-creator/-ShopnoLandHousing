import PageTitle from '@admin/components/PageTitle'
import type { Metadata } from 'next'
import ReviewsAndTestimonialsClient from './components/ReviewsAndTestimonialsClient'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Reviews & Testimonials' }

export default function ReviewsPage() {
  return (
    <>
      <PageTitle title="Client Testimonials & Property Reviews" subName="Reviews" />
      <ReviewsAndTestimonialsClient />
    </>
  )
}
