// 时间相关工具函数：所有运算基于分钟数，零依赖

/** 一天总分钟数 */
export const MINUTES_PER_DAY = 24 * 60

/** 每小时像素高度（TimelineGrid 用） */
export const HOUR_HEIGHT = 60

/** 时间选择粒度（分钟） */
export const TIME_STEP = 15

/**
 * 将 "HH:mm" 转为当天的分钟数（0-1440）。
 * 非法格式返回 0。
 */
export function toMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number)
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 0
  return h * 60 + m
}

/**
 * 将分钟数转为 "HH:mm"。
 * 支持超过 1440 的情况（会取模），便于处理 24:00 边界。
 */
export function fromMinutes(minutes: number): string {
  const m = ((minutes % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY
  const h = Math.floor(m / 60)
  const mm = m % 60
  return `${String(h).padStart(2, '0')}:${String(mm).padStart(2, '0')}`
}

/** 计算时间段时长（分钟），要求 endTime > startTime */
export function durationMinutes(startTime: string, endTime: string): number {
  return toMinutes(endTime) - toMinutes(startTime)
}

/** 把分钟数格式化为 "Xh Ym" 或 "Ym" 形式 */
export function formatDuration(minutes: number): string {
  if (minutes <= 0) return '0m'
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h === 0) return `${m}m`
  if (m === 0) return `${h}h`
  return `${h}h ${m}m`
}

/**
 * 检测两个时间段是否重叠。
 * 允许首尾相接（a.end === b.start 不算重叠）。
 */
export function isOverlap(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string,
): boolean {
  const aS = toMinutes(aStart)
  const aE = toMinutes(aEnd)
  const bS = toMinutes(bStart)
  const bE = toMinutes(bEnd)
  return aS < bE && bS < aE
}

/** 获取当前日期字符串 YYYY-MM-DD（本地时区） */
export function todayDateString(): string {
  return toDateString(new Date())
}

/** 把 Date 转为 YYYY-MM-DD */
export function toDateString(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** 格式化日期为 "2026-06-21 今天" 形式，当天加后缀 */
export function formatDateLabel(dateStr: string): string {
  const today = todayDateString()
  if (dateStr === today) return `${dateStr} 今天`
  return dateStr
}

/** 判断 "HH:mm" 是否为 15 分钟粒度的整数倍 */
export function isQuarterHour(time: string): boolean {
  return toMinutes(time) % TIME_STEP === 0
}

/**
 * 将点击位置的 Y 坐标转为当天分钟数。
 * @param y 点击位置相对于视口的 Y 坐标
 * @param containerTop 时间轴容器相对视口的 top
 */
export function pixelToMinutes(y: number, containerTop: number): number {
  return ((y - containerTop) / HOUR_HEIGHT) * 60
}

/** 将分钟数吸附到指定步长（默认 15 分钟） */
export function snapToStep(minutes: number, step: number = TIME_STEP): number {
  return Math.round(minutes / step) * step
}

/** 日期字符串加减天数，返回新的 YYYY-MM-DD */
export function addDays(dateStr: string, n: number): string {
  const d = new Date(dateStr + 'T00:00:00')
  d.setDate(d.getDate() + n)
  return toDateString(d)
}

/** 判断日期字符串是否为今天 */
export function isToday(dateStr: string): boolean {
  return dateStr === todayDateString()
}

/** 获取当前时间对应的当天分钟数 */
export function currentMinutes(): number {
  const now = new Date()
  return now.getHours() * 60 + now.getMinutes()
}
