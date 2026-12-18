import {
  BufferAttribute,
  BufferGeometry,
  Color,
  CubicBezierCurve3,
  LatheGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three'

import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'

export const TAU = 2 * Math.PI

export function seededRandom(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) | 0
    return (seed >>> 0) / 4294967296
  }
}

export function lathe(profile: [number, number][], segments = 96) {
  return new LatheGeometry(profile.map(([radius, height]) => new Vector2(radius, height)), segments)
}

function smoothLatheSeam(geometry: LatheGeometry, divisions: number, rows: number) {
  const normals = geometry.getAttribute('normal')
  const start = new Vector3()
  const finish = new Vector3()
  for (let row = 0; row < rows; row++) {
    const index = divisions * rows + row
    start.fromBufferAttribute(normals, row)
    finish.fromBufferAttribute(normals, index)
    start.add(finish).normalize()
    normals.setXYZ(row, start.x, start.y, start.z)
    normals.setXYZ(index, start.x, start.y, start.z)
  }
}

export function spongeGeometry(segments: number, layer: number) {
  const profile: [number, number][] = [
    [0, -0.16], [0.96, -0.16], [1.39, -0.16], [1.51, -0.155], [1.57, -0.14],
    [1.607, -0.111], [1.617, -0.065], [1.621, -0.008], [1.61, 0.05],
    [1.605, 0.104], [1.579, 0.137], [1.533, 0.155], [1.43, 0.16],
    [1.27, 0.162], [1.02, 0.158], [0.73, 0.161], [0.42, 0.16], [0, 0.157],
  ]
  const geometry = lathe(profile, segments)
  const positions = geometry.getAttribute('position')
  const colors = []
  const crust = new Color('#ba947e')
  const interior = new Color('#ffffff')
  const color = new Color()
  const phase = layer * 1.81
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i)
    const z = positions.getZ(i)
    const angle = Math.atan2(z, x)
    const radius = Math.hypot(x, z)
    const row = i % profile.length
    const lip = Math.min(1, (radius / 1.60) ** 5)
    const uneven = 0.018 * Math.sin(5 * angle + phase) + 0.013 * Math.sin(11 * angle - phase)
      + 0.009 * Math.sin(21 * angle + row * 0.31) + 0.004 * Math.sin(41 * angle)
    const rise = (0.018 * Math.sin(9 * angle + radius * 6 + phase)
      + 0.009 * Math.sin(21 * angle + phase - row * 0.33)) * lip
    positions.setXYZ(i, x * (1 + uneven * lip), positions.getY(i) + rise, z * (1 + uneven * lip))
    const toasted = Math.max(0, Math.min(1, (radius - 1.26) * 1.5 + (row < 6 ? 0.24 : 0)
      + Math.sin(angle * 11 + radius * 7 + phase) * 0.14))
    color.copy(interior).lerp(crust, toasted)
    colors.push(color.r, color.g, color.b)
  }
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colors), 3))
  geometry.computeVertexNormals()
  smoothLatheSeam(geometry, segments, profile.length)

  // Project each cut surface in its own plane so that pores stay round on the sides.
  const mapped = geometry.toNonIndexed()
  geometry.dispose()
  const surface = mapped.getAttribute('position')
  const uv = mapped.getAttribute('uv')
  const a = new Vector3()
  const b = new Vector3()
  const c = new Vector3()
  for (let i = 0; i < surface.count; i += 3) {
    a.fromBufferAttribute(surface, i)
    b.fromBufferAttribute(surface, i + 1)
    c.fromBufferAttribute(surface, i + 2)
    const planar = Math.abs(b.clone().sub(a).cross(c.clone().sub(a)).normalize().y) > 0.62
    const points = [a, b, c]
    const angles = points.map((point) => (Math.atan2(point.z, point.x) / TAU + 1) % 1)
    const seam = Math.max(...angles) - Math.min(...angles) > 0.5
    points.forEach((point, vertex) => {
      const angle = angles[vertex] + (seam && angles[vertex] < 0.5 ? 1 : 0)
      uv.setXY(i + vertex, planar ? point.x * 0.70 + layer * 0.29 : angle * 7 + layer * 0.43,
        planar ? point.z * 0.70 + layer * 0.54 : point.y * 0.78 + layer * 0.26)
    })
  }
  const indexed = mergeVertices(mapped, 1e-5)
  mapped.dispose()
  return indexed
}

