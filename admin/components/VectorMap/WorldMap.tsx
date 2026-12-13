'use client'

import dynamic from 'next/dynamic'

// jsVectorMap reads Element and window while the module loads.
export default dynamic(() => import('./WorldMapCanvas'), { ssr: false })
