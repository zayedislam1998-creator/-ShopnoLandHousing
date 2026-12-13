'use client'
import { useState, useEffect } from 'react'

const useViewPort = () => {
  const [width, setWidth] = useState<number>(1280)
  const [height, setHeight] = useState<number>(800)

  useEffect(() => {
    const handleWindowResize = () => {
      setWidth(window.innerWidth)
      setHeight(window.innerHeight)
    }

    handleWindowResize()
    window.addEventListener('resize', handleWindowResize)
    return () => window.removeEventListener('resize', handleWindowResize)
  }, [])
  return { width, height }
}

export default useViewPort
