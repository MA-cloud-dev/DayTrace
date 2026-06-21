import type { AIParseResult, DraftEntry, TimeEntry } from '@/types'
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

/** 构建 system prompt，注入分类表、模糊时段默认值、JSON schema */
function buildSystemPrompt(): string {
  const categoryList = CATEGORIES.map((c) => `- ${c.id}（${c.label}）`).join('\n')
  return `你是一个个人时间记录助手。用户会描述一天中做了什么，你需要把描述解析成结构化的时间段列表。

可用分类（只允许以下值）：
${categoryList}

模糊时段默认值（当用户没给具体时间时使用）：
- 早上：08:00-11:00
- 上午：09:00-12:00
- 中午：12:00-14:00
- 下午：14:00-18:00
- 晚上：19:00-22:00

规则：
1. 识别"X点到Y点"这类明确时间，直接使用。
2. 识别"早上/上午/中午/下午/晚上"等模糊时段，使用上面的默认值。
3. 根据活动内容推断分类（学习类→study，吃饭洗漱通勤→life，睡觉休息→rest，游戏娱乐→entertainment，聊天聚会→social，运动健身→sport，工作开会→work，其他→other）。
4. 必须避开用户提供的"已有记录"时间段，如果默认时段与已有记录冲突，在该时段内顺延到不冲突的位置。
5. 对模糊推断的时间，在 warning 字段说明，例如"下午已按 14:00-18:00 处理，可手动修改"。
6. 时间格式统一为 "HH:mm"，24 小时制。
7. 结束时间必须晚于开始时间。

只输出 JSON，格式如下，不要输出任何其他内容：
{
  "entries": [
    {
      "startTime": "09:00",
      "endTime": "10:30",
      "title": "复习计算机网络",
      "category": "study",
      "note": "",
      "warning": ""
    }
  ]
}`
}

/** 把已有记录格式化为 prompt 中的提示文本 */
function formatExistingForPrompt(existing: TimeEntry[]): string {
  if (existing.length === 0) return '当前没有任何已有记录。'
  return existing
    .map((e) => `${e.startTime}-${e.endTime}「${e.title}」`)
    .join('，')
}

/** 校验 AI 返回的单条数据格式，不合法则规范化 */
function normalizeDraft(raw: unknown): DraftEntry | null {
  if (typeof raw !== 'object' || raw === null) return null
  const r = raw as Record<string, unknown>
  const startTime = typeof r.startTime === 'string' ? r.startTime.trim() : ''
  const endTime = typeof r.endTime === 'string' ? r.endTime.trim() : ''
  const title = typeof r.title === 'string' ? r.title.trim() : ''
  const categoryRaw = typeof r.category === 'string' ? r.category : 'other'
  const validCategories = CATEGORIES.map((c) => c.id)
  const category = validCategories.includes(categoryRaw as DraftEntry['category'])
    ? (categoryRaw as DraftEntry['category'])
    : 'other'
  const note = typeof r.note === 'string' && r.note.trim() ? r.note.trim() : undefined
  const warning =
    typeof r.warning === 'string' && r.warning.trim() ? r.warning.trim() : undefined

  // 基础校验：时间格式 HH:mm
  const timeRe = /^([01]\d|2[0-3]):[0-5]\d$/
  if (!timeRe.test(startTime) || !timeRe.test(endTime) || !title) return null

  return { tempId: tempId(), startTime, endTime, title, category, note, warning }
}

/**
 * 调用 DeepSeek API 把自然语言解析为时间块草稿。
 * 失败时返回 error，不抛异常。
 */
export async function parseWithAI(
  text: string,
  existing: TimeEntry[],
): Promise<AIParseResult> {
  const trimmed = text.trim()
  if (!trimmed) {
    return { drafts: [], error: { code: 'empty', message: '请输入内容' } }
  }

  if (!API_KEY) {
    return {
      drafts: [],
      error: {
        code: 'no_key',
        message: '未配置 API Key。请在 .env.local 中设置 VITE_DEEPSEEK_API_KEY，或使用「新增记录」手动创建。',
      },
    }
  }

  const userPrompt = `用户描述：${trimmed}\n\n已有记录：${formatExistingForPrompt(existing)}\n\n请解析为时间块列表。`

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
          { role: 'user', content: userPrompt },
        ],
        response_format: { type: 'json_object' },
        temperature: 0.3,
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

    const rawEntries = (parsed as Record<string, unknown>)?.entries
    if (!Array.isArray(rawEntries)) {
      return {
        drafts: [],
        error: { code: 'invalid_json', message: 'AI 返回的数据结构不正确，请重试' },
      }
    }

    const drafts: DraftEntry[] = []
    for (const raw of rawEntries) {
      const d = normalizeDraft(raw)
      if (d) drafts.push(d)
    }

    if (drafts.length === 0) {
      return {
        drafts: [],
        error: { code: 'invalid_json', message: '未能从描述中解析出有效时间块，请尝试更详细的描述' },
      }
    }

    return { drafts }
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
    // 与已有记录冲突
    const conflictExisting = existing.some((e) =>
      isOverlap(d.startTime, d.endTime, e.startTime, e.endTime),
    )
    // 与其他草稿冲突
    const conflictDraft = drafts.some(
      (other) =>
        other.tempId !== d.tempId &&
        isOverlap(d.startTime, d.endTime, other.startTime, other.endTime),
    )
    result.set(d.tempId, !conflictExisting && !conflictDraft)
  })
  return result
}