const dripAnchors = [
  [0.03, 0.13, 0.13], [0.41, 0.31, 0.082], [0.79, 0.093, 0.17],
  [1.20, 0.26, 0.097], [1.52, 0.17, 0.18], [1.87, 0.33, 0.084],
  [2.14, 0.13, 0.17], [2.74, 0.25, 0.086], [3.27, 0.13, 0.11],
  [3.50, 0.33, 0.087], [3.93, 0.14, 0.18], [4.36, 0.29, 0.09],
  [4.79, 0.09, 0.17], [5.31, 0.25, 0.081], [5.82, 0.16, 0.16],
]

export function glazeGeometry(segments: number) {
  const profile: [number, number][] = [
    [1.555, -0.005], [1.590, -0.025], [1.628, -0.026], [1.650, -0.004],
    [1.655, 0.04], [1.656, 0.10], [1.652, 0.148], [1.625, 0.184],
    [1.584, 0.21], [1.51, 0.222], [1.36, 0.221], [1.12, 0.218],
    [0.85, 0.224], [0.62, 0.225], [0.35, 0.227], [0, 0.226],
  ]
  const weights = [0.88, 0.99, 1, 0.92, 0.72, 0.46, 0.22, 0.08]
  const geometry = lathe(profile, segments)
  const positions = geometry.getAttribute('position')
  const colors = []
  const cacao = new Color('#47201a')
  const brown = new Color('#5f2d20')
  const color = new Color()
  for (let step = 0; step <= segments; step++) {
    const angle = step * TAU / segments
    const drip = dripAnchors.reduce((sum, [center, length, width]) => {
      const distance = Math.atan2(Math.sin(angle - center), Math.cos(angle - center)) / width
      return sum + length * Math.exp(-(distance ** 2))
    }, 0)
    for (let row = 0; row < profile.length; row++) {
      const [radius, height] = profile[row]
      const weight = weights[row] ?? 0
      const wave = 0.012 * Math.sin(angle * 7 + 1.7) + 0.012 * Math.sin(angle * 12)
      const coat = radius * (1 + wave * Math.min(1, radius / 1.5))
      const bead = drip * (row === 2 || row === 3 ? 0.17 : row === 4 ? 0.094 : 0.04)
      const edge = coat + bead * weight
      const y = height - drip * weight + Math.sin(radius * 15 - angle * 4) * 0.006 * Math.min(radius, 1)
      positions.setXYZ(step * profile.length + row, edge * Math.sin(angle), y, edge * Math.cos(angle))
      color.copy(cacao).lerp(brown, 0.28 + 0.14 * Math.sin(radius * 9 + angle * 3) + drip * 0.55)
      colors.push(color.r, color.g, color.b)
    }
  }
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colors), 3))
  geometry.computeVertexNormals()
  smoothLatheSeam(geometry, segments, profile.length)
  return geometry
}

export const creamFruitAngles = [-1.61, -1.18, -0.78, -0.34, 0.10, 0.49, 0.97, 1.37, 2.02, 2.63, 3.18]

