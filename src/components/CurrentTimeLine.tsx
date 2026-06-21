import { useEffect, useState } from 'react'
import { HOUR_HEIGHT, currentMinutes, fromMinutes } from '@/utils/time'

/**
 * 当前时间横线。仅用于今天的时间轴。
 * 每分钟刷新一次位置。
 */
export default function CurrentTimeLine() {
  const [now, setNow] = useState(currentMinutes())

  useEffect(() => {
    const timer = setInterval(() => setNow(currentMinutes()), 60_000)
    return () => clearInterval(timer)
  }, [])

  return (
    <div
      className="pointer-events-none absolute inset-x-0 z-20 flex items-center"
      style={{ top: (now / 60) * HOUR_HEIGHT }}
    >
      <span className="-translate-y-1/2 rounded bg-red-500 px-1.5 py-0.5 text-[10px] font-medium text-white shadow">
        当前 {fromMinutes(now)}
      </span>
      <div className="h-px flex-1 bg-red-500" />
    </div>
  )
}
