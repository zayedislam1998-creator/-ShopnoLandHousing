import { useEffect, useState } from 'react'
export const useFetchData = <DataType>(fn: () => Promise<DataType>) => {
  const [data, setData] = useState<DataType>()
  useEffect(() => {
    let active = true
    const fetchData = async () => {
      const fetchedData = await fn()
      if (active) setData(fetchedData)
    }
    void fetchData().catch(() => { if (active) setData(undefined) })
    return () => { active = false }
  }, [fn])

  return data
}
