import type { TimeEntry } from '@/types'
import { HOUR_HEIGHT } from '@/utils/time'
import TimeBlock from './TimeBlock'

interface TimelineGridProps {
  entries: TimeEntry[]
  onBlockClick: (entry: TimeEntry) => void
}

/**
 * 24 小时纵向时间轴。
 * 左侧小时刻度（每小时一条），每 30 分钟浅分割线。
 * 右侧区域为时间块容器，时间块用 absolute 定位。
 */
export default function TimelineGrid({ entries, onBlockClick }: TimelineGridProps) {
  // 0-23 共 24 个小时刻度
  const hours = Array.from({ length: 25 }, (_, i) => i)

  return (
    <div className="flex">
      {/* 左侧小时刻度列 */}
      <div className="relative w-12 shrink-0 select-none sm:w-14" style={{ height: HOUR_HEIGHT * 24 }}>
        {hours.map((h) => (
          <div
            key={h}
            className="absolute right-1 -translate-y-1/2 text-xs tabular-nums text-ink-400"
            style={{ top: h * HOUR_HEIGHT }}
          >
            {String(h).padStart(2, '0')}:00
          </div>
        ))}
      </div>

      {/* 右侧时间块区域 */}
      <div
        className="relative flex-1 border-l border-ink-200"
        style={{ height: HOUR_HEIGHT * 24 }}
      >
        {/* 背景刻度线 */}
        {hours.map((h) => (
          <div key={`h-${h}`} className="absolute inset-x-0 border-t border-ink-200" style={{ top: h * HOUR_HEIGHT }} />
        ))}
        {/* 每 30 分钟浅分割线 */}
        {hours.slice(0, 24).map((h) => (
          <div
            key={`m-${h}`}
            className="absolute inset-x-0 border-t border-dashed border-ink-100"
            style={{ top: h * HOUR_HEIGHT + HOUR_HEIGHT / 2 }}
          />
        ))}

        {/* 空状态提示（仅当无记录时） */}
        {entries.length === 0 ? (
          <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 px-4 text-center text-sm text-ink-400">
            今天还没有记录，点击右上角「新增记录」开始吧
          </div>
        ) : null}

        {/* 时间块 */}
        {entries.map((entry) => (
          <TimeBlock key={entry.id} entry={entry} onClick={onBlockClick} />
        ))}
      </div>
    </div>
  )
}
