import { useMemo, useRef } from 'react'
import type { TimeEntry, ViewMode } from '@/types'
import {
  HOUR_HEIGHT,
  MINUTES_PER_DAY,
  currentMinutes,
  durationMinutes,
  formatDuration,
  isToday,
  pixelToMinutes,
  toMinutes,
} from '@/utils/time'
import { getCategory } from '@/constants/categories'
import type { SelectionPreview } from '@/hooks/useTimelineSelection'
import TimeBlock from './TimeBlock'
import CurrentTimeLine from './CurrentTimeLine'

interface TimelineGridProps {
  entries: TimeEntry[]
  date: string
  viewMode: ViewMode
  onBlockClick: (entry: TimeEntry) => void
  /** 点击选择状态 */
  selectionState: 'idle' | 'first-picked' | 'done'
  preview: SelectionPreview | null
  onTimelineClick: (minutes: number) => void
  onTimelineMouseMove: (minutes: number) => void
}

interface Gap {
  startMin: number
  endMin: number
}

/** 紧凑模式常量 */
const COMPACT_BLOCK_HEIGHT = 48
const COMPACT_GAP_HEIGHT = 12

/**
 * 24 小时纵向时间轴。
 * 精确模式：按真实时间比例展示，支持点击选择创建。
 * 紧凑模式：空白折叠、块固定高，仅用于回看，禁用点击选择。
 */
export default function TimelineGrid({
  entries,
  date,
  viewMode,
  onBlockClick,
  selectionState,
  preview,
  onTimelineClick,
  onTimelineMouseMove,
}: TimelineGridProps) {
  const gridRef = useRef<HTMLDivElement>(null)
  const today = isToday(date)
  const nowMin = today ? currentMinutes() : MINUTES_PER_DAY
  const isCompact = viewMode === 'compact'
  const interactive = !isCompact // 紧凑模式禁用点击选择

  // 计算未记录的空白区间（截止到当前时间或全天）
  const gaps = useMemo<Gap[]>(() => {
    const sorted = [...entries].sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime))
    const result: Gap[] = []
    let cursor = 0
    for (const e of sorted) {
      const s = toMinutes(e.startTime)
      if (s > cursor) result.push({ startMin: cursor, endMin: Math.min(s, nowMin) })
      cursor = Math.max(cursor, toMinutes(e.endTime))
      if (cursor >= nowMin) break
    }
    if (cursor < nowMin) result.push({ startMin: cursor, endMin: nowMin })
    return result.filter((g) => g.endMin > g.startMin)
  }, [entries, nowMin])

  // 点击位置 → 分钟数
  const getMinutesFromEvent = (e: React.MouseEvent): number => {
    if (!gridRef.current) return 0
    const rect = gridRef.current.getBoundingClientRect()
    return Math.max(0, Math.min(pixelToMinutes(e.clientY, rect.top), MINUTES_PER_DAY))
  }

  const isClickingBlank = (e: React.MouseEvent): boolean => {
    return e.target === e.currentTarget || (e.target as HTMLElement).dataset.gridBackground === 'true'
  }

  const handleGridClick = (e: React.MouseEvent) => {
    if (!interactive) return
    if (!isClickingBlank(e)) return
    onTimelineClick(getMinutesFromEvent(e))
  }

  const handleGridMouseMove = (e: React.MouseEvent) => {
    if (!interactive || selectionState !== 'first-picked') return
    if (!isClickingBlank(e)) return
    onTimelineMouseMove(getMinutesFromEvent(e))
  }

  if (isCompact) {
    return (
      <CompactTimeline
        entries={entries}
        gaps={gaps}
        today={today}
        onBlockClick={onBlockClick}
      />
    )
  }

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
        ref={gridRef}
        className="relative flex-1 cursor-crosshair border-l border-ink-200"
        style={{ height: HOUR_HEIGHT * 24 }}
        onClick={handleGridClick}
        onMouseMove={handleGridMouseMove}
        data-grid-background="true"
      >
        {/* 背景刻度线（每小时） */}
        {hours.map((h) => (
          <div
            key={`h-${h}`}
            data-grid-background="true"
            className="absolute inset-x-0 border-t border-ink-200"
            style={{ top: h * HOUR_HEIGHT }}
          />
        ))}
        {/* 每 30 分钟浅分割线 */}
        {hours.slice(0, 24).map((h) => (
          <div
            key={`m-${h}`}
            data-grid-background="true"
            className="absolute inset-x-0 border-t border-dashed border-ink-100"
            style={{ top: h * HOUR_HEIGHT + HOUR_HEIGHT / 2 }}
          />
        ))}

        {/* 未记录空白块（浅灰虚线） */}
        {gaps.map((g, i) => {
          const top = (g.startMin / 60) * HOUR_HEIGHT
          const height = Math.max(((g.endMin - g.startMin) / 60) * HOUR_HEIGHT, 2)
          return (
            <div
              key={`gap-${i}`}
              data-grid-background="true"
              className="pointer-events-none absolute inset-x-0 border border-dashed border-ink-200/70 bg-ink-50/60"
              style={{ top, height }}
            />
          )
        })}

        {/* 空状态提示（仅当无记录且非选择中） */}
        {entries.length === 0 && selectionState === 'idle' ? (
          <div
            data-grid-background="true"
            className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 px-4 text-center text-sm text-ink-400"
          >
            点击空白处选择时间段，或用右上角「新增记录」
          </div>
        ) : null}

        {/* 选择中的半透明预览块 */}
        {preview && selectionState === 'first-picked' ? (
          <PreviewBlock preview={preview} />
        ) : null}

        {/* 当前时间线（仅今天） */}
        {today ? <CurrentTimeLine /> : null}

        {/* 已有时间块 */}
        {entries.map((entry) => (
          <TimeBlock key={entry.id} entry={entry} onClick={onBlockClick} />
        ))}
      </div>
    </div>
  )
}

