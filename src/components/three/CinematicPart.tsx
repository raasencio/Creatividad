import { useRef } from 'react'
import type { ReactNode, RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import type { Group } from 'three'
import { ingredientAt, layers, mix, separation } from '../../features/cinematic/timeline'
import type { FilmInput, IngredientId, LayerId } from '../../features/cinematic/timeline'

type PartProps = {
  children: ReactNode
  name: LayerId
  input: RefObject<FilmInput>
  motion: boolean
  compact: boolean
  onInspect: (ingredient: IngredientId) => void
}

const markers: Partial<Record<LayerId, [number, number, number]>> = {
  center: [0.25, 0.05, 1.57],
  glaze: [0.25, 0.15, 1.60],
  cream: [0.02, 0.07, 1.58],
  berries: [1.02, 0.04, 1.34],
  garnish: [0.04, 0.43, 0.32],
}

export function CinematicPart({ children, name, input, motion, compact, onInspect }: PartProps) {
  const group = useRef<Group>(null!)
  const lift = useRef(0)
  const previous = useRef({ progress: -1, focus: null as IngredientId | null, compact })
  const indicator = useRef<HTMLSpanElement>(null!)
  const marker = markers[name]
  const { closed, open, ingredient } = layers[name]

  useFrame((_, delta) => {
    const { progress, focus } = input.current
    const last = previous.current
    const changed = last.progress !== progress || last.focus !== focus || last.compact !== compact
    if (changed && indicator.current) {
      const hidden = progress < 0.443 || progress > 0.755 || (focus ?? ingredientAt(progress).id) !== ingredient
      if (indicator.current.hidden !== hidden) indicator.current.hidden = hidden
    }
    const focusScale = focus === ingredient ? 1 : 0
    if (!changed && lift.current === focusScale) return
    last.progress = progress
    last.focus = focus
    last.compact = compact
    lift.current = motion && Math.abs(lift.current - focusScale) > 0.001
      ? mix(lift.current, focusScale, 1 - Math.exp(-Math.min(delta, 0.05) * 7)) : focusScale
    const spread = separation(name, progress)
    const width = compact ? 0.88 : 1
    group.current.position.set(
      mix(closed.position[0], open.position[0] * width, spread),
      mix(closed.position[1], open.position[1], spread) + lift.current * 0.04,
      mix(closed.position[2], open.position[2], spread) + lift.current * 0.045,
    )
    group.current.rotation.set(
      mix(closed.rotation[0], open.rotation[0], spread),
      mix(closed.rotation[1], open.rotation[1], spread),
      mix(closed.rotation[2], open.rotation[2], spread),
    )
    group.current.scale.setScalar(mix(closed.scale, open.scale, spread) + lift.current * 0.016)
  })

  return (
    <group ref={group} onClick={(event) => {
      if (event.delta > 7 || input.current.progress < 0.43 || input.current.progress >= 0.76) return
      event.stopPropagation()
      onInspect(ingredient)
    }}>
      {children}
      {marker && <Html position={marker} center style={{ pointerEvents: 'none' }}>
        <span ref={indicator} hidden className="film__marker" aria-hidden="true" />
      </Html>}
    </group>
  )
}
