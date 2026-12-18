import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode, RefObject } from 'react'
import type { ChapterId, FilmInput, IngredientId } from '../../features/cinematic/timeline'
import { useMedia } from '../../features/cinematic/useMedia'
import { posters } from '../../features/cinematic/posters'
import { detectQuality } from './quality'
import type { Quality } from './quality'

const CakeCanvas = lazy(() => import('./CakeCanvas'))

class SceneBoundary extends Component<{ children: ReactNode; onUnavailable: () => void }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch() {
    this.props.onUnavailable()
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}

type SceneProps = {
  input: RefObject<FilmInput>
  chapter: ChapterId
  reduced: boolean
  onInspect: (ingredient: IngredientId) => void
  onResume: () => void
  updateInput: (changes: Partial<FilmInput>) => void
}

export function HeroScene({ input, chapter, reduced, onInspect, onResume, updateInput }: SceneProps) {
  const stage = useRef<HTMLElement>(null)
  const pointer = useRef<{ id: number; x: number; y: number; captured: boolean } | null>(null)
  const compact = useMedia('(max-width: 880px), (pointer: coarse)')
  const [paused, setPaused] = useState(false)
  const [visible, setVisible] = useState(false)
  const [capabilities, setCapabilities] = useState<ReturnType<typeof detectQuality> | null>(null)
  const [selection, setSelection] = useState<Quality | null>(null)
  const quality = selection ?? capabilities?.quality
  const [ready, setReady] = useState(false)
  const motion = !reduced && !paused
  const poster = posters[ready ? 'home' : chapter]
  const setInvalidate = useCallback((invalidate: () => void) => {
    updateInput({ invalidate })
  }, [updateInput])
  const onReady = useCallback(() => setReady(true), [])
  const onUnavailable = useCallback(() => {
    setReady(false)
    setSelection('still')
    updateInput({ invalidate: undefined })
  }, [updateInput])
  const changeQuality = useCallback((next: Quality) => {
    if (next === 'still') onUnavailable()
    else setSelection(next)
  }, [onUnavailable])

  useEffect(() => {
    const timeout = window.setTimeout(() => setCapabilities(detectQuality()), 0)
    let intersecting = false
    const syncVisibility = () => setVisible(intersecting && !document.hidden)
    const observer = new IntersectionObserver(([entry]) => {
      intersecting = entry.intersectionRatio >= 0.05
      syncVisibility()
    }, { threshold: [0, 0.05] })
    if (stage.current) observer.observe(stage.current)
    document.addEventListener('visibilitychange', syncVisibility)
    return () => {
      clearTimeout(timeout)
      observer.disconnect()
      document.removeEventListener('visibilitychange', syncVisibility)
    }
  }, [])

  function turn(dx: number, dy: number) {
    updateInput({
      yaw: Math.max(-0.85, Math.min(0.85, input.current.yaw + dx)),
      pitch: Math.max(-1.05, Math.min(0.88, input.current.pitch + dy)),
    })
  }

  return (
    <figure className="hero-scene" ref={stage} data-chapter={chapter} data-ready={ready} data-quality={quality ?? 'pending'}>
      <div
        className="hero-scene__viewport"
        role="group"
        tabIndex={ready ? 0 : undefined}
        aria-label={ready ? 'Interactive study. Drag or use the arrow keys to orbit the cake.' : 'Chocolate and strawberry cake study'}
        onPointerDown={(event) => {
          if (!ready || !event.isPrimary || event.button !== 0) return
          pointer.current = { id: event.pointerId, x: event.clientX, y: event.clientY, captured: false }
        }}
        onPointerMove={(event) => {
          if (!ready || !event.isPrimary) return
          const drag = pointer.current
          if (drag && drag.id === event.pointerId) {
            const dx = event.clientX - drag.x
            const dy = event.clientY - drag.y
            if (!drag.captured) {
              if (Math.hypot(dx, dy) < 8) return
              if (event.pointerType === 'touch' && Math.abs(dy) > Math.abs(dx)) return
              drag.captured = true
              event.currentTarget.setPointerCapture(event.pointerId)
            }
            turn(-dx * 0.008, dy * 0.009)
            drag.x = event.clientX
            drag.y = event.clientY
          } else if (event.pointerType === 'mouse') {
            const bounds = event.currentTarget.getBoundingClientRect()
            updateInput({
              hoverX: ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
              hoverY: 1 - ((event.clientY - bounds.top) / bounds.height) * 2,
            })
          }
        }}
        onPointerUp={() => { pointer.current = null }}
        onPointerCancel={() => { pointer.current = null }}
        onLostPointerCapture={() => { pointer.current = null }}
        onPointerLeave={() => {
          if (!pointer.current?.captured) pointer.current = null
          updateInput({ hoverX: 0, hoverY: 0 })
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && input.current.focus) {
            event.preventDefault()
            onResume()
            return
          }
          const directions: Record<string, [number, number]> = {
            ArrowLeft: [-0.16, 0], ArrowRight: [0.16, 0],
            ArrowUp: [0, 0.24], ArrowDown: [0, -0.24],
          }
          const direction = directions[event.key]
          if (!direction || !ready) return
          event.preventDefault()
          turn(...direction)
        }}
      >
        <picture className="hero-scene__fallback">
          <source media="(max-width: 880px)" srcSet={poster.mobile} />
          <img src={poster.desktop} alt={ready ? '' : poster.alt} />
        </picture>
        {quality && quality !== 'still' && (
          <SceneBoundary onUnavailable={onUnavailable}>
            <Suspense fallback={null}>
              <CakeCanvas
                input={input}
                quality={quality}
                software={capabilities?.software ?? false}
                allowHigh={capabilities?.allowHigh ?? false}
                ready={ready}
                compact={compact}
                onInspect={onInspect}
                motion={motion}
                visible={visible}
                onReady={onReady}
                onInvalidate={setInvalidate}
                onUnavailable={onUnavailable}
                onQuality={changeQuality}
              />
            </Suspense>
          </SceneBoundary>
        )}
      </div>
      {quality === 'still' && <figcaption className="hero-scene__tools">Scene still</figcaption>}
      {ready && (
        <figcaption className="hero-scene__tools">
          <span className="hero-scene__hint"><span aria-hidden="true">⟷</span> Drag to explore</span>
          {!reduced && (
            <button className="motion-toggle" type="button" onClick={() => setPaused(!paused)}>
              <span className={paused ? 'motion-toggle__play' : 'motion-toggle__pause'} aria-hidden="true" />
              {paused ? 'Resume motion' : 'Pause motion'}
            </button>
          )}
        </figcaption>
      )}
    </figure>
  )
}
