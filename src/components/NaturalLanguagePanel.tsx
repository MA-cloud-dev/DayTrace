import { useState } from 'react'
import type { ChatMessage, DraftEntry, EntryFormData, TimeEntry, ChangeLevel } from '@/types'
import { CATEGORIES } from '@/constants/categories'
import { parseWithAI, validateDrafts } from '@/services/aiParser'
import { formatDuration, durationMinutes } from '@/utils/time'

interface NaturalLanguagePanelProps {
  open: boolean
  existing: TimeEntry[]
  onClose: () => void
  onImport: (entries: EntryFormData[]) => void
  /** 修改已保存记录的回调 */
  onUpdateExisting?: (entryId: string, data: EntryFormData) => void
  onDeleteExisting?: (entryId: string) => void
}

export default function NaturalLanguagePanel({
  open,
  existing,
  onClose,
  onImport,
  onUpdateExisting,
  onDeleteExisting,
}: NaturalLanguagePanelProps) {
  const [text, setText] = useState('')
  const [drafts, setDrafts] = useState<DraftEntry[]>([])
  // 后台维护对话历史（不展示），供 AI 多轮理解上下文
  const [history, setHistory] = useState<ChatMessage[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  if (!open) return null

  const validityMap = validateDrafts(drafts, existing)
  // 是否首次：以有无对话历史为准，而非草稿是否为空
  // （用户可能删完了所有草稿，但仍在多轮对话中）
  const isFirstRound = history.length === 0

  const handleSend = async () => {
    if (!text.trim()) {
      setError('请输入内容')
      return
    }
    setLoading(true)
    setError('')
    const result = await parseWithAI({
      text,
      existing,
      currentDrafts: drafts,
      history,
    })
    setLoading(false)

    if (result.error) {
      setError(result.error.message)
      return
    }

    // 更新草稿
    setDrafts(result.drafts)

    // 处理针对已保存记录的操作（直接写入时间轴）
    if (result.savedOperations && result.savedOperations.length > 0) {
      for (const op of result.savedOperations) {
        if (op.type === 'delete' && op.entryId && onDeleteExisting) {
          onDeleteExisting(op.entryId)
        } else if (op.type === 'update' && op.entryId && onUpdateExisting) {
          const orig = existing.find((e) => e.id === op.entryId)
          if (!orig) continue
          const level: ChangeLevel = op.level ?? 'title'
          let merged: EntryFormData
          if (level === 'time') {
            merged = { startTime: op.startTime ?? orig.startTime, endTime: op.endTime ?? orig.endTime, title: orig.title, category: orig.category, note: orig.note ?? '' }
          } else if (level === 'title') {
            merged = { startTime: orig.startTime, endTime: orig.endTime, title: op.title ?? orig.title, category: op.category ?? orig.category, note: '' }
          } else {
            merged = { startTime: orig.startTime, endTime: orig.endTime, title: orig.title, category: orig.category, note: op.note ?? orig.note ?? '' }
          }
          onUpdateExisting(op.entryId, merged)
        }
      }
    }

    // 追加对话历史（后台维护，不展示）
    setHistory((prev) => [
      ...prev,
      { role: 'user', content: text },
      { role: 'assistant', content: JSON.stringify(result.operations ?? []) },
    ])
    // 清空输入框，等待下一轮
    setText('')
  }

  const updateDraft = (tempId: string, patch: Partial<DraftEntry>) => {
    setDrafts((prev) => prev.map((d) => (d.tempId === tempId ? { ...d, ...patch } : d)))
  }

  const handleImport = () => {
    // 全部导入，冲突的由 TimelinePage 做覆盖处理（先删旧再加新）
    onImport(
      drafts.map((d) => ({
        startTime: d.startTime,
        endTime: d.endTime,
        title: d.title,
        category: d.category,
        note: d.note ?? '',
      })),
    )
    handleReset()
  }

  /** 重置整个对话：清空草稿+历史+输入 */
  const handleReset = () => {
    setDrafts([])
    setHistory([])
    setText('')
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
          <div>
            <h2 className="text-base font-semibold text-ink-900">自然语言记录</h2>
            <p className="text-xs text-ink-400">
              {isFirstRound
                ? '描述一天做了什么，AI 生成时间块草稿'
                : `已生成 ${drafts.length} 条草稿，可继续输入修改`}
            </p>
          </div>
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
          {/* 输入区（不再因有草稿而禁用，支持多轮） */}
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                e.preventDefault()
                handleSend()
              }
            }}
            placeholder={
              isFirstRound
                ? '例如：早上11点到下午2点吃饭和休息，下午学习线性代数，晚上学习计算机网络。'
                : '例如：线代推迟到下午3点开始 / 线代做了第三章习题 / 删掉吃饭那个'
            }
            rows={3}
            disabled={loading}
            className="w-full resize-none rounded-lg border border-ink-200 px-3 py-2 text-sm text-ink-800 outline-none focus:border-ink-400 focus:ring-1 focus:ring-ink-300 disabled:bg-ink-50"
          />

          {error ? (
            <div className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
              {error}
            </div>
          ) : null}

          {/* 操作按钮区 */}
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={handleSend}
              disabled={loading || !text.trim()}
              className="flex-1 rounded-lg bg-ink-800 px-4 py-2 text-sm font-medium text-white transition hover:bg-ink-900 disabled:opacity-50"
            >
              {loading
                ? '解析中…'
                : isFirstRound
                  ? '生成时间块'
                  : '继续修改'}
            </button>
            {!isFirstRound ? (
              <>
                <button
                  type="button"
                  onClick={handleReset}
                  className="rounded-lg border border-ink-200 px-4 py-2 text-sm font-medium text-ink-600 transition hover:bg-ink-100"
                >
                  重置
                </button>
                <button
                  type="button"
                  onClick={handleImport}
                  disabled={drafts.length === 0}
                  className="rounded-lg bg-ink-700 px-4 py-2 text-sm font-medium text-white transition hover:bg-ink-800 disabled:opacity-50"
                >
                  确认导入
                </button>
              </>
            ) : null}
          </div>

          {/* 草稿列表 */}
          {drafts.length > 0 ? (
            <div className="mt-4 space-y-2">
              <p className="text-xs text-ink-500">
                共 {drafts.length} 条草稿，红色为冲突项（导入时自动跳过）。可继续输入修改，或直接编辑下方字段。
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
                        step={60}
                        value={d.startTime}
                        onChange={(e) => updateDraft(d.tempId, { startTime: e.target.value })}
                        className="rounded border border-ink-200 px-2 py-1 text-xs text-ink-700 outline-none focus:border-ink-400"
                      />
                      <span className="text-xs text-ink-400">→</span>
                      <input
                        type="time"
                        step={60}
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
                    {d.note ? (
                      <p className="mt-1.5 text-xs text-ink-500">备注：{d.note}</p>
                    ) : null}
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
