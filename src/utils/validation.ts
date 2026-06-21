import type { TimeEntry, EntryFormData, ValidationResult } from '@/types'
import {
  toMinutes,
  durationMinutes,
  isOverlap,
  isQuarterHour,
  TIME_STEP,
  MINUTES_PER_DAY,
} from './time'

/** 空校验结果 */
const OK: ValidationResult = { valid: true, error: '' }

/**
 * 校验单条记录数据。
 * 规则：
 * 1. 标题不能为空
 * 2. 时间必须为 15 分钟粒度
 * 3. 结束时间必须晚于开始时间
 * 4. 时间段必须在 00:00-24:00 内
 * 5. 不能与已有记录重叠（编辑时排除自身）
 *
 * @param data 表单数据
 * @param existing 同一天的已有记录
 * @param excludeId 编辑时排除的记录 id
 */
export function validateEntry(
  data: EntryFormData,
  existing: TimeEntry[],
  excludeId?: string,
): ValidationResult {
  const title = data.title.trim()
  if (!title) {
    return { valid: false, error: '标题不能为空' }
  }

  if (!isQuarterHour(data.startTime) || !isQuarterHour(data.endTime)) {
    return { valid: false, error: `时间需为 ${TIME_STEP} 分钟的整数倍` }
  }

  const start = toMinutes(data.startTime)
  const end = toMinutes(data.endTime)

  if (start >= end) {
    return { valid: false, error: '结束时间必须晚于开始时间' }
  }

  if (start < 0 || end > MINUTES_PER_DAY) {
    return { valid: false, error: '时间需在 00:00 - 24:00 范围内' }
  }

  const conflict = existing
    .filter((e) => e.id !== excludeId)
    .some((e) => isOverlap(data.startTime, data.endTime, e.startTime, e.endTime))

  if (conflict) {
    return { valid: false, error: '时间段与已有记录重叠' }
  }

  return OK
}

/** 计算多条记录的总时长（分钟） */
export function totalMinutes(entries: TimeEntry[]): number {
  return entries.reduce((sum, e) => sum + durationMinutes(e.startTime, e.endTime), 0)
}
