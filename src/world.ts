import { z } from 'zod'
import { CatmullRomCurve3, Vector3 } from 'three'

export const landscapes = [
  'Open Meadow',
  'Woodland',
  'Snowy Forest',
  'Castle Grounds',
  'Hillside',
  'Village Outskirts',
  'Lakeside',
  'Autumn Grove',
  'Sand Hills',
] as const
export type Landscape = (typeof landscapes)[number]
export const kinds = [
  'Cottage',
  'Tower',
  'Fence',
  'Wall',
  'Dirt',
  'Stone',
  'Raise',
  'Lower',
  'Level',
  'Tree',
  'Blossom',
  'Rose',
  'Rock',
  'Pond',
  'Flowers',
  'Erase',
  'Restore',
  'Smooth',
] as const
export type Kind = (typeof kinds)[number]
export const groups: Kind[][] = [
  ['Cottage'],
  ['Tower'],
  ['Fence', 'Wall'],
  ['Dirt', 'Stone'],
  ['Raise', 'Lower', 'Level', 'Smooth', 'Restore'],
  ['Tree', 'Blossom', 'Rose', 'Flowers', 'Rock', 'Erase'],
  ['Pond'],
]
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export function random(seed: number) {
  let n = seed | 0
  return () => ((n = (Math.imul(n, 1664525) + 1013904223) | 0) >>> 0) / 4294967296
}
export const tau = 2 * Math.PI
const coord = z.number().min(-60).max(60)
const point = z.object({ x: coord, z: coord })
export type Point = z.infer<typeof point>
const colour = z.string().regex(/^#[0-9a-f]{6}$/i)
const size = z.number().min(0.2).max(12)
const item = point.extend({
  id: z.string().min(1).max(80),
  kind: z.enum(kinds),
  seed: z.int(),
  angle: z.number().min(-360).max(360),
  w: size,
  d: size,
  h: size,
  lift: z.number().min(0).max(5),
  pitch: size,
  curve: z.number().min(-0.32).max(0.5).default(0.14),
  thickness: z.number().min(0.55).max(1.85).default(1),
  eaves: z.number().min(0).max(0.8),
  roof: colour,
  wall: colour,
  finish: z.enum(['Timber', 'Lime', 'Masonry']),
  profile: z.enum(['Gable', 'Hip', 'Offset', 'Lean-to']).optional(),
  support: z.string().min(1).max(80).optional(),
  wear: z.number().min(0).max(1).optional(),
  crown: z.enum(['Watchtower', 'Belfry']).optional(),
  carve: z.enum(['Front', 'Side']).optional(),
  cutDepth: z.number().min(0.35).max(12).optional(),
  cutBack: z.boolean().optional(),
  cutOffset: z.number().min(-1).max(1).optional(),
  cutWidth: z.number().min(0.75).max(6).optional(),
  cutHeight: z.number().min(1.15).max(6).optional(),
  passage: z.boolean().optional(),
  flat: z.boolean(),
  chimney: z.boolean(),
  shutters: colour,
  timber: colour.optional(),
  trim: colour.optional(),
  frames: colour.optional(),
  door: colour.optional(),
  closed: z.boolean().optional(),
  arch: z.number().min(0).max(1.2).optional(),
  connection: z.enum(['Auto', 'Ground', 'Stairs', 'Bridge']).optional(),
  form: z.enum(['House', 'Porch', 'Terrace', 'Ruin']).optional(),
  gain: z.number().min(0.05).max(5).optional(),
  falloff: z.number().min(0.2).max(1).optional(),
  fittings: z
    .record(
      z.string().regex(/^[0-9]{1,3}$/),
      z.object({
        along: z.number().min(-0.5).max(0.5).optional(),
        x: z.number().min(-0.6).max(0.6),
        y: z.number().min(-0.5).max(0.5),
        width: z.number().min(0.65).max(1.35),
        height: z.number().min(0.65).max(1.35),
        style: z.enum(['Auto', 'Lattice', 'Cross', 'Round', 'Segmental']),
      }),
    )
    .refine((v) => Object.keys(v).length <= 64)
    .optional(),
  points: z.array(point).max(600),
  level: z.number().min(-6).max(9),
  bays: z
    .record(z.string().regex(/^[0-9]+$/), z.enum(['Window', 'Door', 'Lantern', 'Blank']))
    .refine((a) => Object.keys(a).length <= 64),
})
export type Item = z.infer<typeof item>
const camera = point.extend({
  yaw: z.number(),
  tilt: z.number().min(0.1).max(1.56),
  distance: z.number().min(4).max(70),
})
export const schema = z
  .object({
    version: z.literal(1),
    environment: z.enum(landscapes).optional(),
    seed: z.int().optional(),
    name: z.string().trim().min(1).max(32),
    id: z.string().min(1).max(80),
    items: z.array(item).max(2000),
    hour: z.number().min(0).max(24),
    auto: z.boolean(),
    camera,
  })
  .superRefine((w, c) => {
    const ids = new Set()
    let cost = 0
    for (const a of w.items) {
      cost += building(a) ? 20 : 1 + a.points.length / 20
      if (
        ids.has(a.id) ||
        a.id.startsWith('tile:') ||
        (building(a) && (Math.min(a.w, a.d) < 1.8 || a.h < (a.flat ? 0.55 : 1.8))) ||
        (line(a) && a.points.length < 2) ||
        a.points.some((p, i) => i && dist(p, a.points[i - 1]) > 12)
      )
        c.addIssue({ code: 'custom', message: 'Invalid object' })
      ids.add(a.id)
    }
    const homes = new Map(w.items.filter((a) => a.kind === 'Cottage').map((a) => [a.id, a]))
    for (const item of w.items) {
      if (!item.support) continue
      const visited = new Set([item.id])
      let parent: string | undefined = item.support
      while (parent) {
        if (item.kind !== 'Cottage' || visited.has(parent) || !homes.has(parent)) {
          c.addIssue({ code: 'custom', message: 'Invalid wing attachment' })
          break
        }
        visited.add(parent)
        parent = homes.get(parent)?.support
      }
    }
    if (cost > 4000) c.addIssue({ code: 'custom', message: 'Scene too large' })
  })
export type World = z.infer<typeof schema>
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
export const building = (a: Item) => a.kind === 'Cottage' || a.kind === 'Tower'
export const path = (a: Item) => a.kind === 'Stone' || a.kind === 'Dirt'
export const boundary = (a: Item) => a.kind === 'Fence' || a.kind === 'Wall'
export const line = (a: Item) => path(a) || boundary(a)
export const sculpt = (a: Item) =>
  ['Raise', 'Lower', 'Level', 'Pond', 'Erase', 'Smooth', 'Restore'].includes(a.kind)
export const brush = (a: Item) => line(a) || sculpt(a) || a.kind === 'Flowers'
export const radius = (a: Item) => (building(a) ? Math.hypot(a.w, a.d) / 2 + a.eaves + 0.6 : a.w)
export const angle = (a: Item) => (a.angle * Math.PI) / 180
export function local(a: Item, p: Point) {
  const c = Math.cos(angle(a)),
    s = Math.sin(angle(a)),
    x = p.x - a.x,
    z = p.z - a.z
  return { x: x * c - z * s, z: x * s + z * c }
}
export function globalPoint(a: Item, x: number, z: number) {
  const c = Math.cos(angle(a)),
    s = Math.sin(angle(a))
  return { x: a.x + x * c + z * s, z: a.z + z * c - x * s }
}
export function inside(a: Item, p: Point, pad = 0) {
  const { x, z } = local(a, p)
  if (a.kind === 'Tower') return (x / (a.w / 2 + pad)) ** 2 + (z / (a.d / 2 + pad)) ** 2 <= 1
  return Math.abs(x) <= a.w / 2 + pad && Math.abs(z) <= a.d / 2 + pad
}
export function make(kind: Kind, x: number, z: number, opts: Partial<Item> = {}): Item {
  const tower = kind === 'Tower'
  return {
    id: crypto.randomUUID(),
    seed: Math.floor(Math.random() * 1e7),
    kind,
    x,
    z,
    angle: 0,
    w: tower
      ? 2.86
      : kind === 'Cottage'
        ? 4.25
        : kind === 'Pond'
          ? 3
          : kind === 'Tree'
            ? 4.25
            : kind === 'Blossom'
              ? 3
              : kind === 'Rock'
                ? 0.85
                : kind === 'Rose'
                  ? 1.25
                  : 1.6,
    d: tower ? 2.86 : 3.46,
    h: tower ? 5.15 : kind === 'Cottage' ? 2.62 : kind === 'Wall' ? 1.28 : 0.77,
    curve: 0.14,
    thickness: 1,
    pitch: tower ? 2.47 : 2.08,
    eaves: 0.28,
    lift: 0,
    flat: false,
    chimney: !tower,
    wall: tower ? '#c7baa5' : '#efe1c9',
    roof: tower ? '#637689' : '#b4684e',
    finish: tower ? 'Masonry' : 'Timber',
    shutters: '#668981',
    points: [],
    level: 0,
    bays: {},
    ...opts,
  }
}
export const home = { x: 0, z: 0, distance: 32, yaw: 0.25, tilt: 0.36 }
export function createWorld(name = 'Briar Glen', village = true, starter = false): World {
  const items: Item[] = [],
    r = random(31)
  const add = (k: Kind, x: number, z: number, o: Partial<Item> = {}) =>
    items.push(make(k, x, z, { seed: Math.floor(r() * 1e6), ...o }))
  function stroke(k: Kind, w: number, p: number[][]) {
    add(k, p[0][0], p[0][1], { w, points: p.map(([x, z]) => ({ x, z })) })
  }
  if (starter) {
    stroke('Pond', 3.28, [
      [4, 4.3],
      [6, 3.3],
      [9, 3.8],
      [11, 6],
    ])
    stroke('Dirt', 1.21, [
      [-1.1, 1.1],
      [-1.22, 2.46],
      [-0.56, 4.17],
      [-1.12, 5.6],
      [-3, 7.3],
      [-3.55, 9.1],
      [-1.8, 13],
      [-2, 18],
    ])
    stroke('Fence', 0.8, [
      [-6, 2.6],
      [-5, 3.54],
      [-3.15, 3.91],
      [-2.34, 4.7],
      [-3.48, 5.88],
      [-5.22, 7.3],
    ])
    stroke('Wall', 0.72, [
      [2, -2.4],
      [3.2, -1.26],
      [6, -0.87],
      [7.6, -1.3],
    ])
    items.at(-1)!.h = 0.71
    add('Cottage', -1.22, -0.52, { angle: 3, w: 4.72, d: 4.32, h: 3.86, pitch: 2.12 })
    add('Cottage', -4.02, -1.23, {
      angle: 86,
      w: 3.16,
      d: 2.97,
      h: 2.36,
      pitch: 1.55,
      finish: 'Lime',
      chimney: false,
      roof: '#946050',
      bays: { 10: 'Window' },
    })
    add('Tree', -6.36, 0.36, { w: 4.78 })
    add('Tree', 4.9, -2.11, { w: 5.33 })
    add('Blossom', 1.43, -3, { w: 3.26 })
    for (const [x, z, w] of [
      [-3, 2, 1.11],
      [-2.42, 1.89, 0.96],
      [-5.3, 1, 1.57],
      [0.25, 1.52, 0.89],
      [1, 1.53, 1.17],
      [3.87, -0.23, 1.31],
      [-4, 4.7, 1.13],
      [-4.52, 4.44, 0.93],
      [7, -0.35, 1.6],
      [1.97, 5.74, 0.75],
    ])
      add('Rose', x, z, { w })
    for (const [x, z] of [
      [1.64, 6.14],
      [2.3, 6.56],
      [3.9, 0.5],
      [-5.46, 5.38],
    ])
      add('Rock', x, z, { w: 1.2 })
    stroke('Flowers', 0.68, [
      [-4.3, 2.12],
      [-3.5, 2.64],
      [-2.55, 2.52],
    ])
  } else if (village) {
    stroke('Pond', 3.85, [
      [6, 6.7],
      [8, 5],
      [10, 5.3],
      [13, 7],
    ])
    stroke('Dirt', 1.53, [
      [0, 1],
      [0.1, 3],
      [0.75, 4.8],
      [-0.5, 7],
      [-0.8, 9],
      [1, 12],
      [0, 17],
      [-4, 22],
    ])
    stroke('Dirt', 1.2, [
      [-4, 2],
      [-3.6, 3.6],
      [0, 4],
      [4, 3.2],
      [4.55, 1.3],
    ])
    stroke('Fence', 1, [
      [-5, 4.8],
      [-2, 5],
      [-1, 5.7],
      [-2.2, 8],
      [-2, 10],
      [-0.5, 13],
    ])
    stroke('Fence', 1, [
      [6, 1.5],
      [8, 1.6],
      [10, 0.2],
      [11, -3],
      [13, -5],
    ])
    add('Cottage', 0, 0, { w: 4.6, d: 4.6, h: 4.15, pitch: 2.28, angle: 6 })
    add('Cottage', -3.95, 0.44, { w: 3.7, h: 2.76, angle: -8, roof: '#b87155' })
    add('Cottage', 4.05, -0.38, {
      w: 4.25,
      h: 2.65,
      pitch: 1.8,
      angle: 12,
      wall: '#f2d299',
      roof: '#a25e49',
    })
    add('Tower', 2.15, -2.75, { w: 3.25, d: 3.25, h: 6.4, pitch: 2.8 })
    add('Cottage', -2.9, -2.15, { w: 3.9, d: 3.8, h: 3.65, pitch: 1.9, angle: 90, roof: '#a35f46' })
    for (const [x, z, w] of [
      [-8.3, 0.2, 3.4],
      [-6.7, 6.4, 2.8],
      [7, -2, 3.6],
      [12, 1, 3.8],
      [-12, -8, 4],
      [3, -12, 4.2],
    ])
      add(x === -8.3 ? 'Blossom' : 'Tree', x, z, { w })
    for (const [x, z] of [
      [-5.9, 2.4],
      [-5.2, 2.65],
      [-2.5, 2.6],
      [-1.75, 2.7],
      [1.7, 2.55],
      [2.6, 2.23],
      [6.24, 2.03],
      [6.8, 1],
      [-4.5, 5.5],
      [-2.6, 7.6],
      [2.15, 7.7],
      [5.8, 9.9],
      [9.7, 1.3],
    ])
      add('Rose', x, z, { w: 0.85 + r() * 0.6 })
  }
  for (const [x, z, w] of [
    [-10, -3, 6.4],
    [-8, -6, 5.4],
    [8.3, -5, 6.5],
    [13, -2, 6],
    [-12, 4, 5.6],
    [15, 7, 5],
    [-5, -10, 6],
    [0, -13, 5],
    [6, -14, 6],
  ])
    add('Tree', x, z, { w })
  for (let i = 0; i < 83; i++) {
    const t = i * 2.4,
      d = 17 + r() * 25
    add(r() < 0.035 ? 'Blossom' : 'Tree', Math.cos(t) * d, Math.sin(t) * d, { w: 3 + r() * 5 })
  }
  for (let i = 0; i < 62; i++) {
    const t = i * 2.4,
      d = 9 + r() * 20
    add(r() < 0.35 ? 'Rose' : 'Rock', Math.cos(t) * d, Math.sin(t) * d, { w: 0.6 + r() * 1.35 })
  }
  return {
    name,
    id: crypto.randomUUID(),
    items,
    hour: 14,
    auto: false,
    camera: starter ? { x: 0, z: 0.72, yaw: 0.35, tilt: 0.389, distance: 25.8 } : { ...home },
    version: 1,
  }
}
export function samples(a: Item, step = 0.28) {
  if (a.points.length < 2) return a.points.length ? a.points : [{ x: a.x, z: a.z }]
  const curve = new CatmullRomCurve3(a.points.map((p) => new Vector3(p.x, 0, p.z)))
  curve.arcLengthDivisions = Math.max(100, a.points.length * 8)
  return curve
    .getSpacedPoints(Math.min(4000, Math.max(1, Math.ceil(curve.getLength() / step))))
    .map(({ x, z }) => ({ x, z }))
}
export class History {
  past: Item[][] = []
  future: Item[][] = []
  push(before: Item[], after: Item[]) {
    if (JSON.stringify(before) === JSON.stringify(after)) return false
    this.past.push(before)
    if (this.past.length > 60) this.past.shift()
    this.future = []
    return true
  }
  step(now: Item[], redo = false) {
    const [from, to] = redo ? [this.future, this.past] : [this.past, this.future]
    const next = from.pop()
    if (!next) return now
    to.push(now)
    return next
  }
}
