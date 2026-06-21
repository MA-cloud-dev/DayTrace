import type { Category, CategoryId } from '@/types'

/** 默认 8 个分类及其配色 */
export const CATEGORIES: Category[] = [
  {
    id: 'study',
    label: '学习',
    color: '#2563eb',
    bg: '#dbeafe',
    border: '#93c5fd',
  },
  {
    id: 'work',
    label: '工作',
    color: '#16a34a',
    bg: '#dcfce7',
    border: '#86efac',
  },
  {
    id: 'life',
    label: '生活',
    color: '#ea580c',
    bg: '#ffedd5',
    border: '#fdba74',
  },
  {
    id: 'rest',
    label: '休息',
    color: '#0891b2',
    bg: '#cffafe',
    border: '#67e8f9',
  },
  {
    id: 'entertainment',
    label: '娱乐',
    color: '#dc2626',
    bg: '#fee2e2',
    border: '#fca5a5',
  },
  {
    id: 'social',
    label: '社交',
    color: '#9333ea',
    bg: '#f3e8ff',
    border: '#d8b4fe',
  },
  {
    id: 'sport',
    label: '运动',
    color: '#ca8a04',
    bg: '#fef9c3',
    border: '#fde047',
  },
  {
    id: 'other',
    label: '其他',
    color: '#6b7280',
    bg: '#f3f4f6',
    border: '#d1d5db',
  },
]

/** id -> Category 的映射，便于查找 */
export const CATEGORY_MAP: Record<CategoryId, Category> = CATEGORIES.reduce(
  (acc, c) => {
    acc[c.id] = c
    return acc
  },
  {} as Record<CategoryId, Category>,
)

/** 获取分类配置 */
export function getCategory(id: CategoryId): Category {
  return CATEGORY_MAP[id]
}
