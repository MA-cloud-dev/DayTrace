import { useMemo } from 'react'
import type { TimeEntry, CategoryId } from '@/types'
import { CATEGORIES, getCategory } from '@/constants/categories'
import {
  durationMinutes,
  formatDuration,
  MINUTES_PER_DAY,
} from '@/utils/time'

interface DailySummaryProps {
  entries: TimeEntry[]
}

interface SummaryItem {
  id: CategoryId
  label: string
  color: string
  minutes: number
}

export default function DailySummary({ entries }: DailySummaryProps) {
  const { recorded, unrecorded, items } = useMemo(() => {
    const byCategory = new Map<CategoryId, number>()
    let recorded = 0
    for (const e of entries) {
      const dur = durationMinutes(e.startTime, e.endTime)
      recorded += dur
      byCategory.set(e.category, (byCategory.get(e.category) ?? 0) + dur)
    }
    const items: SummaryItem[] = CATEGORIES.map((c) => ({
      id: c.id,
      label: c.label,
      color: c.color,
      minutes: byCategory.get(c.id) ?? 0,
    })).filter((it) => it.minutes > 0)
    return {
      recorded,
      unrecorded: Math.max(MINUTES_PER_DAY - recorded, 0),
      items,
    }
  }, [entries])

  const recordedPct = Math.round((recorded / MINUTES_PER_DAY) * 100)

  return (
    <aside className="rounded-xl border border-ink-200 bg-white p-4 shadow-sm">
      <h2 className="mb-3 text-sm font-semibold text-ink-700">今日概览</h2>

      {/* 已记录 / 未记录 进度条 */}
      <div className="mb-4">
        <div className="mb-1.5 flex items-baseline justify-between text-xs text-ink-500">
          <span>已记录 {formatDuration(recorded)}</span>
          <span>{recordedPct}%</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-ink-100">
          <div
            className="h-full rounded-full bg-ink-700 transition-all"
            style={{ width: `${recordedPct}%` }}
          />
        </div>
        <div className="mt-1 text-xs text-ink-400">
          未记录 {formatDuration(unrecorded)}
        </div>
      </div>

      {/* 各分类时长 */}
      <div className="space-y-1.5">
        {items.length === 0 ? (
          <p className="text-xs text-ink-400">暂无分类记录</p>
        ) : (
          items
            .sort((a, b) => b.minutes - a.minutes)
            .map((it) => {
              const cat = getCategory(it.id)
              return (
                <div key={it.id} className="flex items-center gap-2 text-xs">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: cat.color }}
                  />
                  <span className="flex-1 text-ink-600">{it.label}</span>
                  <span className="tabular-nums text-ink-500">
                    {formatDuration(it.minutes)}
                  </span>
                </div>
              )
            })
        )}
      </div>
    </aside>
  )
}
