import type {
  AIEntryOperation as Op,
  AIParseResult,
  ChangeLevel,
  ChatMessage,
  DraftEntry,
  TimeEntry,
} from '@/types'
import { CATEGORIES } from '@/constants/categories'
import { isOverlap } from '@/utils/time'

const API_KEY = import.meta.env.VITE_DEEPSEEK_API_KEY as string | undefined
const BASE_URL =
  (import.meta.env.VITE_DEEPSEEK_BASE_URL as string | undefined) ??
  'https://api.deepseek.com'
const MODEL = (import.meta.env.VITE_DEEPSEEK_MODEL as string | undefined) ?? 'deepseek-chat'

/** 生成草稿 tempId */
function tempId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `draft-${crypto.randomUUID()}`
  }
  return `draft-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/
/** 结束时间额外允许 24:00 */
const END_TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$|^24:00$/
const VALID_CATEGORIES = CATEGORIES.map((c) => c.id)

/** 构建 system prompt，注入分类表、模糊时段、操作指令格式、修改层级、few-shot 示例 */
function buildSystemPrompt(): string {
  const categoryList = CATEGORIES.map((c) => `- ${c.id}（${c.label}）`).join('\n')
  return `你是个人时间记录助手，负责把用户自然语言解析为时间块操作指令。

可用分类：${categoryList}

模糊时段默认值：早上08:00-11:00 上午09:00-12:00 中午12:00-14:00 下午14:00-18:00 晚上19:00-22:00

═══ 最重要的规则 ═══
每次用户输入都会附带"当前草稿列表"。判断逻辑：
- 当前草稿为"无" → 生成模式：解析描述，返回 add 操作
- 当前草稿非空 → 修改模式：用户几乎总是想修改已有草稿，必须从列表中锁定目标，返回 update/delete 操作。只有在用户明确说"重新生成""全部替换"时才用 add。

═══ 修改模式：如何锁定草稿 ═══
草稿列表用序号标注，如 [1] [2] [3]。已保存记录用 [已保存1] [已保存2] 标注并附带 entryId。
用户用自然语言提到某个活动，你通过关键词匹配找到对应条目：
- "线代""那个学习"→ 找标题含相关词的草稿或已保存记录
- "下午的"→ 找时间在下午的草稿
匹配到草稿后，在 update/delete 的 refId 字段填该序号（字符串，如 "2"）。
匹配到已保存记录后，在 update/delete 的 entryId 字段填该 entryId 值（字符串，如 "abc123"）。

═══ 修改层级（update 操作的 level 字段）═══
- time：用户提到时间变化（推迟/提前/改到/延长）。提供 startTime/endTime，保留原标题分类。
- title：用户要替换活动性质（改成/换成/改为）。提供 title 和 category，保留原时间，清空备注。
- note：用户提供补充细节。提供 note，保留原时间标题分类。

═══ 输出格式 ═══
只输出 JSON：{"operations":[...]}
- add: {type:"add", startTime, endTime, title, category, note, warning}
- update: {type:"update", refId:"2", level:"time", startTime, endTime}  或  {type:"update", entryId:"abc", level:"title", title, category}
- delete: {type:"delete", refId:"1"}  或  {type:"delete", entryId:"abc"}

═══ 示例 ═══

【生成模式】
当前草稿：无
已有时间轴记录：无

【修改模式-改草稿】
当前草稿：
[1] 11:00-14:00 [life] 吃饭和休息
[2] 14:00-16:00 [study] 学习线性代数
用户：把线代改成操作系统
输出：{"operations":[{"type":"update","refId":"2","level":"title","title":"学习操作系统","category":"study"}]}

【修改模式-改已保存记录】
已有时间轴记录：
[已保存1] entryId=abc 14:00-16:00 [study] 学习线性代数
用户：把下午线代改成操作系统
输出：{"operations":[{"type":"update","entryId":"abc","level":"title","title":"学习操作系统","category":"study"}]}

【修改模式-改已保存记录的时间】
已有时间轴记录：
[已保存1] entryId=abc 14:00-16:00 [study] 学习线性代数
用户：线代推迟到下午3点
输出：{"operations":[{"type":"update","entryId":"abc","level":"time","startTime":"15:00","endTime":"16:00"}]}

