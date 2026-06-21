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
  /** 本次执行的操作指令（用于 UI 反馈，空表示首次纯生成） */
  operations?: AIEntryOperation[]
  /** 针对已保存记录的操作（前端分发到 store） */
  savedOperations?: AIEntryOperation[]
  /** 失败时附带错误信息 */
  error?: { code: 'no_key' | 'network' | 'invalid_json' | 'empty'; message: string }
}

/** 修改层级（仅 update 操作有意义） */
export type ChangeLevel = 'time' | 'title' | 'note'

/** AI 返回的单条操作指令 */
export interface AIEntryOperation {
  /** 操作类型 */
  type: 'add' | 'update' | 'delete'
  /** update/delete 时指明目标草稿的 tempId（refId 解析后填入） */
  tempId?: string
  /** update/delete 时指明已保存记录的 entryId（AI 通过 entryId 字段直接返回） */
  entryId?: string
  /** 修改层级（仅 update 有意义） */
  level?: ChangeLevel
  /** 字段（add/update 按需提供） */
  startTime?: string
  endTime?: string
  title?: string
  category?: CategoryId
  note?: string
  warning?: string
}

/** 对话消息（后台维护历史，不展示） */
export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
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
