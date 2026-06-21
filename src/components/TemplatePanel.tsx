import { useMemo, useState } from 'react'
import type { ImportConflictStrategy, TimeEntry } from '@/types'
import { useTemplatesStore } from '@/store/useTemplatesStore'
import { isOverlap, toDateString } from '@/utils/time'
import ConfirmDialog from './ConfirmDialog'

interface TemplatePanelProps {
  open: boolean
  currentDate: string
  currentEntries: TimeEntry[]
  onClose: () => void
  /** 导入模板到当前日期 */
  onImport: (
    template: { startTime: string; endTime: string; title: string; category: TimeEntry['category']; note?: string }[],
    strategy: ImportConflictStrategy,
  ) => void
}

export default function TemplatePanel({
  open,
  currentDate,
  currentEntries,
  onClose,
  onImport,
}: TemplatePanelProps) {
  const templates = useTemplatesStore((s) => s.getAll())
  const saveTemplate = useTemplatesStore((s) => s.saveTemplate)
  const deleteTemplate = useTemplatesStore((s) => s.deleteTemplate)

  const [saveName, setSaveName] = useState('')
  const [pendingDelete, setPendingDelete] = useState<{ id: string; name: string } | null>(null)
  const [importTarget, setImportTarget] = useState<typeof templates[0] | null>(null)
  const [conflictStrategy, setConflictStrategy] = useState<ImportConflictStrategy | null>(null)

  const conflictCount = useMemo(() => {
    if (!importTarget) return 0
    return importTarget.entries.filter((te) =>
      currentEntries.some((ce) => isOverlap(te.startTime, te.endTime, ce.startTime, ce.endTime)),
    ).length
  }, [importTarget, currentEntries])

  if (!open) return null

  const handleSave = () => {
    const name = saveName.trim()
    if (!name) return
    saveTemplate(name, currentEntries)
    setSaveName('')
  }

  const handleSelectImport = (tpl: typeof templates[0]) => {
    setImportTarget(tpl)
    setConflictStrategy(null)
  }

  const handleConfirmImport = () => {
    if (!importTarget || !conflictStrategy) return
    onImport(importTarget.entries, conflictStrategy)
    setImportTarget(null)
    setConflictStrategy(null)
    onClose()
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
          <h2 className="text-base font-semibold text-ink-900">时间轴模板</h2>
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
          {/* 保存为模板 */}
          <section className="mb-5">
            <h3 className="mb-2 text-sm font-medium text-ink-700">保存当前为模板</h3>
            <p className="mb-2 text-xs text-ink-400">
              将 {currentDate} 的 {currentEntries.length} 条记录保存为模板（不保存日期）
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                value={saveName}
                onChange={(e) => setSaveName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSave()}
                placeholder="例如：考研学习日"
                maxLength={30}
                className="flex-1 rounded-lg border border-ink-200 px-3 py-2 text-sm text-ink-800 outline-none focus:border-ink-400 focus:ring-1 focus:ring-ink-300"
              />
              <button
                type="button"
                onClick={handleSave}
                disabled={!saveName.trim() || currentEntries.length === 0}
                className="rounded-lg bg-ink-800 px-4 py-2 text-sm font-medium text-white transition hover:bg-ink-900 disabled:opacity-50"
              >
                保存
              </button>
            </div>
            {currentEntries.length === 0 ? (
              <p className="mt-1.5 text-xs text-amber-600">当天无记录，无法保存模板</p>
            ) : null}
          </section>

          {/* 模板列表 */}
          <section>
            <h3 className="mb-2 text-sm font-medium text-ink-700">导入模板</h3>
            {templates.length === 0 ? (
              <p className="rounded-lg bg-ink-50 px-3 py-4 text-center text-xs text-ink-400">
                还没有保存任何模板
              </p>
            ) : (
              <ul className="space-y-2">
                {templates.map((tpl) => (
                  <li
                    key={tpl.id}
                    className="flex items-center justify-between rounded-lg border border-ink-200 px-3 py-2"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium text-ink-800">{tpl.name}</div>
                      <div className="text-xs text-ink-400">
                        {tpl.entries.length} 条 · 创建于 {toDateString(new Date(tpl.createdAt))}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleSelectImport(tpl)}
                        className="rounded-md bg-ink-100 px-2.5 py-1 text-xs font-medium text-ink-700 transition hover:bg-ink-200"
                      >
                        导入
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDelete({ id: tpl.id, name: tpl.name })}
                        className="rounded-md px-2 py-1 text-xs text-red-500 transition hover:bg-red-50"
                      >
                        删除
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      {/* 导入冲突策略选择 */}
      {importTarget ? (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4"
          onClick={() => setImportTarget(null)}
        >
          <div
            className="w-full max-w-sm rounded-xl bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="mb-2 text-base font-semibold text-ink-900">
              导入「{importTarget.name}」
            </h3>
            <p className="mb-4 text-sm text-ink-500">
              将导入 {importTarget.entries.length} 条记录到 {currentDate}
              {conflictCount > 0 ? `，其中 ${conflictCount} 条与现有记录冲突` : '，无冲突'}。
            </p>
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setConflictStrategy('overwrite')}
                className={`w-full rounded-lg border px-3 py-2 text-left text-sm transition ${
                  conflictStrategy === 'overwrite'
                    ? 'border-ink-800 bg-ink-50 text-ink-900'
                    : 'border-ink-200 text-ink-700 hover:bg-ink-50'
                }`}
              >
                <div className="font-medium">覆盖当前时间轴</div>
                <div className="text-xs text-ink-400">删除当天所有记录后导入模板</div>
              </button>
              <button
                type="button"
                onClick={() => setConflictStrategy('skip-conflict')}
                className={`w-full rounded-lg border px-3 py-2 text-left text-sm transition ${
                  conflictStrategy === 'skip-conflict'
                    ? 'border-ink-800 bg-ink-50 text-ink-900'
                    : 'border-ink-200 text-ink-700 hover:bg-ink-50'
                }`}
              >
                <div className="font-medium">仅导入不冲突部分</div>
                <div className="text-xs text-ink-400">
                  跳过 {conflictCount} 条冲突，导入其余 {Math.max(importTarget.entries.length - conflictCount, 0)} 条
                </div>
              </button>
              <button
                type="button"
                onClick={() => setConflictStrategy('cancel')}
                className={`w-full rounded-lg border px-3 py-2 text-left text-sm transition ${
                  conflictStrategy === 'cancel'
                    ? 'border-ink-800 bg-ink-50 text-ink-900'
                    : 'border-ink-200 text-ink-700 hover:bg-ink-50'
                }`}
              >
                <div className="font-medium">取消导入</div>
                <div className="text-xs text-ink-400">不做任何更改</div>
              </button>
            </div>
            <button
              type="button"
              onClick={handleConfirmImport}
              disabled={!conflictStrategy}
              className="mt-4 w-full rounded-lg bg-ink-800 px-4 py-2 text-sm font-medium text-white transition hover:bg-ink-900 disabled:opacity-50"
            >
              {conflictStrategy === 'cancel' ? '确认取消' : '确认导入'}
            </button>
          </div>
        </div>
      ) : null}

      {/* 删除模板确认 */}
      <ConfirmDialog
        open={pendingDelete !== null}
        title="删除模板"
        message={pendingDelete ? `确定删除模板「${pendingDelete.name}」？此操作不可撤销。` : ''}
        onConfirm={() => {
          if (pendingDelete) deleteTemplate(pendingDelete.id)
          setPendingDelete(null)
        }}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  )
}
