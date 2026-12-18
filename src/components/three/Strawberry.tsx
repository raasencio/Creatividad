import { useLayoutEffect, useMemo, useRef } from 'react'
import {
  Euler,
  Matrix4,
  Quaternion,
  Vector3,
} from 'three'
import type { Color, InstancedMesh } from 'three'
import { leafMaterial } from './strawberryGeometry'
import type { createFruitResources, strawberryModel } from './strawberryGeometry'

type Model = ReturnType<typeof strawberryModel>
type MatrixEntry = { matrix: Matrix4; color?: Color }

type Resources = ReturnType<typeof createFruitResources>

function useInstances(entries: MatrixEntry[], resources: Resources) {
  const mesh = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    const batch = mesh.current
    if (!batch) return
    for (const [index, entry] of entries.entries()) {
      batch.setMatrixAt(index, entry.matrix)
      if (entry.color) batch.setColorAt(index, entry.color)
    }
    batch.instanceMatrix.needsUpdate = true
    if (batch.instanceColor) batch.instanceColor.needsUpdate = true
    batch.computeBoundingSphere()
  }, [entries, resources])
  return mesh
}

export function Strawberry({
  model, scale, detail, variant = 0, resources,
}: { model: Model; scale: number; detail: boolean; variant?: number; resources: Resources }) {
  const leaves = useMemo(() => model.cut ? [] : Array.from({ length: 5 }, (_, index) => ({
    matrix: new Matrix4().compose(
      new Vector3(0, 0.335, 0),
      new Quaternion().setFromEuler(new Euler(0.1 + 0.38 * Math.sin(index * 1.55),
        index * 1.28 + variant * 0.56, 0.14 * Math.cos(index * 1.8))),
      new Vector3().setScalar(0.72 + 0.21 * Math.sin(index * 2.4 + variant)),
    ),
  })), [model.cut, variant])
  const seeds = useInstances(model.instances, resources)
  const calyx = useInstances(leaves, resources)

  return (
    <group scale={scale}>
      <mesh geometry={model.geometry} material={resources.skin} castShadow={detail} receiveShadow={detail} />
      {model.cut && <mesh geometry={model.cut} material={resources.cut} castShadow={detail} receiveShadow={detail} />}
      <instancedMesh args={[resources.seeds, resources.seedMaterial, model.instances.length]} ref={seeds} />
      {!!leaves.length && <instancedMesh args={[resources.leaf, leafMaterial, leaves.length]} ref={calyx} />}
    </group>
  )
}

export function StrawberryRing({
  model, placements, resources, detail,
}: { model: Model; placements: MatrixEntry[]; resources: Resources; detail: boolean }) {
  const seeds = useMemo(() => placements.flatMap(({ matrix }) => model.instances.map((seed) => ({
    matrix: new Matrix4().multiplyMatrices(matrix, seed.matrix),
    color: seed.color,
  }))), [placements, model.instances])
  const skin = useInstances(placements, resources)
  const cut = useInstances(placements, resources)
  const seed = useInstances(seeds, resources)

  return (
    <group>
      <instancedMesh args={[model.geometry, resources.skin, placements.length]} ref={skin}
        castShadow={detail} receiveShadow={detail} />
      {model.cut && <instancedMesh args={[model.cut, resources.cut, placements.length]} ref={cut}
        castShadow={detail} receiveShadow={detail} />}
      <instancedMesh args={[resources.seeds, resources.seedMaterial, seeds.length]} ref={seed} />
    </group>
  )
}
