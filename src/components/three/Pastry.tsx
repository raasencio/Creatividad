import { memo, useEffect, useMemo, useRef } from 'react'
import type { RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  DoubleSide,
  Color,
  ExtrudeGeometry,
  IcosahedronGeometry,
  Shape,
  Euler,
  Group,
  Matrix4,
  Quaternion,
  Vector3,
} from 'three'
import {
  chocolateSweep, creamFruitAngles, creamGeometry, glazeGeometry,
  lathe, pipingGeometry, ribbonGeometry,
  seededRandom, spongeGeometry, TAU,
} from './pastryGeometry'
import { useSpongeMaterial } from './spongeTexture'
import { Strawberry, StrawberryRing } from './Strawberry'
import { profiles } from './quality'
import type { RenderQuality } from './quality'
import { createFruitResources, strawberryFlesh, strawberryModel } from './strawberryGeometry'

import { CinematicPart } from './CinematicPart'
import type { FilmInput, IngredientId } from '../../features/cinematic/timeline'
import { transition } from '../../features/cinematic/timeline'

function Shard({ scale = 1, variation = 0 }: { scale?: number; variation?: number }) {
  const geometry = useMemo(() => {
    const shape = new Shape()
    shape.moveTo(-0.28, -0.12)
    shape.lineTo(-0.22, 0.10 + variation * 0.028)
    shape.lineTo(-0.04, 0.165)
    shape.lineTo(0.11, 0.131 + variation * 0.041)
    shape.lineTo(0.28, 0.15)
    shape.lineTo(0.23, -0.035)
    shape.lineTo(0.18, -0.148)
    shape.lineTo(0.073, -0.11)
    shape.closePath()
    const geometry = new ExtrudeGeometry(shape, {
      depth: 0.064, bevelThickness: 0.018, bevelSize: 0.013, bevelSegments: 2,
    })
    geometry.center()
    return geometry
  }, [variation])
  useEffect(() => () => geometry.dispose(), [geometry])

  return (
    <mesh scale={scale} geometry={geometry}>
      <meshPhysicalMaterial attach="material-0" color="#593124" roughness={0.42} clearcoat={0.18} />
      <meshStandardMaterial attach="material-1" color="#3f2019" roughness={0.69} />
    </mesh>
  )
}

function CrumbShape({ count, matrices, economy }: { count: number; matrices: Matrix4[]; economy: boolean }) {
  const geometry = useMemo(() => {
    const mesh = new IcosahedronGeometry(1, economy ? 0 : 1)
    const positions = mesh.getAttribute('position')
    const colors = []
    const color = new Color()
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i)
      const y = positions.getY(i)
      const z = positions.getZ(i)
      const irregular = Math.sin(x * 19 + z * 11) * 0.17 + Math.sin(y * 17 - x * 11) * 0.12
      positions.setXYZ(i, x * (1 + irregular), y * (1 + irregular), z * (1 + irregular))
      color.set('#4c2519').lerp(new Color('#98613b'), 0.5 + irregular)
      colors.push(color.r, color.g, color.b)
    }
    mesh.setAttribute('color', new BufferAttribute(new Float32Array(colors), 3))
    mesh.computeVertexNormals()
    return mesh
  }, [economy])
  useEffect(() => () => geometry.dispose(), [geometry])

  return (
    <instancedMesh key={count} args={[geometry, undefined, count]} ref={(mesh) => {
      if (!mesh) return
      matrices.forEach((matrix, index) => mesh.setMatrixAt(index, matrix))
      mesh.instanceMatrix.needsUpdate = true
    }}>
      <meshStandardMaterial vertexColors roughness={0.94} />
    </instancedMesh>
  )
}

