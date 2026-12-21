import { V, type Vec } from './mesh'
import { Bird } from './flight'
import { mallard, hare, butterfly } from './fauna'
import { freePasture, openWater, skyline } from './habitat'
import { type Field, smooth } from './field'
import { tau, dist, random, clamp, type Point } from './world'
import { wakes } from './weather'

export class Wildlife {
  birds = Array.from({ length: 4 }, (_, i) => new Bird(i))
  ducks = [true, false].map((d, i) => ({
    ...mallard(d),
    speed: 0,
    heading: i ? -0.72 : 0.93,
    timer: i + 3,
  }))
  flies = ['#e8ad4d', '#ffe9a1', '#f6c593'].map((c) => ({ ...butterfly(c), anchor: new V() }))
  rabbit = hare()
  rest = 2
  start = new V()
  end = new V()
  posts: Vec[] = []
  ponds: Point[] = []
  field?: Field
  r = random(7520)
  refresh(f: Field, perches: Vec[]) {
    const fresh = !this.field
    if (fresh) this.r = random(7520)
    this.field = f
    this.posts = perches.filter((q) => q.y > skyline(f, q, true) + 0.255)
    if (fresh) this.birds.forEach((b) => b.reset(f, this.posts))
    const ponds = f.items.filter((a) => a.kind === 'Pond' && a.w >= 1.32)
    this.ponds = ponds
    const slots: Point[] = []
    const spots = ponds.flatMap((a) =>
      (a.points.length ? a.points : [a]).flatMap((p) => [
        p,
        { x: p.x + 0.81, z: p.z + 0.89 },
        { x: p.x - 0.95, z: p.z },
      ]),
    )
    this.ducks.forEach(({ g }, i) => {
      const valid = (p: Point) => openWater(f, p) && slots.every((q) => dist(q, p) > 1.15)
      const p =
        !fresh &&
        g.visible &&
        ponds.length &&
        openWater(f, g.position) &&
        slots.every((q) => dist(q, g.position) > 0.94)
          ? g.position
          : spots.find(valid)
      g.visible = !!p
      if (p) {
        g.position.set(p.x, f.at(p.x, p.z).water, p.z)
        slots.push(g.position)
      }
      if (fresh) {
        const d = this.ducks[i]
        d.speed = 0
        d.timer = i + 3
        g.rotation.y = d.heading = i ? -0.72 : 0.93
      }
    })
    const flowers = f.items
      .filter((a) => a.kind === 'Flowers')
      .flatMap((a) => (a.points.length ? a.points : [a]))
    this.flies.forEach(({ g, anchor }, i) => {
      const p = flowers[i % flowers.length]
      g.visible = !!p
      if (p) anchor.set(p.x, f.height(p) + 0.32, p.z)
    })
    const { g } = this.rabbit
    if (!f.items.some((a) => ['Tree', 'Blossom', 'Rose'].includes(a.kind) && Math.hypot(a.x, a.z) >= 6))
      g.visible = false
    if (fresh || !g.visible || !freePasture(f, g.position, 0.37)) {
      this.hop = 1
      g.rotation.y = 0
      g.visible = false
      for (const a of f.items) {
        if (!['Tree', 'Blossom', 'Rose'].includes(a.kind) || Math.hypot(a.x, a.z) < 6) continue
        const p = { x: a.x - 0.27 * a.w - 0.53, z: a.z + 0.4 }
        if (!freePasture(f, p, 0.38)) continue
        this.start.set(p.x, f.height(p), p.z)
        this.end.copy(this.start)
        g.position.copy(this.start)
        g.visible = true
        this.rest = 4
        break
      }
    }
  }
  step(f: Field, dt: number, t: number, dark: number, perches: () => Vec[]) {
    const edited = this.field !== f
    if (edited) this.refresh(f, perches())
    for (const b of this.birds) b.step(dt, f, this.posts, this.birds, t, dark, edited)
    this.ducks.forEach((duck, i) => {
      const { g, head } = duck,
        p = g.position
      const wake = wakes.value[i]
      if (!g.visible) {
        wake.w = 0
        return
      }
      const other = this.ducks[1 - i].g
      const valid = (q: Point) =>
        openWater(f, q) &&
        (!other.visible ||
          dist(q, other.position) > 0.95 ||
          dist(q, other.position) > dist(p, other.position))
      const offset = (a: number, d: number) => ({ x: p.x + d * Math.sin(a), z: p.z + d * Math.cos(a) })
      duck.timer -= dt
      if (duck.timer <= 0) {
        duck.heading += this.r() * 2.5 - 1.25
        duck.timer = 2.6 + this.r() * 6
      }
      if (!valid(offset(duck.heading, 0.47))) {
        for (let j = 1; j < 12; j++) {
          const a = duck.heading + (j % 2 ? 1 : -1) * Math.ceil(j / 2) * 0.524
          if (valid(offset(a, 0.47))) {
            duck.heading = a
            break
          }
        }
      }
      const delta = duck.heading - g.rotation.y
      g.rotation.y += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-1.46 * dt))
      const speed = duck.timer < 1.2 || Math.cos(delta) < 0.4 ? 0 : 0.26 + 0.06 * Math.sin(t * 1.27 + i)
      duck.speed += (speed - duck.speed) * (1 - Math.exp(-dt * 3))
      const q = offset(g.rotation.y, duck.speed * dt)
      if (valid(q)) {
        p.x = q.x
        p.z = q.z
      }
      p.y = f.at(p.x, p.z).water + 0.011 * Math.sin(t * 2.9 + i)
      g.rotation.z = 0.022 * Math.sin(t * 3.7 + 2 * i) + 0.058 * Math.sin(delta) * duck.speed
      g.rotation.x = 0.022 * Math.sin(t * 2.9 + i) - 0.071 * duck.speed
      head.position.y = 0.208 + 0.016 * Math.sin(t * 4.8 + i) * duck.speed * 3
      head.rotation.y = 0.52 * Math.sin(t * 1.08 + 2 * i)
      head.rotation.x = 0.16 * Math.cos(t * 1.43 + i) + 0.52 * Math.max(0, Math.sin(t * 0.57 + i * 2)) ** 9
      wake.set(p.x, p.z, g.rotation.y, 0.143 + duck.speed * 2.54)
    })
    this.flies.forEach(({ g, wings, anchor }, i) => {
      if (!g.visible) return
      const u = t * (1.07 + 0.145 * i) + i * 3.1,
        move = smooth(
          0.52 + Math.sin(u * 0.76 + 0.71 * Math.sin(t * 0.23 + i)) + 0.36 * Math.cos(t * 0.44 + i),
        )
      const x = anchor.x + 0.38 * Math.sin(u * 1.63 + 0.83 * Math.cos(t * 0.93)) * move,
        z = anchor.z + 0.35 * Math.cos(u * 1.27 + 0.59 * Math.sin(t * 0.74)) * move
      const sample = f.at(x, z)
      g.position.set(x, sample.y + 0.29 + move * (0.39 + 0.26 * Math.sin(u * 2.9)), z)
      g.rotation.set(-0.23, u + 0.46 * Math.sin(u * 2.1), 0.23 * Math.sin(u * 3))
      g.scale.setScalar(
        sample.erase || sample.blocked || sample.water > sample.y ? 0 : 1 - smooth((dark - 0.37) * 2),
      )
      wings.forEach(
        (w, k) => (w.rotation.z = (k ? 1 : -1) * (0.71 + (0.095 + 0.58 * move) * Math.sin(28 * u))),
      )
    })
    const { g, ears, paws } = this.rabbit
    if (!g.visible) return
    this.rest -= dt
    if (this.rest <= 0) {
      this.start.copy(g.position)
      this.rest = 0.74 + this.r() * 6
      for (let j = 0; j < 8; j++) {
        const a = this.r() * tau
        const q = this.start
          .clone()
          .add(new V(Math.sin(a), 0, Math.cos(a)).multiplyScalar(0.65 + 0.32 * this.r()))
        if (![0.25, 0.5, 0.75, 1].every((u) => freePasture(f, q.clone().lerp(this.start, 1 - u), 0.39)))
          continue
        if (
          !f.near(q.x, q.z, 2).some((a) => ['Tree', 'Blossom', 'Rose'].includes(a.kind) && dist(a, q) < 4)
        )
          continue
        this.end.copy(q)
        this.rest = this.r() < 0.34 ? 0.85 : 5 + this.r() * 11
        break
      }
      this.hop = 0
    }
    this.hop = clamp(this.hop + dt * 1.76)
    if (!freePasture(f, this.end, 0.35)) {
      this.end.copy(this.start)
      this.hop = 1
    }
    const jump = Math.sin(this.hop * Math.PI) * clamp(dist(this.start, this.end) * 2)
    g.position.lerpVectors(this.start, this.end, smooth(this.hop))
    g.position.y = f.height(g.position) + 0.237 * jump
    const angle = Math.atan2(this.end.x - this.start.x, this.end.z - this.start.z) - g.rotation.y
    g.rotation.y += Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - Math.exp(-dt * 15))
    const compress = Math.exp(-((this.hop - 0.91) ** 2) / 0.004) * clamp(dist(this.start, this.end) * 2)
    g.scale.y = 1 + 0.013 * Math.sin(t * 3) - compress * 0.105
    g.rotation.x = -0.69 * jump * Math.cos(this.hop * Math.PI) + 0.021 * Math.sin(t * 3)
    paws.forEach(
      (paw, i) => (paw.rotation.x = jump * (i % 2 ? -0.48 - 0.56 * this.hop : 1.48 - 1.83 * this.hop)),
    )
    ears.forEach((e, i) => {
      e.rotation.x = 0.23 * jump - 0.17 * compress
      e.rotation.z = (i ? 1 : -1) * (-0.25 - 0.39 * Math.max(0, Math.sin(t * 2.1 + i)) ** 18)
      e.rotation.x = -jump * 0.67
    })
  }
  hop = 1
}
