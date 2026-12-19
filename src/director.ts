import { building, clamp, dist, inside, path, type World, type Point } from './world'
import { Field, smooth } from './field'
type View = World['camera']
export function offset(v: View, d: number) {
  return { x: v.x + Math.sin(v.yaw) * d, z: v.z + Math.cos(v.yaw) * d }
}
export function safe(v: View, f: Field, aspect: number) {
  const d = v.distance * clamp(1.14 / aspect, 1, 1.64) * Math.cos(v.tilt)
  const aim = f.height(v) + 2.76
  const p = offset(v, d)
  let rise = Math.max(f.height(p) + 1 - aim, d * Math.tan(v.tilt))
  for (const a of f.near(p.x, p.z, 1)) {
    if (building(a) && inside(a, p, a.eaves + 0.6))
      rise = Math.max(rise, f.base(a).y + a.h + (a.flat ? 0.6 : a.pitch) + 0.85 - aim)
  }
  return rise
}
function score(v: View, f: Field) {
  const n = v.distance * Math.cos(v.tilt),
    start = f.height(v) + 2.76
  let cost = 0
  for (let i = 2; i <= 16; i++) {
    const p = offset(v, (n * i) / 16),
      height = start + (n * Math.tan(v.tilt) * i) / 16
    if (f.height(p) > height - 0.55) cost += 50
    for (const a of f.near(p.x, p.z, 0.6)) {
      const tree = a.kind === 'Tree' || a.kind === 'Blossom'
      if (!(tree ? dist(a, p) < a.w * 0.47 : building(a) && inside(a, p, a.eaves + 0.45))) continue
      if (f.height(a) + (tree ? a.w * 1.24 : a.lift + a.h + (a.flat ? 0.5 : a.pitch)) > height - 0.5)
        cost += i
    }
  }
  return cost
}
export function plan(f: Field, index: number, yaw: number): View {
  const homes = f.items.filter(building),
    water = f.items.find((a) => a.kind === 'Pond'),
    lane = f.items.find(path)
  const subject = homes[index % Math.max(homes.length, 1)]
  let target: Point = subject ?? { x: 0, z: 0 },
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
    case 4:
      tilt = 0.73
      distance = 35
  }
  let best: View = { x: target.x, z: target.z, tilt, distance, yaw },
    min = Infinity
  for (const delta of [0.58, 1.1, -0.53, 1.56, -1.25, 2.07, -2]) {
    const v = { ...best, yaw: yaw + delta }
    const cost = score(v, f) + score({ ...v, yaw: v.yaw + 0.19 }, f) + Math.abs(delta)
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
  from!: View
  to!: View
  start(v: View, f: Field) {
    this.active = true
    this.from = { ...v }
    this.elapsed = this.index = 0
    this.to = plan(f, 0, v.yaw)
  }
  next(v: View, f: Field) {
    this.from = { ...v }
    this.to = plan(f, ++this.index, v.yaw)
    this.elapsed = 0
  }
  step(dt: number, v: View, f: Field) {
    if (this.still || !this.speed) return
    this.elapsed += dt * this.speed
    const transit = this.index ? 12 : 5
    const t = smooth(this.elapsed / transit)
    for (const key of Object.keys(v) as (keyof View)[])
      v[key] = this.from[key] + (this.to[key] - this.from[key]) * t
    v.yaw += 0.2 * smooth((this.elapsed - transit) / 15)
    if (this.elapsed > transit + 15) this.next(v, f)
  }
}
