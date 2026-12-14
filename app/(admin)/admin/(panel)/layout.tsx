import ContentUpdateListener from '@/components/common/ContentUpdateListener'
import AuthProtectionWrapper from '@admin/components/wrappers/AuthProtectionWrapper'
import AdminMobileBottomNav from '@admin/components/layout/AdminMobileBottomNav'
import Footer from '@admin/components/layout/Footer'
import TopNavigationBar from '@admin/components/layout/TopNavigationBar/page'
import VerticalNavigationBar from '@admin/components/layout/VerticalNavigationBar/page'
import { ChildrenType } from '@admin/types/component-props'
import { getCurrentSession } from '@/lib/auth'
import { requirePanelUser } from '@/lib/panel-user'
import { Suspense } from 'react'
import { Container } from 'react-bootstrap'

const AdminPanelLayout = async ({ children }: ChildrenType) => {
  const user = await requirePanelUser()
  const session = await getCurrentSession()

  return (
    <AuthProtectionWrapper ownerId={user.id} session={session}>
      <ContentUpdateListener />
      <div className="wrapper">
        <Suspense fallback={<div style={{ height: 70 }} />}>
          <TopNavigationBar user={user} />
        </Suspense>
        <VerticalNavigationBar role={user.role} />
        <div className="page-content">
          <Container fluid>{children}</Container>
          <Footer />
        </div>
        <AdminMobileBottomNav />
      </div>
    </AuthProtectionWrapper>
  )
}

export default AdminPanelLayout
