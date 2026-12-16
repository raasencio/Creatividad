import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { SceneInput } from './CakeCanvas'
import fallback from '../../assets/cake-study.webp'
import fallbackSmall from '../../assets/cake-study-small.webp'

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

function useMedia(query: string) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches)

  useEffect(() => {
    const media = window.matchMedia(query)
    const sync = () => setMatches(media.matches)
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [query])

  return matches
}

export function HeroScene() {
  const stage = useRef<HTMLDivElement>(null)
  const input = useRef<SceneInput>({ yaw: 0, pitch: 0, hoverX: 0, hoverY: 0 })
  const pointer = useRef<{ id: number; x: number; y: number } | null>(null)
  const reducedMotion = useMedia('(prefers-reduced-motion: reduce)')
  const compact = useMedia('(max-width: 880px), (pointer: coarse)')
  const [paused, setPaused] = useState(false)
  const [visible, setVisible] = useState(true)
  const [lowQuality, setLowQuality] = useState(false)
  const [available, setAvailable] = useState<boolean | null>(null)
  const [ready, setReady] = useState(false)
  const motion = !reducedMotion && !paused
  const setInvalidate = useCallback((invalidate: () => void) => {
    input.current.invalidate = invalidate
  }, [])
  const onReady = useCallback(() => setReady(true), [])
  const onUnavailable = useCallback(() => {
    setReady(false)
    setAvailable(false)
  }, [])
  const reduceQuality = useCallback(() => setLowQuality(true), [])

  useEffect(() => {
    // Mount progressively and detect unsupported graphics before downloading the scene.
    const timeout = window.setTimeout(() => {
      const probe = document.createElement('canvas').getContext('webgl2')
      setAvailable(Boolean(probe))
      probe?.getExtension('WEBGL_lose_context')?.loseContext()
    }, 0)
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting))
    if (stage.current) observer.observe(stage.current)
    return () => {
      clearTimeout(timeout)
      observer.disconnect()
    }
  }, [])

  function turn(dx: number, dy: number) {
    input.current.yaw = Math.max(-0.85, Math.min(0.85, input.current.yaw + dx))
    input.current.pitch = Math.max(-1.05, Math.min(0.88, input.current.pitch + dy))
    input.current.invalidate?.()
  }

  return (
    <figure className="hero-scene" ref={stage} data-ready={ready} data-quality={compact || lowQuality ? 'low' : 'high'}>
      <div
        className="hero-scene__viewport"
        role="group"
        tabIndex={ready ? 0 : undefined}
        aria-label={ready ? 'Interactive study. Drag or use the arrow keys to orbit the cake.' : 'Chocolate and strawberry cake study'}
        onPointerDown={(event) => {
          if (!ready || !event.isPrimary || event.button !== 0) return
          pointer.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
          event.currentTarget.setPointerCapture(event.pointerId)
        }}
        onPointerMove={(event) => {
          if (!ready || !event.isPrimary) return
          const drag = pointer.current
          if (drag && drag.id === event.pointerId) {
            turn((drag.x - event.clientX) * 0.008, (event.clientY - drag.y) * 0.009)
            drag.x = event.clientX
            drag.y = event.clientY
          } else if (event.pointerType === 'mouse') {
            const bounds = event.currentTarget.getBoundingClientRect()
            input.current.hoverX = ((event.clientX - bounds.left) / bounds.width) * 2 - 1
            input.current.hoverY = 1 - ((event.clientY - bounds.top) / bounds.height) * 2
          }
        }}
        onLostPointerCapture={() => { pointer.current = null }}
        onPointerLeave={() => {
          input.current.hoverX = 0
          input.current.hoverY = 0
        }}
        onKeyDown={(event) => {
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
          <source media="(max-width: 880px)" srcSet={fallbackSmall} />
          <img src={fallback} alt={ready ? '' : 'Chocolate and strawberry cake with suspended layers'} />
        </picture>
        {available && (
          <SceneBoundary onUnavailable={onUnavailable}>
            <Suspense fallback={null}>
              <CakeCanvas
                input={input}
                detail={!compact && !lowQuality}
                motion={motion}
                visible={visible}
                onReady={onReady}
                onInvalidate={setInvalidate}
                onUnavailable={onUnavailable}
                onReduceQuality={reduceQuality}
              />
            </Suspense>
          </SceneBoundary>
        )}
      </div>
      {ready && (
        <figcaption className="hero-scene__tools">
          <span className="hero-scene__hint"><span aria-hidden="true">⟷</span> Drag to explore</span>
          {!reducedMotion && (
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
