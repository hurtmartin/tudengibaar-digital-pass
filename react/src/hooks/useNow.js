import { useEffect, useState } from 'react'

// The current time, refreshed every 30 s, so "now" chips, "over" states and the DJ player follow the clock
export function useNow() {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(timer)
  }, [])
  return now
}
