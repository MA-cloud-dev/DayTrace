import { addDays, formatDateLabel, isToday, todayDateString } from '@/utils/time'

interface DateNavigatorProps {
  date: string
  onChange: (date: string) => void
}

/** 顶部日期切换：前一天 / 今天 / 后一天 */
export default function DateNavigator({ date, onChange }: DateNavigatorProps) {
  const goPrev = () => onChange(addDays(date, -1))
  const goNext = () => onChange(addDays(date, 1))
  const goToday = () => onChange(todayDateString())

  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={goPrev}
        className="rounded-lg p-1.5 text-ink-500 transition hover:bg-ink-100 hover:text-ink-700"
        aria-label="前一天"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m15 18-6-6 6-6" />
        </svg>
      </button>
      <h1 className="min-w-[140px] text-center text-base font-semibold text-ink-900 sm:text-xl">
        {formatDateLabel(date)}
      </h1>
      <button
        type="button"
        onClick={goNext}
        className="rounded-lg p-1.5 text-ink-500 transition hover:bg-ink-100 hover:text-ink-700"
        aria-label="后一天"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m9 18 6-6-6-6" />
        </svg>
      </button>
      {!isToday(date) ? (
        <button
          type="button"
          onClick={goToday}
          className="ml-1 rounded-lg border border-ink-200 px-2 py-1 text-xs font-medium text-ink-600 transition hover:bg-ink-100"
        >
          回到今天
        </button>
      ) : null}
    </div>
  )
}
