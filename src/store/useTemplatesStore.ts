import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Template, TimeEntry } from '@/types'

function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

interface TemplateStore {
  templates: Template[]
  /** 把当天记录保存为模板（不含 id 和 date） */
  saveTemplate: (name: string, entries: TimeEntry[]) => void
  /** 删除模板 */
  deleteTemplate: (id: string) => void
  /** 获取全部模板（按创建时间降序） */
  getAll: () => Template[]
}

export const useTemplatesStore = create<TemplateStore>()(
  persist(
    (set, get) => ({
      templates: [],

      saveTemplate: (name, entries) =>
        set((state) => ({
          templates: [
            {
              id: uid(),
              name: name.trim(),
              createdAt: new Date().toISOString(),
              entries: entries.map((e) => ({
                startTime: e.startTime,
                endTime: e.endTime,
                title: e.title,
                category: e.category,
                note: e.note,
              })),
            },
            ...state.templates,
          ],
        })),

      deleteTemplate: (id) =>
        set((state) => ({
          templates: state.templates.filter((t) => t.id !== id),
        })),

      getAll: () =>
        get().templates.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    }),
    {
      name: 'daytrace-templates',
      version: 1,
      partialize: (state) => ({ templates: state.templates }),
    },
  ),
)
