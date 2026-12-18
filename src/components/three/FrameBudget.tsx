import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { nextQuality, profiles } from './quality'
import type { Quality, RenderQuality } from './quality'

type BudgetProps = {
  active: boolean
  ready: boolean
  quality: RenderQuality
  allowHigh: boolean
  onQuality: (quality: Quality) => void
}

export function FrameBudget({ active, ready, quality, allowHigh, onQuality }: BudgetProps) {
  const invalidate = useThree((state) => state.invalidate)
  const sample = useRef({ warmUntil: 0, start: 0, frames: 0, streak: 0, candidate: null as Quality | null })
  const downgraded = useRef(false)

  useEffect(() => {
    const now = performance.now()
    sample.current = { warmUntil: now + 1400, start: 0, frames: 0, streak: 0, candidate: null }
    if (!active) return

    const interval = 1000 / profiles[quality].fps
    let request = 0
    let due = now
    const tick = (time: number) => {
      if (time + 1 >= due) {
        invalidate()
        // Keep fractional time on 60/120 Hz screens without asking for catch-up frames.
        due = Math.max(due + interval, time)
      }
      request = requestAnimationFrame(tick)
    }
    request = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(request)
  }, [active, ready, quality, invalidate])

  useFrame(() => {
    if (!active || !ready) return
    const now = performance.now()
    const state = sample.current
    if (now < state.warmUntil) return
    if (!state.start) {
      state.start = now
      return
    }
    state.frames++
    const elapsed = now - state.start
    if (elapsed < 1600) return

    const fps = (1000 * state.frames) / elapsed
    const candidate = nextQuality(quality, fps, allowHigh, !downgraded.current)
    state.start = now
    state.frames = 0
    if (candidate === quality) {
      state.candidate = null
      state.streak = 0
      return
    }
    state.streak = candidate === state.candidate ? state.streak + 1 : 1
    state.candidate = candidate
    if (state.streak >= (candidate === 'high' ? 3 : 2)) {
      state.streak = 0
      if (candidate !== 'high') downgraded.current = true
      onQuality(candidate)
    }
  })
  return null
}