function CrustCrumbs({ layer, detail, economy }: { layer: number; detail: boolean; economy: boolean }) {
  const matrices = useMemo(() => {
    const random = seededRandom(524 + layer * 18)
    return Array.from({ length: detail ? 75 : 32 }, (_, index) => {
      const angle = random() * TAU
      const rim = 1.6 + 0.014 * Math.sin(angle * 11)
      const radius = index % 3 === 0 ? rim * (0.78 + random() * 0.18) : rim * (0.987 + random() * 0.013)
      const s = 0.012 + random() ** 2 * 0.039
      const y = index % 3 === 0 ? 0.151 : (random() - 0.6) * 0.26
      return new Matrix4().compose(
        new Vector3(radius * Math.cos(angle), y, radius * Math.sin(angle)),
        new Quaternion().setFromEuler(new Euler(random() * 3, random() * 3, random() * 3)),
        new Vector3(s, s * (0.64 + random() * 0.42), s * 0.78),
      )
    })
  }, [detail, layer])
  return <CrumbShape count={matrices.length} matrices={matrices} economy={economy} />
}

function Crumbs({ detail, economy }: { detail: boolean; economy: boolean }) {
  const crumbs = useMemo(() => {
    const random = seededRandom(14)
    return Array.from({ length: detail ? 28 : 12 }, () => {
      const size = 0.018 + random() ** 3 * 0.064
      const angle = random() * TAU
      const radius = 1.78 + random() * 1.0
      return new Matrix4().compose(
        new Vector3(radius * Math.cos(angle), -1.72 + random() * 3.2, radius * Math.sin(angle) * 0.7),
        new Quaternion().setFromEuler(new Euler(random() * 2, random() * 2, random() * 2)),
        new Vector3(size, size * 0.72, size * 0.86),
      )
    })
  }, [detail])
  const scatter = useMemo(() => {
    const random = seededRandom(81)
    const positions = []
    for (let index = 0; index < (detail ? 55 : 20); index++) {
      positions.push((random() - 0.5) * 6.7, (random() - 0.5) * 4.55, (random() - 0.5) * 3.1)
    }
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3))
    return geometry
  }, [detail])
  useEffect(() => () => scatter.dispose(), [scatter])

  return (
    <>
      <CrumbShape count={crumbs.length} matrices={crumbs} economy={economy} />
      <points geometry={scatter}>
        <pointsMaterial size={0.021} color="#ffac65" transparent opacity={0.59} depthWrite={false} />
      </points>
    </>
  )
}

const baseProfile: [number, number][] = [
  [0, -0.16], [1.98, -0.16], [2.04, -0.13], [2.08, -0.07], [2.08, 0.04],
  [2.06, 0.09], [2.00, 0.12], [1.90, 0.13], [0, 0.13],
]

export function Plinth({ detail }: { detail: boolean }) {
  const geometry = useMemo(() => lathe(baseProfile, detail ? 128 : 64), [detail])
  const shadow = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 128
    const context = canvas.getContext('2d')!
    const falloff = context.createRadialGradient(64, 64, 17, 64, 64, 64)
    falloff.addColorStop(0, '#000000d9')
    falloff.addColorStop(0.64, '#0000009c')
    falloff.addColorStop(1, '#00000000')
    context.fillStyle = falloff
    context.fillRect(0, 0, 128, 128)
    return new CanvasTexture(canvas)
  }, [])
  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => () => shadow.dispose(), [shadow])

  return (
    <group position={[0, -2.20, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.188, 0.21]}>
        <planeGeometry args={[6.3, 5.1]} />
        <meshBasicMaterial map={shadow} transparent depthWrite={false} />
      </mesh>
      <mesh geometry={geometry}>
        <meshStandardMaterial color="#a3653a" metalness={0.82} roughness={0.29} />
      </mesh>
      <mesh position={[0, 0.128, 0]}>
        <cylinderGeometry args={[1.92, 1.92, 0.034, 96]} />
        <meshStandardMaterial color="#4a281b" metalness={0.62} roughness={0.30} />
      </mesh>
      {[1.88, 2.025].map((radius) => (
        <mesh key={radius} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.124, 0]}>
          <torusGeometry args={[radius, 0.011, 6, 100]} />
          <meshStandardMaterial color="#d78f51" emissive="#c76930" emissiveIntensity={0.40} metalness={0.54} roughness={0.28} />
        </mesh>
      ))}
    </group>
  )
}

