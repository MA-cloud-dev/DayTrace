import { formatDateLabel } from '@/utils/time'

interface DateHeaderProps {
  date: string
}

/** 顶部日期显示：2026-06-21 今天 */
export default function DateHeader({ date }: DateHeaderProps) {
  return (
    <header className="flex items-baseline gap-2">
      <h1 className="text-xl font-semibold text-ink-900 sm:text-2xl">
        {formatDateLabel(date)}
      </h1>
      <span className="text-sm text-ink-400">Daytrace</span>
    </header>
  )
}
