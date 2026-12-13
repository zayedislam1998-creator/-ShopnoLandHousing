import LogoBox from '@admin/components/LogoBox'
import React from 'react'
import HoverMenuToggle from './components/HoverMenuToggle'
import SimplebarReactClient from '@admin/components/wrappers/SimplebarReactClient'
import AppMenu from './components/AppMenu'
import { getMenuItems } from '@admin/helpers/Manu'

import { getOperationsAccess } from '@/lib/operations/access'

const page = async ({ role }: {role:string}) => {
  const {allowed}=await getOperationsAccess()
  const menuItems = getMenuItems(role, allowed)
  return (
    <div className="main-nav" id="leftside-menu-container">
      <LogoBox />
      <HoverMenuToggle />
      <SimplebarReactClient className="scrollbar" data-simplebar>
        <AppMenu menuItems={menuItems} />
      </SimplebarReactClient>
    </div>
  )
}

export default page