type PastryProps = {
  quality: RenderQuality
  motion: boolean
  compact: boolean
  input: RefObject<FilmInput>
  onInspect: (ingredient: IngredientId) => void
}

export const Pastry = memo(function Pastry({ quality, motion, compact, input, onInspect }: PastryProps) {
  const spongeMaterial = useSpongeMaterial(quality === 'high')
  const detail = quality === 'high'
  const economy = quality === 'low'
  const shadows = !economy
  const segments = profiles[quality].segments
  const sponges = useMemo(() => [0, 1, 2].map((layer) => spongeGeometry(segments, layer)), [segments])
  const cream = useMemo(() => creamGeometry(segments), [segments])
  const glaze = useMemo(() => glazeGeometry(segments * 2), [segments])
  const piping = useMemo(() => pipingGeometry(segments), [segments])
  const ribbon = useMemo(() => ribbonGeometry(), [])
  const sweep = useMemo(() => chocolateSweep(), [])
  const fruit = useMemo(() => ({
    left: strawberryModel({ detail, economy, variant: 0 }),
    right: strawberryModel({ detail, economy, variant: 1 }),
    half: strawberryModel({ detail: false, economy, half: true, variant: 2 }),
    garnish: strawberryModel({ detail, economy, half: true, variant: 3 }),
  }), [detail, economy])
  const flesh = useMemo(() => strawberryFlesh(), [])
  const fruitResources = useMemo(() => createFruitResources(flesh, quality), [flesh, quality])
  useEffect(() => () => fruitResources.dispose(), [fruitResources])
  const ring = useMemo(() => creamFruitAngles.map((angle, index) => {
    const radius = 1.639 + 0.022 * Math.sin(index * 12.1)
    return {
      matrix: new Matrix4().compose(
        new Vector3(Math.sin(angle) * radius, -0.019 + 0.038 * Math.sin(index * 2.39), Math.cos(angle) * radius),
        new Quaternion().setFromEuler(new Euler(0.13 + 0.15 * Math.sin(index * 4),
          angle + 0.11 * Math.sin(index * 5), 0.23 * Math.sin(index * 7))),
        new Vector3().setScalar(0.51 + 0.091 * Math.sin(index * 2.53)),
      ),
    }
  }), [])

  useEffect(() => () => {
    for (const sponge of sponges) sponge.dispose()
    cream.dispose()
    glaze.dispose()
    piping.dispose()
    for (const model of Object.values(fruit)) {
      model.geometry.dispose()
      model.cut?.dispose()
    }
  }, [sponges, cream, glaze, piping, fruit])
  useEffect(() => () => {
    flesh.dispose()
    ribbon.dispose()
    sweep.dispose()
  }, [flesh, ribbon, sweep])
  const group = useRef<Group>(null!)
  const elapsed = useRef(0)
  const accents = useRef<Group>(null!)

  useFrame((_, delta) => {
    if (motion) elapsed.current += Math.min(delta, 0.05)
    const time = motion ? elapsed.current : 0
    group.current.position.y = motion ? Math.sin(time * 1.14) * 0.033 : 0
    group.current.rotation.y = Math.sin(time * 0.36) * 0.044
    accents.current.scale.setScalar(0.87 + transition(input.current.progress, 0.08, 0.32) * 0.13)
  })

  const part = { input, motion, compact, onInspect }

  return (
    <>
      <Plinth detail={detail} />
      <group ref={group}>
        {(['base', 'center', 'crown'] as const).map((name, index) => (
          <CinematicPart key={name} name={name} {...part}>
            <group position={[0, index === 2 ? -0.048 : 0, 0]} scale={index === 2 ? [0.959, 1.52, 0.959] : [1, 1, 1]}>
              <mesh geometry={sponges[index]} castShadow={shadows} receiveShadow={shadows}>
                <meshStandardMaterial {...spongeMaterial} />
              </mesh>
              <CrustCrumbs layer={index} detail={detail} economy={economy} />
            </group>
          </CinematicPart>
        ))}
        <CinematicPart name="glaze" {...part}>
          <mesh geometry={glaze} castShadow={shadows} receiveShadow={shadows}>
            <meshPhysicalMaterial vertexColors roughness={0.34} clearcoat={economy ? 0 : 0.48} clearcoatRoughness={0.24} specularIntensity={0.74} />
          </mesh>
        </CinematicPart>
        <CinematicPart name="garnish" {...part}>
          <mesh geometry={piping} castShadow={shadows} receiveShadow={shadows} position={[0.63, 0.20, 0.43]} scale={0.89}>
            <meshStandardMaterial color="#f2c38d" roughness={0.48} />
          </mesh>
          <mesh geometry={piping} castShadow={shadows} receiveShadow={shadows} position={[-0.76, 0.22, -0.06]} scale={0.67}>
            <meshStandardMaterial color="#f9d3a2" roughness={0.51} />
          </mesh>
          <mesh geometry={ribbon} position={[-0.12, 0.24, 0.14]} rotation={[0, -0.49, 0.21]}>
            <meshPhysicalMaterial color="#532416" side={DoubleSide} roughness={0.42} clearcoat={0.29} />
          </mesh>
          <group position={[0.94, 0.51, 0.08]} rotation={[0.15, 0.58, 0.61]}>
            <Strawberry model={fruit.right} resources={fruitResources} scale={0.88} detail={detail} variant={1} />
          </group>
          <group position={[-0.52, 0.44, 0.68]} rotation={[-0.16, -0.24, -0.72]}>
            <Strawberry model={fruit.garnish} resources={fruitResources} scale={0.97} detail={detail} />
          </group>
          <group position={[-0.45, 0.36, -0.33]} rotation={[0.51, 0.5, 0.51]}>
            <Shard scale={0.95} />
          </group>
        </CinematicPart>
        <CinematicPart name="cream" {...part}>
          <mesh geometry={cream} castShadow={shadows} receiveShadow={shadows}>
            <meshPhysicalMaterial vertexColors roughness={0.56} clearcoat={economy ? 0 : 0.07}
              sheen={economy ? 0 : 0.19} sheenRoughness={0.72} sheenColor="#e6bd97" />
          </mesh>
        </CinematicPart>
        <CinematicPart name="berries" {...part}>
          <StrawberryRing model={fruit.half} placements={ring} resources={fruitResources} detail={shadows} />
        </CinematicPart>
        <CinematicPart name="leftBerry" {...part}>
          <Strawberry model={fruit.left} resources={fruitResources} scale={1.02} detail={detail} />
        </CinematicPart>
        <CinematicPart name="rightBerry" {...part}>
          <Strawberry model={fruit.right} resources={fruitResources} scale={0.8} detail={detail} variant={1} />
        </CinematicPart>
        <CinematicPart name="slicedBerry" {...part}>
          <Strawberry model={fruit.garnish} resources={fruitResources} scale={0.65} detail={detail} />
        </CinematicPart>
        <CinematicPart name="rightShard" {...part}>
          <Shard scale={0.96} variation={1} />
        </CinematicPart>
        <CinematicPart name="leftShard" {...part}>
          <Shard scale={0.74} variation={-1} />
        </CinematicPart>
      </group>
      <group ref={accents}>
        <mesh geometry={sweep}>
          <meshPhysicalMaterial color="#53291e" roughness={0.34} clearcoat={economy ? 0 : 0.52} clearcoatRoughness={0.23} />
        </mesh>
        <group position={[0.02, -1.092, 0]} rotation={[-Math.PI / 2 + 0.12, -0.12, -0.74]}>
          <mesh scale={[1.12, 0.81, 1]}>
            <torusGeometry args={[2.16, 0.007, 4, 92, 4.78]} />
            <meshBasicMaterial color="#f4ab6d" transparent opacity={0.38} depthWrite={false} />
          </mesh>
        </group>
        <Crumbs detail={detail} economy={economy} />
      </group>
    </>
  )
})
