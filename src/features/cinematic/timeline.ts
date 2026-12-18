export const chapters = [
  { id: 'home', label: 'The Masterpiece', start: 0, still: 0 },
  { id: 'surface', label: 'Beyond the Surface', start: 0.23, still: 0.40 },
  { id: 'anatomy', label: 'The Anatomy of Flavor', start: 0.43, still: 0.475 },
  { id: 'reconstruction', label: 'From Imagination to Art', start: 0.76, still: 0.945 },
  { id: 'finale', label: 'Your Imagination Has No Recipe', start: 1, still: 1 },
] as const

export const ingredients = [
  { id: 'sponge', still: 0.475, name: 'Chocolate sponge', description: 'Dark cocoa gives an airy crumb its depth and a gentle, roasted finish.', target: [0.15, -0.10, 0.38] },
  { id: 'ganache', still: 0.54, name: 'Ganache', description: 'Slow-poured chocolate catches the light as it folds over the edge.', target: [-0.13, 1.14, 0.25] },
  { id: 'cream', still: 0.607, name: 'Cream', description: 'Softness that brings every layer together.', target: [0.08, -0.81, 0.65] },
  { id: 'strawberry', still: 0.671, name: 'Strawberry', description: 'Freshness, color and natural expression.', target: [1.23, -0.59, 1.14] },
  { id: 'chocolate', still: 0.737, name: 'Chocolate curls', description: 'Depth, intensity and a touch of indulgence.', target: [0.04, 1.95, 0.30] },
] as const

export type ChapterId = typeof chapters[number]['id']
export type IngredientId = typeof ingredients[number]['id']

export type FilmInput = {
  progress: number
  focus: IngredientId | null
  yaw: number
  pitch: number
  hoverX: number
  hoverY: number
  invalidate?: () => void
}

type Triplet = readonly [number, number, number]
type Pose = { position: Triplet; rotation: Triplet; scale: number }

const pose = (position: Triplet, rotation: Triplet = [0, 0, 0], scale = 1): Pose => ({ position, rotation, scale })

export const layers = {
  base: {
    closed: pose([0, -1.52, 0]),
    open: pose([-0.04, -1.69, 0.02], [0.03, 0.02, -0.13]),
    lift: 0.23, join: 0.84, ingredient: 'sponge',
  },
  center: {
    closed: pose([0, -0.84, 0]),
    open: pose([0.16, -0.16, 0.05], [0.14, 0.1, 0.09]),
    lift: 0.13, join: 0.87, ingredient: 'sponge',
  },
  crown: {
    closed: pose([0, -0.45, 0]),
    open: pose([-0.08, 0.59, -0.05], [0.07, -0.12, -0.07]),
    lift: 0.12, join: 0.88, ingredient: 'sponge',
  },
  glaze: {
    closed: pose([0, -0.45, 0]),
    open: pose([-0.13, 1.18, 0], [0.035, 0.10, 0.12]),
    lift: 0.085, join: 0.92, ingredient: 'ganache',
  },
  garnish: {
    closed: pose([0, -0.45, 0]),
    open: pose([0.03, 1.58, 0.15], [0.08, -0.20, -0.10], 0.95),
    lift: 0.055, join: 0.955, ingredient: 'chocolate',
  },
  cream: {
    closed: pose([0, -1.18, 0]),
    open: pose([0.08, -0.81, 0.09], [-0.08, 0.09, -0.11]),
    lift: 0.16, join: 0.85, ingredient: 'cream',
  },
  berries: {
    closed: pose([0, -1.18, 0]),
    open: pose([0.01, -0.58, 0.39], [0.06, -0.15, 0.09]),
    lift: 0.19, join: 0.90, ingredient: 'strawberry',
  },
  leftBerry: {
    closed: pose([-0.86, 0.02, 0.07], [0.24, -0.24, -0.58], 0.56),
    open: pose([-2.15, 0.96, 0.29], [0.24, -0.24, -0.58], 0.88),
    lift: 0.11, join: 0.94, ingredient: 'strawberry',
  },
  rightBerry: {
    closed: pose([0.32, 0.04, -0.38], [0.47, 0.4, 0.62], 0.61),
    open: pose([2.03, 0.42, 0.66], [0.47, 0.4, 0.62], 0.89),
    lift: 0.14, join: 0.94, ingredient: 'strawberry',
  },
  slicedBerry: {
    closed: pose([-1.02, -0.09, 0.40], [-0.24, 0.26, -0.53], 0.48),
    open: pose([-2.0, -0.53, 0.71], [-0.24, 0.26, -0.53], 0.73),
    lift: 0.18, join: 0.94, ingredient: 'strawberry',
  },
  rightShard: {
    closed: pose([0.64, -0.05, -0.35], [0.8, 0.36, 0.62], 0.74),
    open: pose([2.02, 1.20, -0.31], [0.8, 0.36, 0.62], 0.94),
    lift: 0.08, join: 0.945, ingredient: 'chocolate',
  },
  leftShard: {
    closed: pose([-0.19, -0.11, 0.52], [0.52, 0.61, 0.37], 0.60),
    open: pose([-2.0, -1.3, 0.33], [0.52, 0.61, 0.37], 0.74),
    lift: 0.11, join: 0.96, ingredient: 'chocolate',
  },
} satisfies Record<string, { closed: Pose; open: Pose; lift: number; join: number; ingredient: IngredientId }>

