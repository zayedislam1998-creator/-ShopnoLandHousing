'use client'
import { Suspense } from 'react'
import { ToastContainer } from 'react-toastify'
import { LayoutProvider } from '@admin/context/useLayoutContext'
import { NotificationProvider } from '@admin/context/useNotificationContext'
import { ChildrenType } from '@admin/types/component-props'

const AppProvidersWrapper = ({ children }: ChildrenType) => {
  return (
    <Suspense fallback={null}>
      <LayoutProvider>
        <NotificationProvider>
          {children}
          <ToastContainer theme="colored" />
        </NotificationProvider>
      </LayoutProvider>
    </Suspense>
  )
}

export default AppProvidersWrapper
