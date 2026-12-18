import { useRef } from 'react'
import type { RefObject } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { PerspectiveCamera } from '@react-three/drei'
import { MathUtils } from 'three'
import type { PerspectiveCamera as ThreeCamera } from 'three'
import { ingredients, mix, storyboardCamera } from '../../features/cinematic/timeline'
import type { FilmInput } from '../../features/cinematic/timeline'

type CameraProps = { input: RefObject<FilmInput>; motion: boolean; compact: boolean }

export function CinematicCamera({ input, motion, compact }: CameraProps) {
  const size = useThree((state) => state.size)
  const camera = useRef<ThreeCamera>(null!)
  const rig = useRef({ x: 0, y: -0.68, z: 0, yaw: -0.12, height: 1.51, distance: 8.4 })
  const aspect = size.width / Math.max(size.height, 1)
  const span = Math.max(compact ? 5.60 : 5.80, (compact ? 6.15 : 6.0) / aspect)
  const fov = MathUtils.radToDeg(2 * Math.atan(span / 18.7))

  const goal = useRef<typeof rig.current | null>(null)
  const last = useRef<typeof input.current | null>(null)
  const settings = useRef({ compact, motion, fov })
  const settled = useRef(false)

  useFrame((_, delta) => {
    const state = input.current
    const previous = last.current
    const options = settings.current
    if (!previous || previous.progress !== state.progress || previous.focus !== state.focus
      || previous.yaw !== state.yaw || previous.pitch !== state.pitch || previous.hoverX !== state.hoverX
      || previous.hoverY !== state.hoverY || options.motion !== motion || options.compact !== compact || options.fov !== fov) {
      const target = storyboardCamera(state.progress)
      const gaze = ingredients.find((ingredient) => ingredient.id === state.focus)?.target
      const framing = compact ? 0.48 : 0.77
      goal.current = {
        x: gaze ? gaze[0] * (compact ? 0.30 : framing) : target.x * (compact ? 0.52 : 1),
        y: gaze ? mix(target.y, gaze[1], framing) : target.y,
        z: gaze ? gaze[2] * 0.48 : target.z,
        yaw: target.yaw + state.yaw + (motion ? state.hoverX * 0.14 : 0),
        height: target.height + state.pitch + (motion ? state.hoverY * 0.12 : 0),
        distance: gaze ? (compact ? 9.05 : 7.05) : Math.max(compact ? 8.65 : 0, target.distance),
      }
      last.current = { ...state }
      settings.current = { motion, compact, fov }
      settled.current = false
    }
    if (settled.current || !goal.current) return

    const target = goal.current
    const current = rig.current
    const rate = motion ? 1 - Math.exp(-Math.min(delta, 0.05) * 7.8) : 1
    current.x = mix(current.x, target.x, rate)
    current.y = mix(current.y, target.y, rate)
    current.z = mix(current.z, target.z, rate)
    current.yaw = mix(current.yaw, target.yaw, rate)
    current.height = mix(current.height, target.height, rate)
    current.distance = mix(current.distance, target.distance, rate)
    settled.current = Math.max(Math.abs(current.x - target.x), Math.abs(current.y - target.y),
      Math.abs(current.z - target.z), Math.abs(current.yaw - target.yaw), Math.abs(current.height - target.height),
      Math.abs(current.distance - target.distance)) < 0.0008
    camera.current.position.set(current.x * 0.66 + Math.sin(current.yaw) * current.distance,
      current.height, Math.cos(current.yaw) * current.distance)
    camera.current.lookAt(current.x, current.y, current.z)
  })
  return <PerspectiveCamera ref={camera} makeDefault fov={fov} near={0.15} far={45} />
}
