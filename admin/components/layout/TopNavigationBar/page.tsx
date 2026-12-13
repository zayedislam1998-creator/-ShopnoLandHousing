import type { SessionUser } from '@/lib/auth'
import Form from 'next/form'
import IconifyIcon from '@admin/components/wrappers/IconifyIcon'
import LeftSideBarToggle from './components/LeftSideBarToggle'
import ProfileDropdown from './components/ProfileDropdown'
import ThemeCustomizerToggle from './components/ThemeCustomizerToggle'
import Notifications from './components/Notifications'
import ThemeModeToggle from './components/ThemeModeToggle'
import MaximizeScreen from './components/MaximizeScreen'
import { Container } from 'react-bootstrap'

const page = ({ user }: { user: SessionUser }) => {
  return (
    <header>
      <div className="topbar">
        <Container fluid>
          <div className="navbar-header">
            <div className="d-flex align-items-center gap-2">
              <LeftSideBarToggle />
              <Form className="app-search d-none d-md-block me-auto" action="/admin/property/list">
                <div className="position-relative">
                  <input type="search" name="q" className="form-control border-0" placeholder="Search properties..." autoComplete="off" />
                  <IconifyIcon icon="ri:search-line" className=" search-widget-icon" />
                </div>
              </Form>
            </div>
            <div className="d-flex align-items-center gap-1">
              <ThemeModeToggle />

              <MaximizeScreen />

              <Notifications userId={user.id} canReviewKyc={user.role === 'ADMIN'} />

              <ThemeCustomizerToggle />

              <ProfileDropdown user={user} />
            </div>
          </div>
        </Container>
      </div>
    </header>
  )
}

export default page
