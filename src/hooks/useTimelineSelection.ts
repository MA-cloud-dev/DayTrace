import { useCallback, useEffect, useRef, useState } from 'react'
import type { TimeEntry } from '@/types'
import {
  fromMinutes,
  isOverlap,
  snapToStep,
  MINUTES_PER_DAY,
  TIME_STEP,
} from '@/utils/time'

/** 选择状态 */
type SelectionState = 'idle' | 'first-picked' | 'done'

export interface SelectionPreview {
  startTime: string
  endTime: string
  hasConflict: boolean
}

export interface UseTimelineSelectionResult {
  state: SelectionState
  /** 第一次点击的分钟数 */
  firstMin: number | null
  /** 预览区间（第一次点击后实时显示到鼠标位置） */
  preview: SelectionPreview | null
  /** 第一次点击处理 */
  handleFirstClick: (minutes: number) => void
  /** 第二次点击处理，返回最终区间或 null（表示应取消） */
  handleSecondClick: (minutes: number) => SelectionPreview | null
  /** 鼠标移动更新预览 */
  handleMouseMove: (minutes: number) => void
  /** 取消当前选择 */
  cancel: () => void
  /** 完成选择后重置到 idle */
  reset: () => void
}

/**
 * 时间轴点击选择的状态机 hook。
 * 流程：idle → 第一次点击(first-picked) → 第二次点击(done) → reset
 *
 * - 第二次点击早于第一次时自动交换
 * - 吸附到 15 分钟粒度
 * - 与已有记录重叠时标记 hasConflict
 */
export function useTimelineSelection(
  existing: TimeEntry[],
): UseTimelineSelectionResult {
  const [state, setState] = useState<SelectionState>('idle')
  const [firstMin, setFirstMin] = useState<number | null>(null)
  const [preview, setPreview] = useState<SelectionPreview | null>(null)

  // 用 ref 保存最新的 existing，避免 effect 依赖频繁变化
  const existingRef = useRef(existing)
  existingRef.current = existing

  const checkConflict = useCallback(
    (startMin: number, endMin: number): boolean => {
      if (endMin <= startMin) return false
      const start = fromMinutes(startMin)
      const end = fromMinutes(endMin)
      return existingRef.current.some((e) =>
        isOverlap(start, end, e.startTime, e.endTime),
      )
    },
    [],
  )

  const buildPreview = useCallback(
    (a: number, b: number): SelectionPreview => {
      const startMin = Math.min(a, b)
      const endMin = Math.max(a, b)
      return {
        startTime: fromMinutes(startMin),
        endTime: fromMinutes(endMin),
        hasConflict: checkConflict(startMin, endMin),
      }
    },
    [checkConflict],
  )

  const handleFirstClick = useCallback(
    (minutes: number) => {
      const snapped = snapToStep(minutes, TIME_STEP)
      // 边界约束 00:00 - 24:00
      const clamped = Math.max(0, Math.min(snapped, MINUTES_PER_DAY))
      setFirstMin(clamped)
      setState('first-picked')
      // 初始预览为同一点（0 时长），仅作标记
      setPreview({
        startTime: fromMinutes(clamped),
        endTime: fromMinutes(clamped),
        hasConflict: false,
      })
    },
    [],
  )

  const handleMouseMove = useCallback(
    (minutes: number) => {
      if (state !== 'first-picked' || firstMin === null) return
      const snapped = snapToStep(minutes, TIME_STEP)
      const clamped = Math.max(0, Math.min(snapped, MINUTES_PER_DAY))
      // 保证预览至少有一个 step 的长度，便于看到
      let endMin = clamped
      if (endMin === firstMin) {
        endMin = Math.min(firstMin + TIME_STEP, MINUTES_PER_DAY)
      }
      setPreview(buildPreview(firstMin, endMin))
    },
    [state, firstMin, buildPreview],
  )

  const handleSecondClick = useCallback(
    (minutes: number): SelectionPreview | null => {
      if (state !== 'first-picked' || firstMin === null) return null
      const snapped = snapToStep(minutes, TIME_STEP)
      const clamped = Math.max(0, Math.min(snapped, MINUTES_PER_DAY))
      // 若第二次点击与第一次几乎相同，视为取消
      if (Math.abs(clamped - firstMin) < TIME_STEP) {
        cancel()
        return null
      }
      const result = buildPreview(firstMin, clamped)
      setState('done')
      return result
    },
    [state, firstMin, buildPreview],
  )

  const cancel = useCallback(() => {
    setState('idle')
    setFirstMin(null)
    setPreview(null)
  }, [])

  const reset = useCallback(() => {
    setState('idle')
    setFirstMin(null)
    setPreview(null)
  }, [])

  // Esc 取消
  useEffect(() => {
    if (state === 'idle') return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') cancel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [state, cancel])

  return {
    state,
    firstMin,
    preview,
    handleFirstClick,
    handleSecondClick,
    handleMouseMove,
    cancel,
    reset,
  }
}
