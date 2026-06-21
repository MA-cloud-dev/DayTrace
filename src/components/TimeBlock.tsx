import { getCategory } from '@/constants/categories'
import type { TimeEntry } from '@/types'
import { toMinutes, durationMinutes, HOUR_HEIGHT } from '@/utils/time'

interface TimeBlockProps {
  entry: TimeEntry
  onClick: (entry: TimeEntry) => void
}

/**
 * 时间轴上的单个时间段块。
 * 高度由持续时间决定（由父容器通过 absolute 定位 + style 设置）。
 */
export default function TimeBlock({ entry, onClick }: TimeBlockProps) {
  const cat = getCategory(entry.category)
  const startMin = toMinutes(entry.startTime)
  const duration = durationMinutes(entry.startTime, entry.endTime)

  return (
    <button
      type="button"
      onClick={() => onClick(entry)}
      className="absolute left-0 right-0 flex w-full flex-col overflow-hidden rounded-md border-l-[3px] px-2.5 py-1.5 text-left transition hover:brightness-95"
      style={{
        top: (startMin / 60) * HOUR_HEIGHT,
        height: Math.max((duration / 60) * HOUR_HEIGHT, 22),
        backgroundColor: cat.bg,
        borderLeftColor: cat.color,
      }}
      title={`${entry.startTime} - ${entry.endTime} ${entry.title}`}
    >
      <div className="flex items-center gap-1.5">
        <span className="text-[11px] font-medium text-ink-500">
          {entry.startTime}–{entry.endTime}
        </span>
        <span
          className="inline-flex items-center rounded-full px-1.5 py-px text-[10px] font-medium leading-tight"
          style={{ backgroundColor: cat.color, color: '#fff' }}
        >
          {cat.label}
        </span>
      </div>
      <div
        className="truncate text-sm font-medium text-ink-800"
        style={{ color: cat.color }}
      >
        {entry.title}
      </div>
      {duration >= 45 && entry.note ? (
        <div className="mt-0.5 line-clamp-2 text-xs text-ink-500">{entry.note}</div>
      ) : null}
    </button>
  )
}
