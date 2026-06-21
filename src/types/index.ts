// 系统类型定义

/** 支持的分类标识，与 constants/categories.ts 中的 CATEGORIES 一一对应 */
export type CategoryId =
  | 'study'
  | 'work'
  | 'life'
  | 'rest'
  | 'entertainment'
  | 'social'
  | 'sport'
  | 'other'

/** 一条时间段记录 */
export interface TimeEntry {
  id: string
  /** 归属日期，格式 YYYY-MM-DD */
  date: string
  /** 开始时间，格式 HH:mm */
  startTime: string
  /** 结束时间，格式 HH:mm */
  endTime: string
  /** 标题，必填 */
  title: string
  /** 分类，对应 CategoryId */
  category: CategoryId
  /** 备注，可选 */
  note?: string
}

/** 分类配置 */
export interface Category {
  id: CategoryId
  /** 中文标签 */
  label: string
  /** 主色 hex */
  color: string
  /** 时间块背景色（带透明度） */
  bg: string
  /** 时间块边框色 */
  border: string
}

/** 表单数据（新增/编辑复用） */
export interface EntryFormData {
  startTime: string
  endTime: string
  title: string
  category: CategoryId
  note: string
}

/** 校验结果 */
export interface ValidationResult {
  valid: boolean
  /** 错误信息，valid 为 true 时为空字符串 */
  error: string
}

/** 自然语言/AI 生成的草稿（未写入时间轴前） */
export interface DraftEntry {
  tempId: string
  startTime: string
  endTime: string
  title: string
  category: CategoryId
  note?: string
  /** AI/解析器给出的提示，例如模糊时间段处理说明 */
  warning?: string
}

/** AI 解析结果 */
export interface AIParseResult {
  drafts: DraftEntry[]
  /** 失败时附带错误信息 */
  error?: { code: 'no_key' | 'network' | 'invalid_json' | 'empty'; message: string }
}

/** 时间轴模板 */
export interface Template {
  id: string
  name: string
  createdAt: string
  entries: Array<{
    startTime: string
    endTime: string
    title: string
    category: CategoryId
    note?: string
  }>
}

/** 视图模式 */
export type ViewMode = 'precise' | 'compact'

/** 模板导入冲突策略 */
export type ImportConflictStrategy = 'cancel' | 'overwrite' | 'skip-conflict'
