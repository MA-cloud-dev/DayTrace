import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { TimeEntry, EntryFormData } from '@/types'
import { todayDateString } from '@/utils/time'

/** 生成唯一 id */
function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

/**
 * 首次加载时写入的今日示例记录，帮助用户理解用法。
 * 仅在 localStorage 无持久化数据时生效。
 */
function createSampleEntries(): TimeEntry[] {
  const date = todayDateString()
  return [
    {
      id: uid(),
      date,
      startTime: '09:00',
      endTime: '10:30',
      title: '复习计算机网络',
      category: 'study',
    },
    {
      id: uid(),
      date,
      startTime: '12:00',
      endTime: '13:00',
      title: '午餐',
      category: 'life',
    },
    {
      id: uid(),
      date,
      startTime: '14:00',
      endTime: '15:30',
      title: '整理项目周报',
      category: 'work',
    },
    {
      id: uid(),
      date,
      startTime: '20:00',
      endTime: '21:30',
      title: '看电影',
      category: 'entertainment',
    },
  ]
}

interface EntryStore {
  entries: TimeEntry[]
  /** 新增一条记录 */
  addEntry: (data: EntryFormData, date: string) => void
  /** 编辑已有记录（id 和 date 保持不变） */
  updateEntry: (id: string, data: EntryFormData) => void
  /** 删除一条记录 */
  deleteEntry: (id: string) => void
  /** 获取指定日期的全部记录（按开始时间升序） */
  getByDate: (date: string) => TimeEntry[]
  /** 删除指定日期的所有记录（模板覆盖导入用） */
  deleteAllByDate: (date: string) => void
  /** 清空所有记录 */
  clearAll: () => void
}

export const useEntriesStore = create<EntryStore>()(
  persist(
    (set, get) => ({
      entries: createSampleEntries(),

      addEntry: (data, date) =>
        set((state) => ({
          entries: [
            ...state.entries,
            {
              id: uid(),
              date,
              startTime: data.startTime,
              endTime: data.endTime,
              title: data.title.trim(),
              category: data.category,
              note: data.note.trim() || undefined,
            },
          ],
        })),

      updateEntry: (id, data) =>
        set((state) => ({
          entries: state.entries.map((e) =>
            e.id === id
              ? {
                  ...e,
                  startTime: data.startTime,
                  endTime: data.endTime,
                  title: data.title.trim(),
                  category: data.category,
                  note: data.note.trim() || undefined,
                }
              : e,
          ),
        })),

      deleteEntry: (id) =>
        set((state) => ({
          entries: state.entries.filter((e) => e.id !== id),
        })),

      getByDate: (date) =>
        get()
          .entries.filter((e) => e.date === date)
          .sort((a, b) => a.startTime.localeCompare(b.startTime)),

      deleteAllByDate: (date) =>
        set((state) => ({
          entries: state.entries.filter((e) => e.date !== date),
        })),

      clearAll: () => set({ entries: [] }),
    }),
    {
      name: 'daytrace-store',
      version: 1,
      // 只持久化 entries 数据，不持久化方法
      partialize: (state) => ({ entries: state.entries }),
    },
  ),
)
