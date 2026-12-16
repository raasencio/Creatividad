import { useEffect, useMemo } from 'react'
import type { Texture } from 'three'
import { calyxLeaf, leafMaterial, strawberryModel } from './strawberryGeometry'

type StrawberryProps = {
  model: ReturnType<typeof strawberryModel>
  scale: number
  detail: boolean
  variant?: number
  flesh: Texture
}

export function Strawberry({ model, scale, detail, variant = 0, flesh }: StrawberryProps) {
  const leaf = useMemo(() => model.cut ? undefined : calyxLeaf(), [model.cut])
  useEffect(() => () => leaf?.dispose(), [leaf])

  return (
    <group scale={scale}>
      <mesh geometry={model.geometry} castShadow={detail} receiveShadow={detail}>
        <meshPhysicalMaterial vertexColors roughness={0.42} clearcoat={0.26}
          clearcoatRoughness={0.28} specularIntensity={0.77} sheen={0.16} sheenColor="#a62124" />
      </mesh>
      {model.cut && <mesh geometry={model.cut} castShadow={detail} receiveShadow={detail}>
        <meshPhysicalMaterial map={flesh} bumpMap={flesh} bumpScale={0.014} roughness={0.51}
          clearcoat={0.14} clearcoatRoughness={0.34} specularIntensity={0.68} />
      </mesh>}
      <instancedMesh
        key={model.instances.length}
        args={[undefined, undefined, model.instances.length]}
        ref={(mesh) => {
          if (!mesh) return
          model.instances.forEach(({ matrix, color }, index) => {
            mesh.setMatrixAt(index, matrix)
            mesh.setColorAt(index, color)
          })
          mesh.instanceMatrix.needsUpdate = true
        }}
      >
        <sphereGeometry args={[1, 6, 4]} />
        <meshStandardMaterial roughness={0.59} />
      </instancedMesh>
      {leaf && Array.from({ length: 5 }, (_, index) => (
        <mesh key={index} geometry={leaf} material={leafMaterial} position={[0, 0.335, 0]}
          scale={0.72 + 0.21 * Math.sin(index * 2.4 + variant)}
          rotation={[0.1 + 0.38 * Math.sin(index * 1.55), index * 1.28 + variant * 0.56, 0.14 * Math.cos(index * 1.8)]} />
      ))}
    </group>
  )
}
