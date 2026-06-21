import { useState } from 'react'
import type { TimeEntry, EntryFormData } from '@/types'
import { useEntriesStore } from '@/store/useEntriesStore'
import { todayDateString } from '@/utils/time'
import DateHeader from './DateHeader'
import TimelineGrid from './TimelineGrid'
import DailySummary from './DailySummary'
import EntryForm from './EntryForm'
import ConfirmDialog from './ConfirmDialog'

export default function TimelinePage() {
  const date = todayDateString()
  const entries = useEntriesStore((s) => s.getByDate(date))
  const addEntry = useEntriesStore((s) => s.addEntry)
  const updateEntry = useEntriesStore((s) => s.updateEntry)
  const deleteEntry = useEntriesStore((s) => s.deleteEntry)

  const [formOpen, setFormOpen] = useState(false)
  const [formMode, setFormMode] = useState<'add' | 'edit'>('add')
  const [editingEntry, setEditingEntry] = useState<TimeEntry | null>(null)
  const [pendingDelete, setPendingDelete] = useState<TimeEntry | null>(null)

  const openAdd = () => {
    setFormMode('add')
    setEditingEntry(null)
    setFormOpen(true)
  }

  const openEdit = (entry: TimeEntry) => {
    setFormMode('edit')
    setEditingEntry(entry)
    setFormOpen(true)
  }

  const handleSubmit = (data: EntryFormData) => {
    if (formMode === 'edit' && editingEntry) {
      updateEntry(editingEntry.id, data)
    } else {
      addEntry(data, date)
    }
    setFormOpen(false)
    setEditingEntry(null)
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

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
      {/* 顶部栏 */}
      <div className="mb-5 flex items-center justify-between">
        <DateHeader date={date} />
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

      {/* 主体：桌面端两栏，移动端单栏（概览在前） */}
      <div className="grid gap-4 lg:grid-cols-[1fr_280px] lg:gap-6 lg:items-start">
        <div className="lg:order-2 lg:sticky lg:top-6">
          <DailySummary entries={entries} />
        </div>
        <div className="lg:order-1">
          <div className="rounded-xl border border-ink-200 bg-white p-2 shadow-sm sm:p-3">
            <TimelineGrid entries={entries} onBlockClick={openEdit} />
          </div>
        </div>
      </div>

      {/* 表单弹窗 */}
      <EntryForm
        open={formOpen}
        mode={formMode}
        initialEntry={editingEntry}
        existing={entries}
        onClose={() => {
          setFormOpen(false)
          setEditingEntry(null)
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
    </div>
  )
}
