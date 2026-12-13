'use client'

import { useSiteSettings } from '@/components/common/SiteSettingsProvider'
import { Col, Container, Row } from 'react-bootstrap'
import Link from 'next/link'
import { currentYear } from '@admin/context/constants'

const Footer = () => {
  const { siteName } = useSiteSettings()
  return (
    <footer className="footer">
      <Container fluid>
        <Row>
          <Col xs={12} className="text-center">
            {currentYear} &copy;{' '}
            <Link href="/admin/dashboards/analytics" className="fw-semibold footer-text text-decoration-none">
              {siteName}
            </Link>{' '}
            &mdash; Real Estate &amp; Property Management System
          </Col>
        </Row>
      </Container>
    </footer>
  )
}

export default Footer