/** 选择中的预览块，冲突时变红 */
function PreviewBlock({ preview }: { preview: SelectionPreview }) {
  const startMin = toMinutes(preview.startTime)
  const endMin = toMinutes(preview.endTime)
  const height = Math.max(((endMin - startMin) / 60) * HOUR_HEIGHT, 6)
  return (
    <div
      className={`pointer-events-none absolute inset-x-0 z-10 rounded-md border-2 ${
        preview.hasConflict
          ? 'border-red-400 bg-red-100/70'
          : 'border-ink-400 bg-ink-300/30'
      }`}
      style={{ top: (startMin / 60) * HOUR_HEIGHT, height }}
    >
      <div className="px-2 py-1 text-xs font-medium">
        {preview.hasConflict ? (
          <span className="text-red-600">时间冲突，无法保存</span>
        ) : (
          <span className="text-ink-600">
            {preview.startTime}–{preview.endTime}
          </span>
        )}
      </div>
    </div>
  )
}

/**
 * 紧凑模式时间轴。
 * 空白折叠为固定小高度，时间块固定高度，按时间顺序垂直排列。
 * 不支持点击选择创建，仅支持点击块查看。
 */
function CompactTimeline({
  entries,
  gaps,
  today,
  onBlockClick,
}: {
  entries: TimeEntry[]
  gaps: Gap[]
  today: boolean
  onBlockClick: (entry: TimeEntry) => void
}) {
  const sorted = useMemo(
    () => [...entries].sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime)),
    [entries],
  )

  // 把块和空白交替排列
  type Item =
    | { kind: 'block'; entry: TimeEntry }
    | { kind: 'gap'; startMin: number; endMin: number }

  const items = useMemo<Item[]>(() => {
    const result: Item[] = []
    let cursor = 0
    for (const e of sorted) {
      const s = toMinutes(e.startTime)
      if (s > cursor) {
        const g = gaps.find((gap) => gap.startMin === cursor && gap.endMin === s)
        if (g) result.push({ kind: 'gap', startMin: g.startMin, endMin: g.endMin })
      }
      result.push({ kind: 'block', entry: e })
      cursor = toMinutes(e.endTime)
    }
    // 末尾空白
    if (cursor < (today ? currentMinutes() : MINUTES_PER_DAY)) {
      const lastGap = gaps.find((g) => g.startMin >= cursor)
      if (lastGap) result.push({ kind: 'gap', startMin: lastGap.startMin, endMin: lastGap.endMin })
    }
    return result
  }, [sorted, gaps, today])

  return (
    <div className="flex gap-2">
      {/* 左侧无刻度，节省空间 */}
      <div className="flex-1 space-y-1">
        {items.length === 0 ? (
          <p className="py-8 text-center text-sm text-ink-400">今天还没有记录</p>
        ) : (
          items.map((item, i) => {
            if (item.kind === 'gap') {
              const dur = item.endMin - item.startMin
              return (
                <div
                  key={`gap-${i}`}
                  className="flex items-center gap-2 rounded border border-dashed border-ink-200 bg-ink-50/40 px-2 py-1"
                  style={{ height: COMPACT_GAP_HEIGHT }}
                >
                  <span className="text-[10px] text-ink-400">
                    {formatMin(item.startMin)}–{formatMin(item.endMin)}
                  </span>
                  <span className="text-[10px] text-ink-300">空白 {formatDuration(dur)}</span>
                </div>
              )
            }
            return (
              <CompactBlock key={`blk-${i}`} entry={item.entry} onClick={onBlockClick} />
            )
          })
        )}
      </div>
    </div>
  )
}

/** 紧凑模式时间块：固定高度，显示真实时间+时长 */
function CompactBlock({
  entry,
  onClick,
}: {
  entry: TimeEntry
  onClick: (e: TimeEntry) => void
}) {
  const cat = getCategory(entry.category)
  const dur = durationMinutes(entry.startTime, entry.endTime)
  return (
    <button
      type="button"
      onClick={() => onClick(entry)}
      className="flex w-full items-center gap-2 overflow-hidden rounded-md border-l-[3px] px-2.5 py-1.5 text-left transition hover:brightness-95"
      style={{ height: COMPACT_BLOCK_HEIGHT, backgroundColor: cat.bg, borderLeftColor: cat.color }}
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] tabular-nums text-ink-500">
            {entry.startTime}–{entry.endTime}
          </span>
          <span className="text-[10px] text-ink-400">·</span>
          <span className="text-[10px] tabular-nums text-ink-400">{formatDuration(dur)}</span>
        </div>
        <div className="truncate text-sm font-medium" style={{ color: cat.color }}>
          {entry.title}
        </div>
      </div>
    </button>
  )
}

/** 分钟数转 HH:mm */
function formatMin(m: number): string {
  const h = Math.floor(m / 60)
  const mm = m % 60
  return `${String(h).padStart(2, '0')}:${String(mm).padStart(2, '0')}`
}
