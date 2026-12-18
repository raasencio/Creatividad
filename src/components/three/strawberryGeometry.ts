import {
  BufferAttribute, BufferGeometry, CanvasTexture, Color, DoubleSide, Matrix4,
  MeshPhysicalMaterial, MeshStandardMaterial, Quaternion, SphereGeometry, SRGBColorSpace, Vector3,
} from 'three'
import type { Texture } from 'three'
import type { RenderQuality } from './quality'
import { seededRandom, TAU } from './pastryGeometry'

type Seed = { angle: number; height: number; size: number; color: string }

function fruitPoint(angle: number, t: number, variant: number, indent = 0) {
  const radius = 0.31 * Math.sin(Math.PI * t ** 1.48) ** 0.8
  const lobes = 1 + 0.063 * Math.cos(angle * 3 + t * 2 + variant)
    + 0.037 * Math.sin(angle * 2 - variant) + 0.019 * Math.sin(angle * 7 + t * 9)
  const offset = 0.053 * Math.sin(t * 2.5 + variant) * (1 - t)
  return new Vector3(
    offset + Math.cos(angle) * (radius * lobes - indent),
    (t - 0.51) * 0.70,
    Math.sin(angle) * (radius * lobes - indent) * 0.90,
  )
}

function placeSeeds(variant: number, half: boolean, detail: boolean) {
  const random = seededRandom(187 + variant * 53)
  const seeds: Seed[] = []
  for (let row = 0; row < 12; row++) {
    const t = 0.12 + row * 0.064
    const count = Math.round((detail ? 17 : 13) * (0.58 + 0.46 * Math.sin(t * Math.PI)))
    for (let index = 0; index < count; index++) {
      const angle = -((index + (row % 2) * 0.48 + (random() - 0.5) * 0.42) / count * TAU)
      const height = t + (random() - 0.5) * 0.034
      const size = 0.72 + random() * 0.48
      const color = random() > 0.68 ? '#c1a063' : random() > 0.48 ? '#87422b' : '#e1b571'
      if (!half || (angle <= -0.085 && angle >= -Math.PI + 0.085)) seeds.push({ angle, height, size, color })
    }
  }
  return seeds
}

function seedPit(angle: number, t: number, seeds: Seed[]) {
  let depth = 0
  for (const seed of seeds) {
    const vertical = (t - seed.height) / 0.025
    if (Math.abs(vertical) > 2.4) continue
    const around = angle - seed.angle
    const horizontal = Math.atan2(Math.sin(around), Math.cos(around)) / 0.074
    if (Math.abs(horizontal) > 2.4) continue
    depth = Math.max(depth, Math.exp(-(horizontal ** 2 + vertical ** 2)) * seed.size)
  }
  return depth
}

function cutFace(variant: number, economy: boolean) {
  const geometry = new BufferGeometry()
  const vertices = []
  const uv = []
  const indices = []
  const columns = economy ? 6 : 12
  const rows = economy ? 23 : 34
  for (let row = 0; row <= rows; row++) {
    const t = row / rows
    const left = fruitPoint(-Math.PI, t, variant)
    const right = fruitPoint(0, t, variant)
    for (let column = 0; column <= columns; column++) {
      const u = column / columns
      const pulp = Math.sin(u * Math.PI) * Math.sin(t * Math.PI)
      vertices.push(left.x + (right.x - left.x) * u, left.y, 0.012 * pulp * Math.sin(t * 11))
      uv.push(u, t)
      if (column < columns && row < rows) {
        const i = row * (columns + 1) + column
        indices.push(i, i + 1, i + columns + 1, i + 1, i + columns + 2, i + columns + 1)
      }
    }
  }
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(vertices), 3))
  geometry.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

export function strawberryFlesh() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 192
  const ctx = canvas.getContext('2d')!
  const pixels = ctx.createImageData(canvas.width, canvas.height)
  const random = seededRandom(46)

  for (let y = 0; y < canvas.height; y++) {
    const v = 1 - y / (canvas.height - 1)
    for (let x = 0; x < canvas.width; x++) {
      const u = x / (canvas.width - 1) * 2 - 1
      const center = u - 0.052 * Math.sin(v * 9)
      const radius = Math.abs(center)
      const angle = Math.atan2(v - 0.47, center * 0.54)
      const grain = random() - 0.5
      const thread = 1.5 * Math.sin(v * 17 + u * 12) + 0.52 * Math.cos(v * 51 - u * 33)
      const rays = Math.sin(angle * 55 + thread) * 0.44 + Math.sin(angle * 81 + thread * 1.8) * 0.35
      const veins = Math.max(0, rays) ** 3 * Math.max(0, 1 - radius ** 5)
      const pithWidth = 0.13 + 0.058 * Math.sin(v * 7) ** 2
      const pith = Math.exp(-((center / pithWidth) ** 2 + ((v - 0.61) / 0.27) ** 2))
      const rim = Math.min(1, radius ** 9 + Math.max(0, (0.19 - v) * 4))
      const pale = Math.min(1, 0.72 * pith + 0.38 * veins)
      const index = (y * canvas.width + x) * 4
      pixels.data.set([
        217 + pale * 29 - rim * 48 + grain * 11,
        49 + pale * 165 - rim * 22 + grain * 13,
        44 + pale * 121 - rim * 11 + grain * 10,
        255,
      ], index)
    }
  }

  ctx.putImageData(pixels, 0, 0)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

