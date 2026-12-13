import { useEffect, useState } from 'react'

const useCountdown = () => {
  const [deadline] = useState(() => {
    const currentDate = new Date()
    return currentDate.setDate(currentDate.getDate() + 4)
  })

  const [countdown, setCountdown] = useState(() => Math.max(0, deadline - Date.now()))

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown(Math.max(0, deadline - Date.now()))
    }, 1000)

    return () => {
      clearInterval(timer)
    }
  }, [deadline])

  const days = Math.floor(countdown / (1000 * 60 * 60 * 24))
  const hours = Math.floor((countdown % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
  const minutes = Math.floor((countdown % (1000 * 60 * 60)) / (1000 * 60))
  const seconds = Math.floor((countdown % (1000 * 60)) / 1000)

  return { days, hours, minutes, seconds }
}

export default useCountdown