export function creamGeometry(segments: number) {
  const profile: [number, number][] = [
    [0, -0.147], [1.09, -0.149], [1.38, -0.155], [1.51, -0.148], [1.58, -0.116],
    [1.624, -0.063], [1.654, -0.011], [1.647, 0.049], [1.59, 0.102],
    [1.54, 0.139], [1.47, 0.163], [1.31, 0.178], [1.14, 0.154], [0.86, 0.128],
    [0.57, 0.158], [0.32, 0.159], [0, 0.151],
  ]
  const geometry = lathe(profile, segments)
  const positions = geometry.getAttribute('position')
  const colors = []
  const vanilla = new Color('#f3d8b7')
  const shaded = new Color('#c8966a')
  const color = new Color()
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i)
    const z = positions.getZ(i)
    const angle = Math.atan2(z, x)
    const radius = Math.hypot(x, z)
    const rim = (radius / 1.65) ** 1.8
    const fold = Math.sin(7 * angle + radius * 4 + 0.62 * Math.sin(3 * angle))
    const smallFold = Math.sin(14 * angle + radius * 8)
    const spread = (0.032 * fold + 0.019 * smallFold + 0.019 * Math.sin(4 * angle + radius)) * rim
    const top = i % profile.length >= 10
    const swirl = Math.sin(radius * 13 - angle * 3 + 0.62 * Math.sin(angle * 4)) * 0.021
      + Math.sin(radius * 22 + angle * 5) * 0.008
    const y = positions.getY(i) + (0.037 * fold + 0.015 * smallFold) * rim
      + (top ? swirl * Math.min(radius * 2.5, 1) : 0)
    const sockets = creamFruitAngles.reduce((dip, fruitAngle) => {
      const delta = angle - (Math.PI / 2 - fruitAngle)
      const distance = Math.atan2(Math.sin(delta), Math.cos(delta)) / 0.153
      return Math.max(dip, Math.exp(-(distance ** 2)))
    }, 0)
    const wall = 1 + spread - sockets * 0.094 * rim
    positions.setXYZ(i, x * wall, y, z * wall)
    color.copy(vanilla).lerp(shaded, Math.max(0, 0.20 * fold + 0.23 - y * 1.13))
    colors.push(color.r, color.g, color.b)
  }
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colors), 3))
  geometry.computeVertexNormals()
  smoothLatheSeam(geometry, segments, profile.length)
  return geometry
}

export function pipingGeometry(segments: number) {
  const rows = 32
  const radiusCount = segments / 4
  const vertices: number[] = []
  const indices: number[] = []
  for (let row = 0; row <= rows; row++) {
    const t = row / rows
    const center = (1 - t) ** 1.4 * 0.072
    const phase = t * TAU * 1.55
    const thickness = 0.240 * (1 - t) ** 0.76 + 0.003
    for (let point = 0; point <= radiusCount; point++) {
      const angle = point / radiusCount * TAU
      const piping = thickness * (1 + 0.18 * Math.cos(7 * angle - phase * 1.2))
      vertices.push(
        center * Math.cos(phase) + piping * Math.cos(angle),
        0.026 + t * 0.43 + 0.041 * Math.cos(7 * angle - phase * 1.2) * (1 - t),
        center * Math.sin(phase) + piping * Math.sin(angle),
      )
      if (row < rows && point < radiusCount) {
        const index = row * (radiusCount + 1) + point
        const next = index + radiusCount + 1
        indices.push(index, next, index + 1, next, next + 1, index + 1)
      }
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(vertices), 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

export function ribbonGeometry() {
  const vertices: number[] = []
  const indices: number[] = []
  for (let i = 0; i <= 64; i++) {
    const t = i / 64
    const angle = 0.37 + t * TAU * 1.38
    const radius = 0.39 * (1 - t) + 0.04
    for (const side of [-1, 1]) {
      vertices.push(
        radius * Math.cos(angle),
        radius * Math.sin(angle) + 0.31,
        side * (0.13 + 0.04 * Math.sin(t * TAU)) + 0.058 * Math.cos(angle),
      )
    }
    if (i < 64) {
      const index = i * 2
      indices.push(index, index + 2, index + 1, index + 1, index + 2, index + 3)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(vertices), 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

export function chocolateSweep() {
  const curve = new CubicBezierCurve3(
    new Vector3(3.08, -1.7, -0.17),
    new Vector3(2.58, -0.92, 0.7),
    new Vector3(2.61, -1.77, 1.39),
    new Vector3(1.93, -1.82, 1.57),
  )
  const center = new Vector3()
  const geometry = new TubeGeometry(curve, 56, 0.1, 12, false)
  const positions = geometry.getAttribute('position')
  for (let step = 0; step <= 56; step++) {
    const t = step / 56
    curve.getPointAt(t, center)
    const width = (1 - t) * 1.35 + Math.sin(Math.PI * t) * 0.75
    for (let radial = 0; radial <= 12; radial++) {
      const index = step * 13 + radial
      positions.setXYZ(index,
        center.x + (positions.getX(index) - center.x) * width,
        center.y + (positions.getY(index) - center.y) * width,
        center.z + (positions.getZ(index) - center.z) * width * 0.75,
      )
    }
  }
  geometry.computeVertexNormals()
  return geometry
}
