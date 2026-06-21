import { getCategory } from '@/constants/categories'
import type { TimeEntry } from '@/types'
import { toMinutes, durationMinutes, formatDuration, HOUR_HEIGHT } from '@/utils/time'

interface TimeBlockProps {
  entry: TimeEntry
  onClick: (entry: TimeEntry) => void
}

/**
 * 时间轴上的单个时间段块（精确模式）。
 * 高度由持续时间决定（由父容器通过 absolute 定位 + style 设置）。
 * 信息层级：
 * 1. 第一行：时间范围 + 分类标签 + 时长
 * 2. 第二行：标题（加粗、分类色）
 * 3. 第三行：备注（弱化，仅长时段显示）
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
      {/* 第一行：时间范围 + 分类标签 + 时长 */}
      <div className="flex items-center gap-1.5">
        <span className="text-[11px] font-medium tabular-nums text-ink-500">
          {entry.startTime}–{entry.endTime}
        </span>
        <span
          className="inline-flex items-center rounded-full px-1.5 py-px text-[10px] font-medium leading-tight"
          style={{ backgroundColor: cat.color, color: '#fff' }}
        >
          {cat.label}
        </span>
        <span className="ml-auto text-[10px] tabular-nums text-ink-400">
          {formatDuration(duration)}
        </span>
      </div>
      {/* 第二行：标题 */}
      <div
        className="truncate text-sm font-semibold"
        style={{ color: cat.color }}
      >
        {entry.title}
      </div>
      {/* 第三行：备注（弱化，仅长时段显示） */}
      {duration >= 45 && entry.note ? (
        <div className="mt-0.5 line-clamp-2 text-xs text-ink-400">{entry.note}</div>
      ) : null}
    </button>
  )
}
