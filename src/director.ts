import { building, clamp, dist, inside, path, type World, type Point } from './world'
import { Field, smooth } from './field'
type View = World['camera']
export function offset(v: View, d: number) {
  return { x: v.x + Math.sin(v.yaw) * d, z: v.z + Math.cos(v.yaw) * d }
}
export function safe(v: View, f: Field, aspect: number, aim = f.height(v) + 2.12, trees = false) {
  const d = v.distance * clamp(1.14 / aspect, 1, 1.64) * Math.cos(v.tilt)
  const p = offset(v, d)
  let rise = Math.max(f.height(p) + 1 - aim, d * Math.tan(v.tilt))
  for (const a of f.near(p.x, p.z, 1)) {
    if (trees && (a.kind === 'Tree' || a.kind === 'Blossom') && dist(a, p) < a.w * 0.59 + 0.5)
      rise = Math.max(rise, f.height(a) + a.w * 1.72 + 0.3 - aim)
    if (building(a) && inside(a, p, a.eaves + 0.6))
      rise = Math.max(rise, f.base(a).y + a.h + (a.flat ? 0.6 : a.pitch) + 1.28 - aim)
  }
  return rise
}
function score(v: View, f: Field, aspect: number) {
  const n = v.distance * clamp(1.14 / aspect, 1, 1.64) * Math.cos(v.tilt),
    start = f.height(v) + 2.12
  let cost = 0
  for (let i = 2; i <= 16; i++) {
    const p = offset(v, (n * i) / 16),
      height = start + (n * Math.tan(v.tilt) * i) / 16
    if (f.height(p) > height - 0.55) cost += 50
    for (const a of f.near(p.x, p.z, 0.6)) {
      const tree = a.kind === 'Tree' || a.kind === 'Blossom'
      if (!(tree ? dist(a, p) < a.w * 0.47 : building(a) && inside(a, p, a.eaves + 0.45))) continue
      if (
        f.height(a) + (tree ? a.w * 1.5 : f.base(a).y - f.height(a) + a.h + (a.flat ? 0.5 : a.pitch)) >
        height - 0.5
      )
        cost += i
    }
  }
  return cost
}
export function between(a: View, b: View, t: number) {
  const frame = { ...a },
    u = smooth(t)
  for (const k of Object.keys(a) as (keyof View)[]) {
    const phase = k === 'x' || k === 'z' ? smooth(t + 0.06 * Math.sin(Math.PI * t)) : u
    frame[k] += (b[k] - a[k]) * phase
  }
  return frame
}
const steps = 48
export function route(a: View, b: View, f: Field, aspect: number) {
  const clearance = Array.from({ length: steps + 1 }, (_, i) => {
    const v = between(a, b, i / steps)
    return (
      safe(v, f, aspect, undefined, true) - v.distance * clamp(1.14 / aspect, 1, 1.64) * Math.sin(v.tilt)
    )
  })
  // Widen obstacles into eased ascents and descents, so the camera starts
  // climbing before the eye arrives at a branch, parapet or ridge.
  return clearance.map((_, i) =>
    clearance.reduce((y, n, j) => Math.max(y, n * (1 - smooth((Math.abs(i - j) - 1) / 14))), 0),
  )
}
export function plan(f: Field, index: number, yaw: number, from?: View, aspect = 1.5): View {
  const homes = f.items.filter(building),
    water = f.items.find((a) => a.kind === 'Pond'),
    lane = f.items.find(path)
  const subject = homes[(index * 7 + Math.floor(index / 5)) % Math.max(homes.length, 1)]
  let target: Point = subject ?? water ?? lane ?? { x: 0, z: 0 },
    tilt = 0.36,
    distance = 25
  switch (index % 5) {
    case 0:
      if (homes.length) {
        target = homes.reduce((p, a) => ({ x: p.x + a.x / homes.length, z: p.z + a.z / homes.length }), {
          x: 0,
          z: 0,
        })
        distance = clamp(19 + Math.max(...homes.map((a) => dist(a, target) + a.w / 2)) * 1.87, 25, 48)
      }
      tilt = 0.56
      break
    case 1:
      if (water) target = { x: (water.x + target.x) / 2, z: (water.z + target.z) / 2 }
      tilt = 0.24
      break
    case 2:
      distance = subject ? clamp((subject.h + subject.pitch + 2) * 2.63, 15, 38) : 18
      tilt = 0.28
      break
    case 3:
      if (lane) target = lane.points[Math.floor(lane.points.length * 0.36)]
      tilt = 0.46
      distance = 22
      break
    case 4: {
      const group = homes.filter((h) => dist(h, target) < 9)
      if (group.length > 1)
        target = {
          x: group.reduce((n, h) => n + h.x, 0) / group.length,
          z: group.reduce((n, h) => n + h.z, 0) / group.length,
        }
      tilt = 0.68
      distance = clamp(20 + group.length * 1.77, 24, 39)
    }
  }
  let best: View = { x: target.x, z: target.z, tilt, distance, yaw },
    min = Infinity
  const sign = Math.sin(index * 2.4) > 0.25 ? -1 : 1
  for (const delta of [0.39, -0.58, 0.93, -1.18, 1.63, -1.65]) {
    const v = { x: target.x, z: target.z, tilt, distance, yaw: yaw + sign * delta }
    let cost = score(v, f, aspect) + Math.abs(delta) * 2 + (delta < 0 ? 1 : 0)
    if (from) {
      const heights = route(from, v, f, aspect)
      cost += Math.max(...heights) * 8 + heights.at(-1)! * 13
      for (let i = 1; i < 5; i++) cost += score(between(from, v, i / 5), f, aspect) * 0.11
    }
    if (cost < min) {
      min = cost
      best = v
    }
  }
  return best
}
export class Director {
  active = false
  still = false
  speed = 1
  elapsed = 0
  index = 0
  aspect = 1.5
  transit = 0
  elevations: number[] = []
  lift = 0
  from!: View
  to!: View
  start(v: View, f: Field) {
    this.active = true
    this.index = -1
    this.lift = 0
    this.next(v, f)
  }
  next(v: View, f: Field) {
    this.from = { ...v }
    this.to = plan(f, ++this.index, v.yaw, v, this.aspect)
    this.elevations = route(v, this.to, f, this.aspect)
    this.elapsed = 0
    this.transit = (this.index ? 10 : 5) + Math.abs(this.to.yaw - v.yaw) * 4 + dist(this.to, v) * 0.34
  }
  step(dt: number, v: View, f: Field) {
    if (this.still || !this.speed) return
    this.elapsed += dt * this.speed
    const t = clamp(this.elapsed / this.transit)
    Object.assign(v, between(this.from, this.to, t))
    const u = t * steps,
      i = Math.min(steps - 1, Math.floor(u))
    this.lift = this.elevations[i] * (1 - (u - i)) + this.elevations[i + 1] * (u - i)
    if (this.elapsed > this.transit + 8 + ((this.index * 7) % 12)) this.next(v, f)
  }
}