export type LayerId = keyof typeof layers
export const mix = (a: number, b: number, weight: number) => a + (b - a) * weight

export function transition(value: number, start: number, end: number) {
  const ratio = Math.max(0, Math.min(1, (value - start) / (end - start)))
  return ratio * ratio * (3 - 2 * ratio)
}

export function separation(id: LayerId, progress: number) {
  const { lift, join } = layers[id]
  return transition(progress, lift, lift + 0.16) * (1 - transition(progress, join - 0.10, join))
}

const stops = [
  { at: 0, yaw: -0.12, height: 1.51, distance: 8.40, x: 0, y: -0.68, z: 0 },
  { at: 0.24, yaw: 0.17, height: 0.96, distance: 9.40, x: 0, y: -0.31, z: 0 },
  { at: 0.42, yaw: -0.21, height: 0.94, distance: 9.07, x: 0, y: -0.20, z: 0 },
  { at: 0.475, yaw: 0.21, height: 1.08, distance: 7.78, x: 0.1, y: -0.21, z: 0.10 },
  { at: 0.54, yaw: -0.30, height: 2.02, distance: 7.68, x: -0.07, y: 0.55, z: 0.12 },
  { at: 0.607, yaw: 0.24, height: 1.15, distance: 7.92, x: 0.02, y: -0.49, z: 0.15 },
  { at: 0.671, yaw: 0.35, height: 1.26, distance: 7.55, x: 0.68, y: -0.35, z: 0.28 },
  { at: 0.737, yaw: -0.24, height: 2.54, distance: 7.80, x: 0.10, y: 0.89, z: 0.04 },
  { at: 0.775, yaw: -0.09, height: 1.65, distance: 9.27, x: 0, y: -0.22, z: 0 },
  { at: 1, yaw: 0.21, height: 1.84, distance: 8.01, x: 0, y: -0.62, z: 0 },
]

export function storyboardCamera(progress: number) {
  const index = Math.max(1, stops.findIndex((stop) => stop.at >= progress))
  const from = stops[index - 1]
  const to = stops[index]
  const weight = transition(progress, from.at, to.at)
  return {
    x: mix(from.x, to.x, weight), y: mix(from.y, to.y, weight), z: mix(from.z, to.z, weight),
    yaw: mix(from.yaw, to.yaw, weight), height: mix(from.height, to.height, weight),
    distance: mix(from.distance, to.distance, weight),
  }
}

export function ingredientAt(progress: number) {
  const index = Math.floor((progress - 0.443) / 0.066)
  return ingredients[Math.max(0, Math.min(ingredients.length - 1, index))]
}
