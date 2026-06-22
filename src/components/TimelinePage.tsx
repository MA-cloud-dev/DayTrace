import { useState } from 'react'
import type { TimeEntry, EntryFormData, ImportConflictStrategy, ViewMode } from '@/types'
import { useEntriesStore } from '@/store/useEntriesStore'
import { todayDateString, isOverlap } from '@/utils/time'
import { useTimelineSelection } from '@/hooks/useTimelineSelection'
import DateNavigator from './DateNavigator'
import TimelineGrid from './TimelineGrid'
import DailySummary from './DailySummary'
import EntryForm from './EntryForm'
import ConfirmDialog from './ConfirmDialog'
import NaturalLanguagePanel from './NaturalLanguagePanel'
import TemplatePanel from './TemplatePanel'
import AISettingsPanel from './AISettingsPanel'

export default function TimelinePage() {
  const [date, setDate] = useState(todayDateString())
  const entries = useEntriesStore((s) => s.getByDate(date))
  const addEntry = useEntriesStore((s) => s.addEntry)
  const updateEntry = useEntriesStore((s) => s.updateEntry)
  const deleteEntry = useEntriesStore((s) => s.deleteEntry)
  const deleteAllByDate = useEntriesStore((s) => s.deleteAllByDate)

  const [formOpen, setFormOpen] = useState(false)
  const [formMode, setFormMode] = useState<'add' | 'edit'>('add')
  const [editingEntry, setEditingEntry] = useState<TimeEntry | null>(null)
  const [prefillTimes, setPrefillTimes] = useState<{ startTime: string; endTime: string } | null>(null)
  const [pendingDelete, setPendingDelete] = useState<TimeEntry | null>(null)
  const [nlOpen, setNlOpen] = useState(false)
  const [tplOpen, setTplOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [viewMode, setViewMode] = useState<ViewMode>('precise')

  // 时间轴点击选择
  const selection = useTimelineSelection(entries)

  const openAdd = () => {
    setFormMode('add')
    setEditingEntry(null)
    setPrefillTimes(null)
    setFormOpen(true)
  }

  const openEdit = (entry: TimeEntry) => {
    setFormMode('edit')
    setEditingEntry(entry)
    setPrefillTimes(null)
    setFormOpen(true)
  }

  const openCreateFromSelection = (startTime: string, endTime: string) => {
    setFormMode('add')
    setEditingEntry(null)
    setPrefillTimes({ startTime, endTime })
    setFormOpen(true)
    selection.reset()
  }

  const handleSubmit = (data: EntryFormData) => {
    if (formMode === 'edit' && editingEntry) {
      updateEntry(editingEntry.id, data)
    } else {
      addEntry(data, date)
    }
    setFormOpen(false)
    setEditingEntry(null)
    setPrefillTimes(null)
  }

  const handleAskDelete = (entry: TimeEntry) => {
    setFormOpen(false)
    setPendingDelete(entry)
  }

  const confirmDelete = () => {
    if (pendingDelete) {
      deleteEntry(pendingDelete.id)
    }
    setPendingDelete(null)
    setEditingEntry(null)
  }

  // 自然语言批量导入（冲突覆盖：先删旧再写新）
  const handleNLImport = (items: EntryFormData[]) => {
    items.forEach((data) => {
      const conflict = entries.filter((ce) =>
        isOverlap(data.startTime, data.endTime, ce.startTime, ce.endTime),
      )
      conflict.forEach((ce) => deleteEntry(ce.id))
      addEntry(data, date)
    })
    setNlOpen(false)
  }

  // 模板导入（按冲突策略处理）
  const handleTemplateImport = (
    templateEntries: { startTime: string; endTime: string; title: string; category: TimeEntry['category']; note?: string }[],
    strategy: ImportConflictStrategy,
  ) => {
    if (strategy === 'cancel') return
    if (strategy === 'overwrite') {
      deleteAllByDate(date)
      templateEntries.forEach((te) => addEntry({ ...te, note: te.note ?? '' }, date))
      return
    }
    // skip-conflict：跳过与现有记录冲突的条目
    templateEntries.forEach((te) => {
      const conflict = entries.some((ce) =>
        isOverlap(te.startTime, te.endTime, ce.startTime, ce.endTime),
      )
      if (!conflict) {
        addEntry({ ...te, note: te.note ?? '' }, date)
      }
    })
  }

  // 时间轴点击分发：idle → 第一次点击；first-picked → 第二次点击
  // 紧凑模式不响应（TimelineGrid 内部已禁用，这里双保险）
  const handleTimelineClick = (minutes: number) => {
    if (viewMode !== 'precise') return
    if (selection.state === 'idle') {
      selection.handleFirstClick(minutes)
    } else if (selection.state === 'first-picked') {
      const result = selection.handleSecondClick(minutes)
      if (result) {
        openCreateFromSelection(result.startTime, result.endTime)
      }
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
      {/* 顶部栏 */}
      <div className="mb-5 flex items-center justify-between gap-2">
        <DateNavigator date={date} onChange={setDate} />
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="inline-flex items-center gap-1 rounded-lg border border-ink-200 px-3 py-1.5 text-sm font-medium text-ink-700 transition hover:bg-ink-100"
            aria-label="AI 设置"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09A1.65 1.65 0 0 0 15 4.6a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>
            <span className="hidden sm:inline">设置</span>
          </button>
          <button
            type="button"
            onClick={() => setNlOpen(true)}
            className="inline-flex items-center gap-1 rounded-lg border border-ink-200 px-3 py-1.5 text-sm font-medium text-ink-700 transition hover:bg-ink-100"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3a10 10 0 0 1 10 10c0 1.5-.5 2-2 2h-3a2 2 0 0 0-2 2v2a2 2 0 0 1-2 2 10 10 0 0 1-10-10A10 10 0 0 1 12 3z" />
            </svg>
            <span className="hidden sm:inline">自然语言</span>
          </button>
          <button
            type="button"
            onClick={() => setTplOpen(true)}
            className="inline-flex items-center gap-1 rounded-lg border border-ink-200 px-3 py-1.5 text-sm font-medium text-ink-700 transition hover:bg-ink-100"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="7" height="7" rx="1" />
              <rect x="14" y="3" width="7" height="7" rx="1" />
              <rect x="3" y="14" width="7" height="7" rx="1" />
              <rect x="14" y="14" width="7" height="7" rx="1" />
            </svg>
            <span className="hidden sm:inline">模板</span>
          </button>
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1 rounded-lg bg-ink-800 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-ink-900"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <path d="M12 5v14M5 12h14" />
            </svg>
            <span className="hidden sm:inline">新增记录</span>
            <span className="sm:hidden">新增</span>
          </button>
        </div>
      </div>

      {/* 选择中提示条 */}
      {selection.state === 'first-picked' ? (
        <div className="mb-3 flex items-center justify-between rounded-lg bg-ink-100 px-3 py-2 text-sm text-ink-600">
          <span>
            已选起点 {selection.preview?.startTime ?? '--:--'}，点击另一处选择结束点
          </span>
          <button
            type="button"
            onClick={selection.cancel}
            className="rounded px-2 py-0.5 text-xs text-ink-500 hover:bg-ink-200"
          >
            取消 (Esc)
          </button>
        </div>
      ) : null}

      {/* 主体：桌面端两栏，移动端单栏（概览在前） */}
      <div className="grid gap-4 lg:grid-cols-[1fr_280px] lg:gap-6 lg:items-start">
        <div className="lg:order-2 lg:sticky lg:top-6">
          <DailySummary entries={entries} date={date} />
        </div>
        <div className="lg:order-1">
          {/* 视图模式切换 */}
          <div className="mb-2 flex items-center justify-between">
            <div className="inline-flex rounded-lg border border-ink-200 bg-white p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setViewMode('precise')}
                className={`rounded-md px-3 py-1 font-medium transition ${
                  viewMode === 'precise' ? 'bg-ink-800 text-white' : 'text-ink-500 hover:text-ink-700'
                }`}
              >
                精确
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewMode('compact')
                  selection.cancel()
                }}
                className={`rounded-md px-3 py-1 font-medium transition ${
                  viewMode === 'compact' ? 'bg-ink-800 text-white' : 'text-ink-500 hover:text-ink-700'
                }`}
              >
                紧凑
              </button>
            </div>
            {viewMode === 'precise' ? (
              <span className="hidden text-xs text-ink-400 sm:inline">
                点击空白处可选择时间段
              </span>
            ) : (
              <span className="hidden text-xs text-ink-400 sm:inline">
                紧凑模式仅用于回看，切换到精确模式可编辑
              </span>
            )}
          </div>
          <div className="rounded-xl border border-ink-200 bg-white p-2 shadow-sm sm:p-3">
            <TimelineGrid
              entries={entries}
              date={date}
              viewMode={viewMode}
              onBlockClick={openEdit}
              selectionState={selection.state}
              preview={selection.preview}
              onTimelineClick={handleTimelineClick}
              onTimelineMouseMove={selection.handleMouseMove}
            />
          </div>
        </div>
      </div>

      {/* 表单弹窗 */}
      <EntryForm
        open={formOpen}
        mode={formMode}
        initialEntry={editingEntry}
        prefillTimes={prefillTimes}
        existing={entries}
        onClose={() => {
          setFormOpen(false)
          setEditingEntry(null)
          setPrefillTimes(null)
        }}
        onSubmit={handleSubmit}
        onAskDelete={handleAskDelete}
      />

      {/* 删除确认 */}
      <ConfirmDialog
        open={pendingDelete !== null}
        message={
          pendingDelete
            ? `确定删除「${pendingDelete.title}」(${pendingDelete.startTime}–${pendingDelete.endTime})？此操作不可撤销。`
            : ''
        }
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />

      {/* 自然语言面板 */}
      <NaturalLanguagePanel
        open={nlOpen}
        existing={entries}
        onClose={() => setNlOpen(false)}
        onImport={handleNLImport}
        onUpdateExisting={(entryId, data) => updateEntry(entryId, data)}
        onDeleteExisting={(entryId) => deleteEntry(entryId)}
      />

      {/* 模板面板 */}
      <TemplatePanel
        open={tplOpen}
        currentDate={date}
        currentEntries={entries}
        onClose={() => setTplOpen(false)}
        onImport={handleTemplateImport}
      />

      {/* AI 设置面板 */}
      <AISettingsPanel open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  )
}
