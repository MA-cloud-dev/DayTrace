import { useState } from 'react'
import type { DraftEntry, EntryFormData, TimeEntry } from '@/types'
import { CATEGORIES } from '@/constants/categories'
import { parseWithAI, validateDrafts } from '@/services/aiParser'
import { TIME_STEP, formatDuration, durationMinutes } from '@/utils/time'

interface NaturalLanguagePanelProps {
  open: boolean
  existing: TimeEntry[]
  onClose: () => void
  onImport: (entries: EntryFormData[]) => void
}

export default function NaturalLanguagePanel({
  open,
  existing,
  onClose,
  onImport,
}: NaturalLanguagePanelProps) {
  const [text, setText] = useState('')
  const [drafts, setDrafts] = useState<DraftEntry[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  if (!open) return null

  const handleGenerate = async () => {
    if (!text.trim()) {
      setError('请输入内容')
      return
    }
    setLoading(true)
    setError('')
    setDrafts([])
    const result = await parseWithAI(text, existing)
    setLoading(false)
    if (result.error) {
      setError(result.error.message)
      return
    }
    setDrafts(result.drafts)
  }

  const validityMap = validateDrafts(drafts, existing)
  const hasAnyValid = Array.from(validityMap.values()).some(Boolean)

  const updateDraft = (tempId: string, patch: Partial<DraftEntry>) => {
    setDrafts((prev) => prev.map((d) => (d.tempId === tempId ? { ...d, ...patch } : d)))
  }

  const handleImport = () => {
    const valid = drafts.filter((d) => validityMap.get(d.tempId))
    onImport(
      valid.map((d) => ({
        startTime: d.startTime,
        endTime: d.endTime,
        title: d.title,
        category: d.category,
        note: d.note ?? '',
      })),
    )
    setText('')
    setDrafts([])
    setError('')
  }

  const handleReset = () => {
    setDrafts([])
    setError('')
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl bg-white shadow-xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 头部 */}
        <div className="flex items-center justify-between border-b border-ink-100 px-5 py-3">
          <h2 className="text-base font-semibold text-ink-900">自然语言记录</h2>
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

        <div className="flex-1 overflow-y-auto p-5">
          {/* 输入区 */}
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="例如：早上11点到下午2点吃饭和休息，下午学习线性代数，晚上学习计算机网络。"
            rows={3}
            disabled={loading || drafts.length > 0}
            className="w-full resize-none rounded-lg border border-ink-200 px-3 py-2 text-sm text-ink-800 outline-none focus:border-ink-400 focus:ring-1 focus:ring-ink-300 disabled:bg-ink-50"
          />

          {error ? (
            <div className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
              {error}
            </div>
          ) : null}

          {/* 操作区 */}
          <div className="mt-3 flex gap-2">
            {drafts.length === 0 ? (
              <button
                type="button"
                onClick={handleGenerate}
                disabled={loading || !text.trim()}
                className="flex-1 rounded-lg bg-ink-800 px-4 py-2 text-sm font-medium text-white transition hover:bg-ink-900 disabled:opacity-50"
              >
                {loading ? '解析中…' : '生成时间块'}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleReset}
                  className="rounded-lg border border-ink-200 px-4 py-2 text-sm font-medium text-ink-600 transition hover:bg-ink-100"
                >
                  重新生成
                </button>
                <button
                  type="button"
                  onClick={handleImport}
                  disabled={!hasAnyValid}
                  className="flex-1 rounded-lg bg-ink-800 px-4 py-2 text-sm font-medium text-white transition hover:bg-ink-900 disabled:opacity-50"
                >
                  确认导入（{drafts.filter((d) => validityMap.get(d.tempId)).length}/{drafts.length}）
                </button>
              </>
            )}
          </div>

          {/* 草稿列表 */}
          {drafts.length > 0 ? (
            <div className="mt-4 space-y-2">
              <p className="text-xs text-ink-500">
                共 {drafts.length} 条草稿，红色为冲突项（导入时自动跳过），可编辑时间和标题后导入。
              </p>
              {drafts.map((d) => {
                const valid = validityMap.get(d.tempId)
                return (
                  <div
                    key={d.tempId}
                    className={`rounded-lg border p-3 ${
                      valid ? 'border-ink-200 bg-white' : 'border-red-300 bg-red-50'
                    }`}
                  >
                    <div className="mb-2 flex items-center gap-2">
                      <input
                        type="time"
                        step={TIME_STEP * 60}
                        value={d.startTime}
                        onChange={(e) => updateDraft(d.tempId, { startTime: e.target.value })}
                        className="rounded border border-ink-200 px-2 py-1 text-xs text-ink-700 outline-none focus:border-ink-400"
                      />
                      <span className="text-xs text-ink-400">→</span>
                      <input
                        type="time"
                        step={TIME_STEP * 60}
                        value={d.endTime}
                        onChange={(e) => updateDraft(d.tempId, { endTime: e.target.value })}
                        className="rounded border border-ink-200 px-2 py-1 text-xs text-ink-700 outline-none focus:border-ink-400"
                      />
                      <span className="ml-auto text-xs tabular-nums text-ink-400">
                        {formatDuration(durationMinutes(d.startTime, d.endTime))}
                      </span>
                    </div>
                    <input
                      type="text"
                      value={d.title}
                      onChange={(e) => updateDraft(d.tempId, { title: e.target.value })}
                      className="mb-2 w-full rounded border border-ink-200 px-2 py-1 text-sm text-ink-800 outline-none focus:border-ink-400"
                    />
                    <div className="flex flex-wrap gap-1">
                      {CATEGORIES.map((cat) => {
                        const selected = d.category === cat.id
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => updateDraft(d.tempId, { category: cat.id })}
                            className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium transition"
                            style={{
                              backgroundColor: selected ? cat.bg : '#fff',
                              borderColor: selected ? cat.color : '#d9d9de',
                              color: selected ? cat.color : '#5c5c66',
                            }}
                          >
                            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: cat.color }} />
                            {cat.label}
                          </button>
                        )
                      })}
                    </div>
                    {d.warning ? (
                      <p className="mt-1.5 text-xs text-amber-600">⚠ {d.warning}</p>
                    ) : null}
                    {!valid ? (
                      <p className="mt-1.5 text-xs text-red-500">与已有记录冲突，导入时将跳过</p>
                    ) : null}
                  </div>
                )
              })}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}
