import { useEffect, useState } from 'react'
import { CATEGORIES } from '@/constants/categories'
import type { EntryFormData, TimeEntry, CategoryId } from '@/types'
import { validateEntry } from '@/utils/validation'
import { TIME_STEP } from '@/utils/time'

interface EntryFormProps {
  open: boolean
  /** 'add' 新增 / 'edit' 编辑 */
  mode: 'add' | 'edit'
  /** 编辑时传入的原始记录 */
  initialEntry?: TimeEntry | null
  /** 新增模式下预填的时间范围（来自时间轴点击选择） */
  prefillTimes?: { startTime: string; endTime: string } | null
  /** 同一天的已有记录（用于重叠校验） */
  existing: TimeEntry[]
  onClose: () => void
  onSubmit: (data: EntryFormData) => void
  /** 编辑模式下点击删除按钮的回调 */
  onAskDelete?: (entry: TimeEntry) => void
}

const EMPTY_FORM: EntryFormData = {
  startTime: '09:00',
  endTime: '10:00',
  title: '',
  category: 'study',
  note: '',
}

export default function EntryForm({
  open,
  mode,
  initialEntry,
  prefillTimes,
  existing,
  onClose,
  onSubmit,
  onAskDelete,
}: EntryFormProps) {
  const [form, setForm] = useState<EntryFormData>(EMPTY_FORM)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // 打开时根据模式初始化表单
  useEffect(() => {
    if (!open) return
    setError('')
    setSubmitting(false)
    if (mode === 'edit' && initialEntry) {
      setForm({
        startTime: initialEntry.startTime,
        endTime: initialEntry.endTime,
        title: initialEntry.title,
        category: initialEntry.category,
        note: initialEntry.note ?? '',
      })
    } else if (mode === 'add' && prefillTimes) {
      // 时间轴点击选择创建：预填时间，标题留空
      setForm({
        startTime: prefillTimes.startTime,
        endTime: prefillTimes.endTime,
        title: '',
        category: 'study',
        note: '',
      })
    } else {
      setForm(EMPTY_FORM)
    }
  }, [open, mode, initialEntry, prefillTimes])

  // ESC 关闭
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const update = <K extends keyof EntryFormData>(key: K, value: EntryFormData[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    setError('')
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const result = validateEntry(form, existing, mode === 'edit' ? initialEntry?.id : undefined)
    if (!result.valid) {
      setError(result.error)
      return
    }
    setSubmitting(true)
    onSubmit(form)
  }

  const isEdit = mode === 'edit'

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-white p-5 shadow-xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-ink-900">
            {isEdit ? '编辑记录' : '新增记录'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-ink-400 transition hover:bg-ink-100 hover:text-ink-600"
            aria-label="关闭"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* 时间范围 */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-ink-600">
                开始时间
              </label>
              <input
                type="time"
                step={TIME_STEP * 60}
                value={form.startTime}
                onChange={(e) => update('startTime', e.target.value)}
                className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm text-ink-800 outline-none focus:border-ink-400 focus:ring-1 focus:ring-ink-300"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-ink-600">
                结束时间
              </label>
              <input
                type="time"
                step={TIME_STEP * 60}
                value={form.endTime}
                onChange={(e) => update('endTime', e.target.value)}
                className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm text-ink-800 outline-none focus:border-ink-400 focus:ring-1 focus:ring-ink-300"
              />
            </div>
          </div>

          {/* 标题 */}
          <div>
            <label className="mb-1 block text-xs font-medium text-ink-600">
              做了什么 <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => update('title', e.target.value)}
              placeholder="例如：复习计算机网络"
              maxLength={60}
              className="w-full rounded-lg border border-ink-200 px-3 py-2 text-sm text-ink-800 outline-none focus:border-ink-400 focus:ring-1 focus:ring-ink-300"
            />
          </div>

          {/* 分类 */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-ink-600">分类</label>
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((cat) => {
                const selected = form.category === cat.id
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => update('category', cat.id as CategoryId)}
                    className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition"
                    style={{
                      backgroundColor: selected ? cat.bg : '#fff',
                      borderColor: selected ? cat.color : '#d9d9de',
                      color: selected ? cat.color : '#5c5c66',
                    }}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: cat.color }}
                    />
                    {cat.label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* 备注 */}
          <div>
            <label className="mb-1 block text-xs font-medium text-ink-600">
              备注 <span className="text-ink-400">(可选)</span>
            </label>
            <textarea
              value={form.note}
              onChange={(e) => update('note', e.target.value)}
              placeholder="补充说明"
              rows={2}
              maxLength={200}
              className="w-full resize-none rounded-lg border border-ink-200 px-3 py-2 text-sm text-ink-800 outline-none focus:border-ink-400 focus:ring-1 focus:ring-ink-300"
            />
          </div>

          {/* 错误提示 */}
          {error ? (
            <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
              {error}
            </div>
          ) : null}

          {/* 操作按钮 */}
          <div className="flex items-center justify-between gap-2 pt-1">
            {isEdit && onAskDelete ? (
              <button
                type="button"
                onClick={() => initialEntry && onAskDelete(initialEntry)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-red-500 transition hover:bg-red-50"
              >
                删除
              </button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg px-4 py-2 text-sm font-medium text-ink-600 transition hover:bg-ink-100"
              >
                取消
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-ink-800 px-4 py-2 text-sm font-medium text-white transition hover:bg-ink-900 disabled:opacity-50"
              >
                {isEdit ? '保存' : '添加'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
