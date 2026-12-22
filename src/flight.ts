import * as T from 'three'
import { V, type Vec } from './mesh'
import { random, clamp } from './world'
import { smooth, type Field } from './field'
import { skyline } from './habitat'
import { swallow } from './fauna'

// Fly from one curved leg to the next with matching horizontal tangents.
// The last metre above a post is reserved for braking and folding the wings.
export class Bird {
  rig = swallow()
  state: 'perched' | 'flight' | 'landing' | 'takeoff' = 'flight'
  leg?: T.CubicBezierCurve3
  target?: Vec
  duration = 0
  elapsed = 0
  wing = 0
  heading = 0
  r: () => number
  get g() {
    return this.rig.g
  }
  constructor(public i: number) {
    this.r = random(8490 + i * 47)
  }
  reset(f: Field, posts: Vec[]) {
    this.r = random(8490 + this.i * 47)
    this.wing = 0
    const a = this.i * 2.4
    this.g.position.set(10 * Math.cos(a), 11 + this.i * 0.85, 10 * Math.sin(a))
    this.g.position.y = Math.max(this.g.position.y, skyline(f, this.g.position) + 0.95)
    this.state = 'flight'
    this.target = undefined
    this.heading = -a
    this.elapsed = this.duration = 0
    if (this.i < 2 && posts[this.i]) {
      this.target = posts[this.i]
      this.g.position.copy(this.target)
      this.state = 'perched'
      this.duration = this.i ? 14 : 5
    }
  }
  next(f: Field, posts: Vec[], others: Bird[], night: number) {
    const leaving = this.state === 'perched'
    const sites = posts.filter((q) =>
      others.every((o) => o === this || !o.target || o.target.distanceTo(q) > 1.25),
    )
    const site =
      !leaving && this.state !== 'takeoff' && this.r() < 0.44 + night * 0.53
        ? sites[Math.floor(this.r() * sites.length)]
        : undefined
    this.target = undefined
    this.elapsed = 0
    const p = this.g.position.clone()
    const bend = new V(Math.sin(this.heading), 0, Math.cos(this.heading))
    const turn = this.r() < 0.5 ? -1 : 1
    for (let j = 0; j < 14; j++) {
      const land = site && j < 2
      const a = this.heading + turn * (0.38 + this.r() * 1.15 + j * 0.22)
      const q = land
        ? site.clone()
        : j === 13
          ? p.clone()
          : leaving
            ? p.clone().addScaledVector(new V(Math.sin(a), 0, Math.cos(a)), 5 + this.r() * 4)
            : new V((9 + this.r() * 7) * Math.sin(a), 0, (10 + this.r() * 6) * Math.cos(a))
      if (!land)
        q.y = j === 13 ? Math.max(21, p.y + 1) : Math.max(6.1 + this.r() * 4.9, skyline(f, q) + 1.3)
      const d = p.distanceTo(q)
      const a1 = p.clone().addScaledVector(bend, j === 13 ? 0 : leaving ? 0.09 : Math.min(d * 0.26, 4))
      const a2 = q.clone().lerp(p, 0.23)
      if (leaving || j === 13) {
        a1.y += 4.5
        a2.lerp(p, 0.51)
        a2.y = q.y - 0.8
      }
      if (land) {
        a2.copy(q)
        a2.y += Math.max(5, p.y - q.y + 2)
        a1.y += 2
      }
      const leg = new T.CubicBezierCurve3(p, a1, a2, q)
      let clear = true
      for (let k = 0; k <= 64; k++) {
        const v = leg.getPoint(k / 64)
        const nearPost =
          (leaving && Math.hypot(v.x - p.x, v.z - p.z) < 0.44) ||
          (land && Math.hypot(v.x - q.x, v.z - q.z) < 0.44)
        if (v.y < skyline(f, v, !!nearPost) + (nearPost ? 0.08 : 0.59)) {
          clear = false
          break
        }
      }
      if (!clear) continue
      this.leg = leg
      this.duration = Math.max(2.1, leg.getLength() / (3.25 + this.r() * 1.66))
      this.state = leaving ? 'takeoff' : land ? 'landing' : 'flight'
      if (land) this.target = site
      return
    }
    this.duration = 0.2
    this.leg = undefined
  }
  private phase(u: number) {
    return this.state === 'landing' ? 1 - (1 - u) ** 1.68 : this.state === 'takeoff' ? u ** 1.42 : u
  }
  step(dt: number, f: Field, posts: Vec[], others: Bird[], t: number, dark: number, edited: boolean) {
    this.elapsed += dt
    if (edited) {
      if (this.target && !posts.some((q) => q.distanceTo(this.target!) < 0.01)) {
        this.target = undefined
        this.state = 'flight'
        this.duration = 0
      }
    }
    // Re-check just the next fraction of the leg after an edit. Replanning on
    // every pointer event would freeze birds while the user drags a building.
    if (this.state !== 'perched' && this.leg && this.duration > 0) {
      const phase = this.phase(clamp((this.elapsed + 0.19) / this.duration))
      const probe = this.leg.getPoint(phase)
      const close =
        (this.state === 'landing' && this.target && probe.distanceTo(this.target) < 2.5) ||
        (this.state === 'takeoff' && probe.distanceTo(this.leg.v0) < 2.5)
      if (probe.y < skyline(f, probe, !!close) + 0.07) this.duration = 0
    }
    if (!this.duration && this.state !== 'perched') {
      this.state = 'flight'
      this.g.position.y = Math.max(this.g.position.y, skyline(f, this.g.position) + 0.66)
    }
    if (this.elapsed >= this.duration) {
      if (this.state === 'landing' && this.target) {
        this.g.position.copy(this.target)
        this.state = 'perched'
        this.elapsed = 0
        this.duration = 7 + this.r() * 26 + dark * 27
      } else this.next(f, posts, others, dark)
    }
    const u = clamp(this.elapsed / this.duration),
      still = this.state === 'perched'
    let bank = 0,
      pitch = 0
    if (!still && this.leg) {
      const curve = this.leg
      const phase = this.phase(u)
      curve.getPoint(phase, this.g.position)
      const tangent = curve.getTangent(phase),
        ahead = curve.getTangent(Math.min(1, phase + 0.08))
      const delta = Math.atan2(tangent.x, tangent.z) - this.heading
      this.heading += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 5))
      bank = clamp(tangent.x * ahead.z - tangent.z * ahead.x, -0.47, 0.47)
      pitch = -0.37 * tangent.y
    }
    const fidget = still
      ? 0.29 * Math.sin(t * 1.26 + this.i) * smooth(Math.sin(t * 0.81 + 2 * this.i) + 0.22)
      : 0
    this.g.rotation.set(
      pitch + (still ? 0.046 * Math.cos(this.i + t * 2.5) : 0),
      this.heading + fidget,
      bank,
      'YXZ',
    )
    const fold = still
      ? 1
      : this.state === 'landing'
        ? smooth((u - 0.835) / 0.165)
        : this.state === 'takeoff'
          ? 1 - smooth(u * 8)
          : 0
    const flap = this.state === 'flight' ? smooth(0.42 + Math.sin(t * (1.47 + 0.11 * this.i) + this.i)) : 1
    this.rig.feet.rotation.x = (1 - fold) * 1.38
    this.wing += dt * (24 + this.i * 0.56)
    this.rig.wings.forEach((wing, k) => {
      const s = k ? 1 : -1
      wing.rotation.set(
        0,
        s * fold * 1.26,
        s * ((0.16 + 0.67 * Math.sin(this.wing) * flap) * (1 - fold) - 0.24 * fold),
        'YXZ',
      )
      wing.scale.set(1 - 0.57 * fold, 1 - 0.57 * fold, 1 - 0.47 * fold)
    })
  }
}