export function strawberryModel({ half = false, detail = true, economy = false, variant = 0 }) {
  const seeds = placeSeeds(variant, half, detail)
  const geometry = new SphereGeometry(1, detail ? 84 : economy ? 30 : 50, detail ? 59 : economy ? 24 : 35, 0, half ? Math.PI : TAU)
  const positions = geometry.getAttribute('position')
  const uv = geometry.getAttribute('uv')
  const colors = []
  const ripe = new Color('#b51425')
  const shoulder = new Color('#f25233')
  const deep = new Color('#5f0815')
  const cream = new Color('#edb874')
  const color = new Color()

  for (let i = 0; i < positions.count; i++) {
    const t = uv.getY(i)
    const angle = -uv.getX(i) * (half ? Math.PI : TAU)
    const pit = seedPit(angle, t, seeds)
    const point = fruitPoint(angle, t, variant, pit * 0.013)
    positions.setXYZ(i, point.x, point.y, point.z)
    const patch = Math.sin(5 * angle + t * 13 + variant) * 0.08 + Math.sin(11 * angle + t * 22) * 0.042
    const sun = Math.min(1, Math.max(0, (t - 0.16) * 0.58 + patch))
    color.copy(ripe).lerp(shoulder, sun).lerp(deep, pit * 0.46 + (1 - t) * 0.13)
    color.lerp(cream, Math.max(0, (t - 0.84) * (variant % 2 ? 1.8 : 0.95)) * (0.67 + patch * 2))
    colors.push(color.r, color.g, color.b)
  }
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colors), 3))
  geometry.computeVertexNormals()

  const instances = seeds.map(({ angle, height, size, color }) => {
    const center = fruitPoint(angle, height, variant, 0.006 * size)
    const vertical = fruitPoint(angle, height + 0.004, variant)
      .sub(fruitPoint(angle, height - 0.004, variant)).normalize()
    const across = fruitPoint(angle + 0.003, height, variant)
      .sub(fruitPoint(angle - 0.003, height, variant)).normalize()
    const outward = new Vector3().crossVectors(vertical, across).normalize()
    const quaternion = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(across, vertical, outward.clone().negate()))
    return {
      matrix: new Matrix4().compose(center, quaternion, new Vector3(0.009 * size, 0.014 * size, 0.006 * size)),
      color: new Color(color),
    }
  })

  return { geometry, instances, cut: half ? cutFace(variant, economy) : undefined }
}

export function calyxLeaf() {
  const vertices: number[] = []
  const colors: number[] = []
  const indices: number[] = []
  const forest = new Color('#2e4315')
  const olive = new Color('#788940')
  const color = new Color()
  for (let row = 0; row <= 16; row++) {
    const t = row / 16
    const width = Math.sin(t * Math.PI) ** 0.83 * (0.087 - t * 0.033)
    for (let col = 0; col <= 4; col++) {
      const u = col / 2 - 1
      const edge = Math.abs(u)
      const serration = 1 + edge * Math.sin(row * Math.PI / 2) * 0.17
      vertices.push(u * width * serration + t * t * 0.046,
        Math.sin(t * Math.PI) * 0.092 - t * t * 0.090 - edge * 0.023
        + Math.sin(row * 1.6 + u * 2) * 0.009 * edge,
        0.012 + t * 0.30)
      color.copy(forest).lerp(olive, 0.22 + 0.26 * (1 - edge) ** 3 + 0.12 * Math.sin(row * 1.4 + col))
      colors.push(color.r, color.g, color.b)
      if (row < 16 && col < 4) {
        const i = row * 5 + col
        indices.push(i, i + 5, i + 1, i + 1, i + 5, i + 6)
      }
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(vertices), 3))
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colors), 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

export const leafMaterial = new MeshStandardMaterial({ vertexColors: true, roughness: 0.74, side: DoubleSide })

export function createFruitResources(flesh: Texture, quality: RenderQuality) {
  const high = quality === 'high'
  const seeds = new SphereGeometry(1, high ? 6 : 4, high ? 4 : 3)
  const leaf = calyxLeaf()
  const seedMaterial = new MeshStandardMaterial({ roughness: 0.59 })
  const skin = high
    ? new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, clearcoat: 0.26, clearcoatRoughness: 0.28,
      specularIntensity: 0.77, sheen: 0.16, sheenColor: '#a62124' })
    : new MeshStandardMaterial({ vertexColors: true, roughness: 0.42 })
  const cut = quality !== 'low'
    ? new MeshPhysicalMaterial({ map: flesh, bumpMap: flesh, bumpScale: 0.014, roughness: 0.51,
      clearcoat: 0.14, clearcoatRoughness: 0.34, specularIntensity: 0.68 })
    : new MeshStandardMaterial({ map: flesh, roughness: 0.51 })
  return {
    seeds, leaf, skin, cut, seedMaterial,
    dispose() {
      seeds.dispose()
      leaf.dispose()
      skin.dispose()
      cut.dispose()
      seedMaterial.dispose()
    },
  }
}