规则：时间格式 HH:mm 24小时制。结束晚于开始。模糊推断加 warning。`
}

/** 把已有时间轴记录格式化为 prompt 上下文（含 entryId 供 AI 引用） */
function formatExistingForPrompt(existing: TimeEntry[]): string {
  if (existing.length === 0) return '无'
  return existing
    .map(
      (e, i) =>
        `[已保存${i + 1}] entryId=${e.id} ${e.startTime}-${e.endTime} [${e.category}] ${e.title}${e.note ? `（备注:${e.note}）` : ''}`,
    )
    .join('\n')
}

/** 把当前草稿列表格式化为 prompt 上下文（用短序号供 AI 引用，不暴露长 UUID） */
function formatDraftsForPrompt(drafts: DraftEntry[]): string {
  if (drafts.length === 0) return '无'
  return drafts
    .map(
      (d, i) =>
        `[${i + 1}] ${d.startTime}-${d.endTime} [${d.category}] ${d.title}${d.note ? `（备注:${d.note}）` : ''}`,
    )
    .join('\n')
}

/** 校验 AI 返回的单条 add 操作字段，不合法返回 null */
function normalizeAddOp(raw: Record<string, unknown>): Op | null {
  const startTime = typeof raw.startTime === 'string' ? raw.startTime.trim() : ''
  const endTime = typeof raw.endTime === 'string' ? raw.endTime.trim() : ''
  const title = typeof raw.title === 'string' ? raw.title.trim() : ''
  if (!TIME_RE.test(startTime) || !END_TIME_RE.test(endTime) || !title) return null
  const categoryRaw = typeof raw.category === 'string' ? raw.category : 'other'
  const category = VALID_CATEGORIES.includes(categoryRaw as DraftEntry['category'])
    ? (categoryRaw as DraftEntry['category'])
    : 'other'
  const note = typeof raw.note === 'string' && raw.note.trim() ? raw.note.trim() : undefined
  const warning =
    typeof raw.warning === 'string' && raw.warning.trim() ? raw.warning.trim() : undefined
  return { type: 'add', startTime, endTime, title, category, note, warning }
}

/** 校验 update 操作（refId 为短序号字符串，entryId 为已保存记录的真实 id） */
function normalizeUpdateOp(raw: Record<string, unknown>): Op | null {
  const refId = typeof raw.refId === 'string' ? raw.refId.trim() : (typeof raw.tempId === 'string' ? raw.tempId.trim() : '')
  const entryId = typeof raw.entryId === 'string' ? raw.entryId.trim() : ''
  if (!refId && !entryId) return null
  const levelRaw = typeof raw.level === 'string' ? raw.level : ''
  const level: ChangeLevel | undefined =
    levelRaw === 'time' || levelRaw === 'title' || levelRaw === 'note' ? levelRaw : undefined
  if (!level) return null

  const op: Op = { type: 'update', level }
  if (refId) op.tempId = refId
  if (entryId) op.entryId = entryId
  if (typeof raw.startTime === 'string' && TIME_RE.test(raw.startTime.trim())) {
    op.startTime = raw.startTime.trim()
  }
  if (typeof raw.endTime === 'string' && END_TIME_RE.test(raw.endTime.trim())) {
    op.endTime = raw.endTime.trim()
  }
  if (typeof raw.title === 'string' && raw.title.trim()) op.title = raw.title.trim()
  const categoryRaw = typeof raw.category === 'string' ? raw.category : ''
  if (VALID_CATEGORIES.includes(categoryRaw as DraftEntry['category'])) {
    op.category = categoryRaw as DraftEntry['category']
  }
  if (typeof raw.note === 'string') op.note = raw.note.trim()
  if (typeof raw.warning === 'string') op.warning = raw.warning.trim()
  return op
}

/** 校验 delete 操作（refId 为短序号字符串，entryId 为已保存记录的真实 id） */
function normalizeDeleteOp(raw: Record<string, unknown>): Op | null {
  const refId = typeof raw.refId === 'string' ? raw.refId.trim() : (typeof raw.tempId === 'string' ? raw.tempId.trim() : '')
  const entryId = typeof raw.entryId === 'string' ? raw.entryId.trim() : ''
  if (!refId && !entryId) return null
  const op: Op = { type: 'delete' }
  if (refId) op.tempId = refId
  if (entryId) op.entryId = entryId
  return op
}

/** 把 AI 返回的原始数组规范化为合法操作列表 */
function normalizeOperations(rawArr: unknown[]): Op[] {
  const ops: Op[] = []
  for (const raw of rawArr) {
    if (typeof raw !== 'object' || raw === null) continue
    const r = raw as Record<string, unknown>
    const type = typeof r.type === 'string' ? r.type : ''
    let op: Op | null = null
    if (type === 'add') op = normalizeAddOp(r)
    else if (type === 'update') op = normalizeUpdateOp(r)
    else if (type === 'delete') op = normalizeDeleteOp(r)
    if (op) ops.push(op)
  }
  return ops
}

/**
 * 把操作指令应用到当前草稿列表，返回新列表。
 * - add: 追加新草稿
 * - update: 按 tempId 找到并合并字段（level 决定覆盖范围）
 * - delete: 按 tempId 移除
 * 未被操作涉及的草稿原样保留。
 */
export function applyOperations(
  drafts: DraftEntry[],
  operations: Op[],
): DraftEntry[] {
  let result = [...drafts]

  for (const op of operations) {
    if (op.type === 'add') {
      result.push({
        tempId: tempId(),
        startTime: op.startTime!,
        endTime: op.endTime!,
        title: op.title!,
        category: op.category ?? 'other',
        note: op.note || undefined,
        warning: op.warning || undefined,
      })
    } else if (op.type === 'update') {
      const idx = result.findIndex((d) => d.tempId === op.tempId)
      if (idx === -1) continue // tempId 不存在，跳过
      const old = result[idx]
      let updated: DraftEntry
      if (op.level === 'time') {
        // 改时间：保留标题/分类/备注
        updated = {
          ...old,
          startTime: op.startTime ?? old.startTime,
          endTime: op.endTime ?? old.endTime,
        }
      } else if (op.level === 'title') {
        // 改性质：保留时间，更新标题/分类，清空备注
        updated = {
          ...old,
          title: op.title ?? old.title,
          category: op.category ?? old.category,
          note: undefined,
        }
      } else {
        // level === 'note'：补备注，保留其余
        updated = { ...old, note: op.note ?? old.note }
      }
      result = result.map((d, i) => (i === idx ? updated : d))
    } else if (op.type === 'delete') {
      result = result.filter((d) => d.tempId !== op.tempId)
    }
  }

  return result
}

interface ParseWithAIParams {
  text: string
  existing: TimeEntry[]
  /** 当前面板上的草稿（二次对话时非空） */
  currentDrafts: DraftEntry[]
  /** 对话历史（多轮上下文） */
  history: ChatMessage[]
}

/**
 * 调用 DeepSeek API 解析自然语言。
 * 支持多轮：首次生成草稿，二次针对已有草稿进行增/改/删。
 * 失败时返回 error，不抛异常。
 */
export async function parseWithAI(params: ParseWithAIParams): Promise<AIParseResult> {
  const { text, existing, currentDrafts, history } = params
  const trimmed = text.trim()
  if (!trimmed) {
    return { drafts: [], error: { code: 'empty', message: '请输入内容' } }
  }

  if (!API_KEY) {
    return {
      drafts: [],
      error: {
        code: 'no_key',
        message:
          '未配置 API Key。请在 .env.local 中设置 VITE_DEEPSEEK_API_KEY，或使用「新增记录」手动创建。',
      },
    }
  }

  const userPrompt = `用户输入：${trimmed}\n\n当前草稿：\n${formatDraftsForPrompt(currentDrafts)}\n\n已有时间轴记录：${formatExistingForPrompt(existing)}`

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 30_000)

  try {
    const res = await fetch(`${BASE_URL}/chat/completions`, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${API_KEY}`,
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [
          { role: 'system', content: buildSystemPrompt() },
          ...history,
          { role: 'user', content: userPrompt },
        ],
        response_format: { type: 'json_object' },
        temperature: 0.1,
      }),
    })

    clearTimeout(timeout)

    if (!res.ok) {
      const errText = await res.text().catch(() => '')
      return {
        drafts: [],
        error: {
          code: 'network',
          message: `请求失败（${res.status}）${errText ? `：${errText.slice(0, 100)}` : ''}`,
        },
      }
    }

    const data = await res.json()
    const content = data?.choices?.[0]?.message?.content
    if (typeof content !== 'string') {
      return {
        drafts: [],
        error: { code: 'invalid_json', message: 'AI 返回格式异常，请重试' },
      }
    }

    let parsed: unknown
    try {
      parsed = JSON.parse(content)
    } catch {
      return {
        drafts: [],
        error: { code: 'invalid_json', message: 'AI 返回的内容无法解析为 JSON，请重试' },
      }
    }

    const rawOps = (parsed as Record<string, unknown>)?.operations
    if (!Array.isArray(rawOps)) {
      return {
        drafts: [],
        error: { code: 'invalid_json', message: 'AI 返回的数据结构不正确，请重试' },
      }
    }

    const operations = normalizeOperations(rawOps)
    if (operations.length === 0) {
      return {
        drafts: [],
        error: {
          code: 'invalid_json',
          message: '未能解析出有效操作，请尝试更明确的描述',
        },
      }
    }

    // 把 AI 返回的短序号 refId 转换回真实 tempId
    // 建立映射：序号字符串 "1" → 真实 tempId
    const refToTempId = new Map<string, string>()
    currentDrafts.forEach((d, i) => {
      refToTempId.set(String(i + 1), d.tempId)
    })
    const resolvedOps: Op[] = operations.map((op) => {
      if ((op.type === 'update' || op.type === 'delete') && op.tempId && !op.entryId) {
        const realTempId = refToTempId.get(op.tempId)
        return realTempId ? { ...op, tempId: realTempId } : op
      }
      return op
    })

    // 分离：草稿操作（有 tempId 且无 entryId）vs 已保存记录操作（有 entryId）
    const draftOps = resolvedOps.filter((op) => op.type === 'add' || (op.tempId && !op.entryId))
    const savedOps = resolvedOps.filter((op) => op.entryId)

    // 应用草稿操作
    const newDrafts = applyOperations(currentDrafts, draftOps)
    if (newDrafts.length === 0 && currentDrafts.length === 0 && savedOps.length === 0) {
      // 首次生成但没有任何有效草稿 → 真正的错误
      return {
        drafts: [],
        operations: resolvedOps,
        savedOperations: savedOps,
        error: {
          code: 'invalid_json',
          message: '未能从描述中解析出有效时间块，请尝试更详细的描述',
        },
      }
    }

    return { drafts: newDrafts, operations: resolvedOps, savedOperations: savedOps }
  } catch (err) {
    clearTimeout(timeout)
    if (err instanceof DOMException && err.name === 'AbortError') {
      return {
        drafts: [],
        error: { code: 'network', message: '请求超时，请检查网络后重试' },
      }
    }
    return {
      drafts: [],
      error: {
        code: 'network',
        message: `网络请求失败：${err instanceof Error ? err.message : '未知错误'}`,
      },
    }
  }
}

/**
 * 校验草稿列表：草稿之间不能冲突，且不能与已有记录冲突。
 * 返回每条草稿是否有效。
 */
export function validateDrafts(
  drafts: DraftEntry[],
  existing: TimeEntry[],
): Map<string, boolean> {
  const result = new Map<string, boolean>()
  drafts.forEach((d) => {
    const conflictExisting = existing.some((e) =>
      isOverlap(d.startTime, d.endTime, e.startTime, e.endTime),
    )
    const conflictDraft = drafts.some(
      (other) =>
        other.tempId !== d.tempId &&
        isOverlap(d.startTime, d.endTime, other.startTime, other.endTime),
    )
    result.set(d.tempId, !conflictExisting && !conflictDraft)
  })
  return result
}
