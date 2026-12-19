import { z } from 'zod'
import { CatmullRomCurve3, Vector3 } from 'three'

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
] as const
export type Kind = (typeof kinds)[number]
export const groups: Kind[][] = [
  ['Cottage'],
  ['Tower'],
  ['Fence', 'Wall'],
  ['Dirt', 'Stone'],
  ['Raise', 'Lower', 'Level'],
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
  curve:z.number().min(-.32).max(.5).default(.14),
  thickness:z.number().min(.55).max(1.85).default(1),
  eaves: z.number().min(0).max(0.8),
  roof: colour,
  wall: colour,
  finish: z.enum(['Timber', 'Lime', 'Masonry']),
  flat: z.boolean(),
  chimney: z.boolean(),
  shutters: colour,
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
        (building(a) && (Math.min(a.w,a.d)<1.8||a.h<(a.flat?.55:1.8))) ||
        (line(a) && a.points.length < 2) ||
        a.points.some((p, i) => i && dist(p, a.points[i - 1]) > 12)
      )
        c.addIssue({ code: 'custom', message: 'Invalid object' })
      ids.add(a.id)
    }
    if (cost > 4000) c.addIssue({ code: 'custom', message: 'Scene too large' })
  })
export type World = z.infer<typeof schema>
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
export const building = (a: Item) => a.kind === 'Cottage' || a.kind === 'Tower'
export const path = (a: Item) => a.kind === 'Stone' || a.kind === 'Dirt'
export const boundary = (a: Item) => a.kind === 'Fence' || a.kind === 'Wall'
export const line = (a: Item) => path(a) || boundary(a)
export const sculpt = (a: Item) => ['Raise', 'Lower', 'Level', 'Pond', 'Erase'].includes(a.kind)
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
      ? 3
      : kind === 'Cottage'
        ? 4
        : kind === 'Pond'
          ? 3
          : kind === 'Tree'
            ? 4
            : kind === 'Blossom'
              ? 3
              : kind === 'Rock'
                ? 0.85
                : kind === 'Rose'
                  ? 1.25
                  : 1.6,
    d: tower ? 3 : 3.7,
    h: tower ? 5.8 : kind === 'Cottage' ? 3.85 : kind === 'Wall' ? 1.45 : 0.85,
    curve:.14,thickness:1,
    pitch: tower ? 2.7 : 1.95,
    eaves: 0.28,
    lift: 0,
    flat: false,
    chimney: !tower,
    wall: tower ? '#dac3a2' : '#ffe8ba',
    roof: tower ? '#536987' : '#bd522c',
    finish: tower ? 'Masonry' : 'Timber',
    shutters: '#447b86',
    points: [],
    level: 0,
    bays: {},
    ...opts,
  }
}
export const home = { x: 0, z: 0, distance: 32, yaw: 0.25, tilt: 0.36 }
export function createWorld(name = 'Briar Glen', village = true): World {
  const items: Item[] = [],
    r = random(31)
  const add = (k: Kind, x: number, z: number, o: Partial<Item> = {}) =>
    items.push(make(k, x, z, { seed: Math.floor(r() * 1e6), ...o }))
  function stroke(k: Kind, w: number, p: number[][]) {
    add(k, p[0][0], p[0][1], { w, points: p.map(([x, z]) => ({ x, z })) })
  }
  if (village) {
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
    add('Cottage', -3.95, 0.44, { w: 3.7, h: 2.76, angle: -8, roof: '#cb6536' })
    add('Cottage', 4.05, -0.38, {
      w: 4.25,
      h: 2.65,
      pitch: 1.8,
      angle: 12,
      wall: '#f2d299',
      roof: '#b04b28',
    })
    add('Tower', 2.15, -2.75, { w: 3.25, d: 3.25, h: 6.4, pitch: 2.8 })
    add('Cottage', -2.9, -2.15, { w: 3.9, d: 3.8, h: 3.65, pitch: 1.9, angle: 90, roof: '#ad4929' })
    for (const [x, z, w] of [
      [-8.3, 0.2, 3.4],
      [-6.7, 6.4, 2.8],
      [7, -2, 3.6],
      [12, 1, 3.8],
      [-12, -8, 4],
      [3, -12, 4.2],
    ])
      add('Blossom', x, z, { w })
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
    add(r() < 0.11 ? 'Blossom' : 'Tree', Math.cos(t) * d, Math.sin(t) * d, { w: 3 + r() * 5 })
  }
  for (let i = 0; i < 62; i++) {
    const t = i * 2.4,
      d = 9 + r() * 20
    add(r() < 0.35 ? 'Rose' : 'Rock', Math.cos(t) * d, Math.sin(t) * d, { w: 0.6 + r() * 1.35 })
  }
  return { name, id: crypto.randomUUID(), items, hour: 14, auto: false, camera: { ...home }, version: 1 }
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
