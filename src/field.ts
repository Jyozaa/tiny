import {
  brush,
  building,
  boundary,
  clamp,
  globalPoint,
  inside,
  local,
  path,
  radius,
  samples,
  sculpt,
  type Item,
  type Landscape,
  type Point,
} from './world'
export function smooth(n: number) {
  n = clamp(n)
  return n * n * (3 - 2 * n)
}
export function relief(x: number, z: number, env?: Landscape) {
  const d = Math.hypot(x, z)
  if (env === 'Sand Hills') {
    const wind = x * 0.35 - z * 0.19 + 1.15 * Math.sin(0.24 * z + 0.12 * x)
    const dune = (1 - Math.cos(wind)) * 0.98 + 0.39 * Math.sin(wind * 2 - 0.49)
    const drift = Math.sin(z * 0.46 + Math.cos(x * 0.32)) * 0.51
    return (
      0.09 * Math.sin(0.64 * x + 0.27 * z) +
      smooth((d - 2.6) / 7.3) * (dune + drift + 0.52) +
      smooth((d - 13) / 22) * (4.4 + 1.29 * Math.sin(z * 0.34 + x * 0.23))
    )
  }
  const ledge = (t: number) => smooth(t * 0.5 + 0.5)
  const extra =
    env === 'Castle Grounds'
      ? 3.35 * (1 - smooth((d - 6.5) / 6)) - 0.86 * smooth((x - 5) / 7)
      : env === 'Hillside'
        ? 1.15 * (ledge((x - z * 0.38 + 4) / 2.3) + ledge((x - z * 0.38 - 3) / 2.1) - 0.94) +
          0.077 * (x - z)
        : env === 'Woodland'
          ? smooth(d / 9) * (0.69 * Math.sin(z * 0.48) + 0.52 * Math.cos(x * 0.36))
          : env === 'Snowy Forest'
            ? smooth(d / 11) * (0.88 * Math.cos(x * 0.45 - z * 0.17))
            : env === 'Village Outskirts'
              ? 0.48 * Math.sin((x + z) * 0.27)
              : env === 'Autumn Grove'
                ? 0.66 * smooth(d / 9) * Math.sin(z * 0.45 + x * 0.3)
                : 0
  return (
    extra +
    (0.08 * Math.sin(x * 0.55) * Math.cos(z * 0.43) +
      smooth((d - 6) / 16) *
        (2.5 +
          1.6 * Math.sin(0.24 * x + 0.15 * z) +
          1.1 * Math.cos(0.33 * z) +
          0.65 * Math.sin(0.52 * x - 0.37 * z)) +
      smooth((d - 24) / 34) * 6)
  )
}
type Patch = { a: Item; p: Point[] }
function distance(x: number, z: number, p: Point[]) {
  let n = Infinity
  for (const v of p) n = Math.min(n, (x - v.x) ** 2 + (z - v.z) ** 2)
  return Math.sqrt(n)
}
export const cell = (x: number, z: number) => Math.floor(x / 4) * 1000 + Math.floor(z / 4)
export class Field {
  private modified = new Set<number>()
  private steps = new Map<number, Point[]>()
  reserve(centers: Point[]) {
    for (const p of centers) {
      for (let i = Math.floor((p.x - 1.2) / 4); i <= Math.floor((p.x + 1.2) / 4); i++)
        for (let j = Math.floor((p.z - 1.2) / 4); j <= Math.floor((p.z + 1.2) / 4); j++) {
          const key = i * 1000 + j
          if (!this.steps.has(key)) this.steps.set(key, [])
          this.steps.get(key)!.push(p)
        }
    }
  }
  onSteps(p: Point, pad = 0) {
    const bin = this.steps.get(cell(p.x, p.z))
    return !!bin && distance(p.x, p.z, bin) < 0.65 + pad
  }
  bins = new Map<number, Patch[]>()
  keys = new Map<Item, string>()
  private points = new Map<Item, Point[]>()
  private bases = new Map<Item, { y: number; depth: number }>()
  overlaps(a: Item, x: number, z: number, extent: number) {
    const r = (building(a) ? radius(a) + (a.lift > 0 ? Math.min(4, a.lift) : 0) : radius(a)) + extent
    return this.points.get(a)!.some((p) => Math.abs(p.x - x) < r && Math.abs(p.z - z) < r)
  }
  constructor(
    public items: Item[],
    public environment?: Landscape,
  ) {
    for (const a of items) {
      this.keys.set(a, JSON.stringify(a))
      const r = radius(a) + 1
      const patches = new Map<number, Patch>()
      const points = brush(a) ? samples(a, 0.21) : [a]
      this.points.set(a, points)
      for (const v of points) {
        for (let i = Math.floor((v.x - r) / 4); i <= Math.floor((v.x + r) / 4); i++)
          for (let j = Math.floor((v.z - r) / 4); j <= Math.floor((v.z + r) / 4); j++) {
            const key = i * 1000 + j
            let patch = patches.get(key)
            if (!patch) {
              patch = { a, p: [] }
              if (sculpt(a)) this.modified.add(key)
              patches.set(key, patch)
              if (!this.bins.has(key)) this.bins.set(key, [])
              this.bins.get(key)!.push(patch)
            }
            patch.p.push(v)
          }
      }
    }
  }
  near(x: number, z: number, r: number) {
    const set = new Set<Item>()
    for (let i = Math.floor((x - r) / 4); i <= Math.floor((x + r) / 4); i++)
      for (let j = Math.floor((z - r) / 4); j <= Math.floor((z + r) / 4); j++)
        for (const v of this.bins.get(i * 1000 + j) ?? []) set.add(v.a)
    return [...set]
  }
  at(x: number, z: number) {
    let y = relief(x, z, this.environment),
      water = -99,
      road = 0,
      stone = false,
      blocked = false,
      flowers = false,
      shade = 1,
      erase = false,
      fringe = 0,
      garden = 0,
      debris = 0,
      wear = 0
    const pos = { x, z }
    for (const { a, p } of this.bins.get(cell(x, z)) ?? []) {
      if (building(a)) {
        if (inside(a, pos, 0.185 + 0.059 * Math.sin(x * 7.5 - z * 4.2))) blocked = true
        if (inside(a, pos, 1.12)) {
          const q = local(a, pos)
          const edge =
            a.kind === 'Tower'
              ? Math.hypot(q.x, q.z) - a.w * 0.5
              : Math.max(Math.abs(q.x) - a.w * 0.5, Math.abs(q.z) - a.d * 0.5)
          // A sheltered strip beyond the drip line. Leave a worn strip
          // at the wall itself and let steps and painted paths break it.
          if (!a.passage && a.lift < 1.8)
            garden = Math.max(garden, smooth((edge - 0.11) / 0.24) * smooth((1.07 - edge) / 0.58))
          if (!a.passage && a.lift < 1.8)
            debris = Math.max(
              debris,
              (a.wear ?? 0.52) * smooth((edge - 0.17) / 0.22) * smooth((1.24 - edge) / 0.73),
            )
          wear = Math.max(wear, 0.84 * (1 - smooth((edge + 0.07 * Math.sin(x * 6 + z * 5)) / 0.98)))
          shade = Math.min(shade, 0.49 + 0.51 * smooth((edge + 0.08) / 1.16))
        }
        continue
      }
      const d = distance(x, z, p)
      if (path(a)) {
        const f = smooth(
          (a.w * 0.5 +
            0.195 -
            d +
            0.066 * Math.cos(x * 1.9 + z * 2.1) +
            0.043 * Math.sin(6 * x + z) * Math.sin(9 * z)) /
            0.41,
        )
        if (f > road || (f === road && a.kind === 'Stone')) {
          road = f
          stone = a.kind === 'Stone'
        }
        wear = Math.max(wear, 1 - smooth((d - 0.47 * a.w) / 0.69))
        if (d < a.w * 0.45 + 0.025) blocked = true
      } else if (boundary(a)) {
        fringe = Math.max(fringe, 1 - smooth(d / 1.18))
        shade = Math.min(shade, 0.62 + 0.38 * smooth(d / 0.68))
        if (d < (a.kind === 'Wall' ? 0.3 : 0.105) * a.thickness) blocked = true
      } else if (d < a.w) {
        const t = smooth((1 - d / a.w) / (a.falloff ?? 1))
        switch (a.kind) {
          case 'Raise':
          case 'Lower':
            y += t * (a.gain ?? 1) * (a.kind === 'Raise' ? 1 : -1) * Math.min(1.8, a.w * 0.53)
            break
          case 'Smooth':
            y += (a.level - y) * Math.min(1, a.gain ?? 0.5) * t
            break
          case 'Restore':
            y += (relief(x, z, this.environment) - y) * smooth(t * 1.52) * Math.min(1, a.gain ?? 1)
            if (t > 0.48) {
              water = -99
              erase = false
            }
            break
          case 'Level':
            y += (a.level - y) * Math.min(1, a.gain ?? 1) * smooth((2.1 * (1 - d / a.w)) / (a.falloff ?? 1))
            break
          case 'Pond': {
            const edge = 0.067 * Math.sin(x * 4.49 + z * 1.43) + 0.042 * Math.sin(z * 3.86 - x * 1.31)
            const v = smooth((1 - (d + edge) / a.w) * 2.5)
            fringe = Math.max(fringe, 1 - smooth(Math.abs(v - 0.25) * 3))
            y += (a.level - 0.8 - y) * v
            if (v > 0.08) water = a.level - 0.2
            break
          }
          case 'Erase':
            erase = true
            flowers = false
            break
          case 'Flowers':
            flowers = true
            erase = false
            break
          default:
            if (d < a.w * (a.kind === 'Tree' || a.kind === 'Blossom' ? 0.1 : 0.39)) blocked = true
            fringe = Math.max(fringe, t)
            shade = Math.min(shade, 1 - t * (a.kind === 'Rock' ? 0.56 : 0.38))
        }
      }
    }
    return {
      y: clamp(y, -5, 12),
      water,
      road,
      stone,
      blocked: blocked || this.onSteps(pos),
      garden,
      debris,
      flowers,
      shade,
      fringe,
      wear,
      erase,
    }
  }
  wallAt(p: Point, y: number) {
    for (const { a, p: points } of this.bins.get(cell(p.x, p.z)) ?? []) {
      if (
        (a.kind !== 'Wall' && !(a.kind === 'Fence' && a.closed)) ||
        distance(p.x, p.z, points) > 0.44 + a.thickness * 0.24
      )
        continue
      if (this.height(p) + a.h > y) return true
    }
    return false
  }
  height(p: Point) {
    if (!this.modified.has(cell(p.x, p.z))) return clamp(relief(p.x, p.z, this.environment), -5, 12)
    return this.at(p.x, p.z).y
  }
  base(a: Item) {
    const cached = this.bases.get(a)
    if (cached) return cached
    let high = this.height(a),
      low = high
    const nx = Math.ceil(a.w / 0.6),
      nz = Math.ceil(a.d / 0.6)
    for (let i = 0; i <= nx; i++)
      for (let j = 0; j <= nz; j++) {
        const p = globalPoint(a, a.w * (i / nx - 0.5), a.d * (j / nz - 0.5))
        if (!inside(a, p, 0.01)) continue
        const y = this.height(p)
        high = Math.max(high, y)
        low = Math.min(low, y)
      }
    // A wing sits on its parent's finished floor when the change in
    // grade is modest. Preserve headroom on a steep uphill bank.
    const host = a.support && this.items.find((v) => v.id === a.support)
    if (host && host.id !== a.id) {
      const seat = this.base(host).y - host.lift
      if (seat > high && seat - high < 0.74) high = seat
    }
    const base = { y: high + a.lift, depth: high - low + a.lift + 0.28 }
    this.bases.set(a, base)
    return base
  }
  visible(a: Item) {
    if (brush(a) || building(a)) return true
    const f = this.at(a.x, a.z)
    const pad = (a.kind === 'Tree' ? 0.39 : a.kind === 'Blossom' ? 0.25 : 0.14) * a.w
    return (
      f.water <= f.y &&
      f.road < 0.1 &&
      !this.onSteps(a, 0.1) &&
      !this.near(a.x, a.z, pad).some((b) => building(b) && inside(b, a, pad))
    )
  }
}
