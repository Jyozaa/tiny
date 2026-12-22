import { entrance } from './context'
import { angle, building, clamp, dist, inside, path, type World, type Point } from './world'
import { Field, smooth } from './field'
import { skyline } from './habitat'
type View = World['camera']
export function offset(v: View, d: number) {
  return { x: v.x + Math.sin(v.yaw) * d, z: v.z + Math.cos(v.yaw) * d }
}
export function safe(v: View, f: Field, aspect: number, aim = f.height(v) + 2.12, trees = false) {
  const d = v.distance * clamp(1.14 / aspect, 1, 1.64) * Math.cos(v.tilt)
  const p = offset(v, d)
  let rise = Math.max(f.height(p) + 1 - aim, d * Math.tan(v.tilt))
  if (trees) return Math.max(rise, skyline(f, p) + 0.4 - aim)
  for (const a of f.near(p.x, p.z, 1)) {
    if (building(a) && inside(a, p, a.eaves + 0.6))
      rise = Math.max(rise, f.base(a).y + a.h + (a.flat ? 0.6 : a.pitch) + 1.28 - aim)
  }
  return rise
}
export function score(v: View, f: Field, aspect: number, eye = 2.12) {
  const n = v.distance * clamp(1.14 / aspect, 1, 1.64) * Math.cos(v.tilt),
    start = f.height(v) + eye
  let cost = 0
  // Trace the centre and two shoulders of the subject. A tree near
  // the edge can frame the shot, but a blocked central ray dominates.
  const spread = clamp(v.distance * 0.053, 0.6, 2)
  for (let i = 1; i <= 16; i++) {
    const p = offset(v, (n * i) / 16),
      height = start + (n * Math.tan(v.tilt) * i) / 16
    if (f.height(p) > height - 0.55) cost += 50
    const margin = spread * (1 - i / 16)
    for (const a of f.near(p.x, p.z, margin + 0.6)) {
      const tree = a.kind === 'Tree' || a.kind === 'Blossom'
      if (tree ? dist(a, v) < 0.1 : building(a) && inside(a, v)) continue
      if (!tree && !building(a)) continue
      const occludes = (q: Point) => (tree ? dist(a, q) < a.w * 0.54 : inside(a, q, a.eaves + 0.13))
      const central = occludes(p)
      if (
        !central &&
        ![margin, -margin].some((u) =>
          occludes({ x: p.x + Math.cos(v.yaw) * u, z: p.z - Math.sin(v.yaw) * u }),
        )
      )
        continue
      if (
        f.height(a) + (tree ? a.w * 1.5 : f.base(a).y - f.height(a) + a.h + (a.flat ? 0.5 : a.pitch)) >
        height - 0.5
      )
        cost += central ? 24 + i : 2.6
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
export function route(a: View, b: View, f: Field, aspect: number, start = 2.12, end = 2.12) {
  const clearance = Array.from({ length: steps + 1 }, (_, i) => {
    const v = between(a, b, i / steps)
    return (
      safe(v, f, aspect, f.height(v) + start + (end - start) * smooth(i / steps), true) -
      v.distance * clamp(1.14 / aspect, 1, 1.64) * Math.sin(v.tilt)
    )
  })
  // Widen obstacles into eased ascents and descents, so the camera starts
  // climbing before the eye arrives at a branch, parapet or ridge.
  return clearance.map((_, i) =>
    clearance.reduce((y, n, j) => Math.max(y, n * (1 - smooth((Math.abs(i - j) - 1) / 14))), 0),
  )
}
export function plan(
  f: Field,
  index: number,
  yaw: number,
  from?: View,
  aspect = 1.5,
  garden?: Point,
  eye = 2.12,
  prior = 2.12,
  preferred?: string,
): View {
  const homes = f.items.filter(building),
    water = f.items.find((a) => a.kind === 'Pond'),
    lane =
      f.items.find((a) => path(a) && (a.connection === 'Bridge' || a.connection === 'Stairs')) ??
      f.items.find(path)
  const detail = homes.filter((a) => a.kind === 'Tower' || a.passage)
  const subject =
    homes.find((a) => a.id === preferred) ??
    (index % 8 === 7 ? detail[Math.floor(index / 8) % Math.max(1, detail.length)] : undefined) ??
    homes[(index * 7 + Math.floor(index / 5)) % Math.max(homes.length, 1)]
  let target: Point = subject ?? water ?? lane ?? { x: 0, z: 0 },
    tilt = 0.36,
    distance = 25
  switch (index % 8) {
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
      if (water) {
        target = water.points[Math.floor(water.points.length * 0.5)] ?? water
        distance = clamp(water.w * 3.1, 10, 17)
      }
      tilt = 0.113
      break
    case 2:
      distance = subject
        ? clamp((subject.h + subject.lift + (subject.flat ? 0 : subject.pitch) + 2.5) * 2.63, 16, 48)
        : 18
      tilt = 0.055
      break
    case 3:
      if (lane) {
        const mid = Math.floor((lane.points.length - 1) * 0.5)
        const a = lane.points[mid],
          b = lane.points[Math.ceil((lane.points.length - 1) * 0.5)]
        target = { x: (a.x + b.x) * 0.5, z: (a.z + b.z) * 0.5 }
        if (lane.connection === 'Bridge') distance = 17
      }
      tilt = 0.46
      if (distance !== 17) distance = 22
      break
    case 5: {
      if (garden) {
        target = garden
        distance = 10
        tilt = 0.193
      }
      break
    }
    case 6: {
      const woods = f.items.filter(
        (a) => (a.kind === 'Tree' || a.kind === 'Blossom') && dist(a, { x: 0, z: 0 }) < 16 && f.visible(a),
      )
      if (woods.length) {
        const edge = woods[Math.floor(index / 8) % woods.length]
        // Look along the open margin, not into the trunk.
        target = { x: edge.x * 0.69, z: edge.z * 0.69 }
      }
      tilt = 0.209
      distance = 13
      break
    }
    case 7:
      tilt = 0.139
      distance = subject ? clamp(subject.w * 2.9, 12, 23) : 18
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
  const face = subject ? entrance(subject, f) : -1
  const bearing = subject
    ? angle(subject) +
      (face < 0 ? 0 : (Math.floor(face / (subject.kind === 'Tower' ? 10 : 100)) * Math.PI) / 2)
    : 0
  const sign = Math.sin(index * 2.4) > 0.25 ? -1 : 1
  const scales = tilt < 0.3 ? [1, 0.87, 0.73] : [1]
  const ratio = clamp(1.14 / aspect, 1, 1.64)
  for (const scale of scales)
    for (const delta of [0.39, -0.58, 0.93, -1.18, 1.63, -1.65, 2.24, -2.38, 1.96, -1.98]) {
      const v = { x: target.x, z: target.z, tilt, distance: distance * scale, yaw: yaw + sign * delta }
      const rise = safe(v, f, aspect, f.height(v) + eye, true) - v.distance * ratio * Math.sin(tilt)
      let cost = rise * 28 + (1 - scale) * 57 + Math.abs(delta) * 6 + (delta < 0 ? 1 : 0)
      if (subject && (index % 8 === 2 || index % 8 === 7)) {
        const facing = v.yaw - bearing
        // Prefer a readable passage or a three-quarter entrance view.
        cost += (subject.passage ? 1 - Math.abs(Math.cos(facing)) : Math.abs(Math.cos(facing) - 0.86)) * 12
      }
      if (cost >= min) continue
      cost += score(v, f, aspect, eye) * 2
      // Test the projected corners and the door as well as the centre ray.
      if (subject && target === subject && cost < min) {
        const radius = Math.min(subject.w * 0.39, distance * 0.168)
        for (const side of [-1, 1]) {
          const edge = {
            ...v,
            x: v.x + side * radius * Math.cos(v.yaw),
            z: v.z - side * radius * Math.sin(v.yaw),
          }
          for (const height of [0.86, subject.h + 0.22]) {
            const base = f.base(subject).y + height
            const d = v.distance * ratio * Math.cos(tilt)
            const end = f.height(v) + eye + v.distance * ratio * Math.sin(tilt)
            for (let j = 2; j < 14; j++) {
              const t = j / 14,
                p = offset(v, d * t)
              p.x += (edge.x - v.x) * (1 - t)
              p.z += (edge.z - v.z) * (1 - t)
              if (
                f
                  .near(p.x, p.z, 0.4)
                  .some(
                    (a) =>
                      a !== subject &&
                      (((a.kind === 'Tree' || a.kind === 'Blossom') &&
                        dist(p, a) < a.w * 0.57 &&
                        f.height(a) + 1.37 * a.w > base + (end - base) * t) ||
                        (building(a) &&
                          inside(a, p, a.eaves) &&
                          f.base(a).y + a.h + a.pitch > base + (end - base) * t)),
                  )
              ) {
                cost += 14
                break
              }
            }
          }
        }
      }
      if (cost >= min) continue
      if (from) {
        const heights = route(from, v, f, aspect, prior, eye)
        cost += Math.max(...heights) * 4 + heights.at(-1)! * 21 + heights[0] * 13
        for (let i = 1; i < 7; i++)
          cost += score(between(from, v, i / 7), f, aspect, prior + (eye - prior) * smooth(i / 7)) * 0.115
      }
      if (cost < min) {
        min = cost
        best = v
      }
    }
  return best
}
export class Director {
  subject?: string
  eyeHeight = 2.12
  private startLift = 0
  private startHeight = 2.12
  private endHeight = 2.12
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
    this.index = this.subject && f.items.some((a) => a.id === this.subject) ? 1 : -1
    this.eyeHeight = 2.12 - 1.45 * smooth((10 - v.distance) / 5)
    this.lift = 0
    this.next(v, f)
  }
  next(v: View, f: Field) {
    this.from = { ...v }
    this.index++
    const gardens = f.items.filter(
      (a) => (a.kind === 'Flowers' || a.kind === 'Rose') && Math.hypot(a.x, a.z) < 14 && f.visible(a),
    )
    const garden = gardens[Math.floor(this.index / 8) % Math.max(1, gardens.length)]
    this.startLift = this.lift
    this.startHeight = this.eyeHeight
    this.endHeight = [2.12, 1.28, 3.12, 1.5, 2.12, garden ? 0.72 : 2.12, 2.6, 2.22][this.index % 8]
    const subject = this.index === 2 ? f.items.find((a) => a.id === this.subject) : undefined
    if (subject)
      this.endHeight =
        f.base(subject).y - f.height(subject) + (subject.h + (subject.flat ? 0 : subject.pitch)) * 0.49
    this.to = plan(
      f,
      this.index,
      v.yaw,
      v,
      this.aspect,
      garden,
      this.endHeight,
      this.startHeight,
      this.index === 2 ? this.subject : undefined,
    )
    this.elevations = route(v, this.to, f, this.aspect, this.startHeight, this.endHeight)
    this.elapsed = 0
    this.transit =
      (this.index ? 13 : 8) +
      Math.abs(this.to.yaw - v.yaw) * 5 +
      dist(this.to, v) * 0.43 +
      Math.max(...this.elevations) * 0.41
  }
  settle(v: View) {
    this.elapsed = this.transit + 5
    Object.assign(v, this.to)
    this.eyeHeight = this.endHeight
    this.lift = 0
  }
  step(dt: number, v: View, f: Field) {
    if (this.still || !this.speed) return
    this.elapsed += dt * this.speed
    const t = clamp(this.elapsed / this.transit)
    this.eyeHeight = this.startHeight + (this.endHeight - this.startHeight) * smooth(t)
    Object.assign(v, between(this.from, this.to, t))
    const u = t * steps,
      i = Math.min(steps - 1, Math.floor(u))
    const needed = this.elevations[i] * (1 - (u - i)) + this.elevations[i + 1] * (u - i)
    this.lift = this.startLift + (needed - this.startLift) * smooth(t * 6)
    // A safety margin needed earlier in the shot must not raise the final
    // composition. The live clearance test still protects the landing point.
    this.lift *= 1 - smooth((this.elapsed - this.transit) / 5)
    if (this.elapsed > this.transit + 32 + ((this.index * 7) % 21)) this.next(v, f)
  }
}
