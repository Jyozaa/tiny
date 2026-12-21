import * as T from 'three'
import { Batch, V, tone, type Tint } from './mesh'
import { sweep } from './shape'
import { clamp, random, tau, dist, type Point } from './world'
import { smooth, type Field } from './field'
import { fleece } from './light'
import { freePasture, refuge } from './habitat'

// Cross sections follow the rump, rib cage and shoulders. Quilt the surface
// itself with overlapping locks so the fleece remains one continuous skin.
function coat(seed: number, c: Tint) {
  const b = new Batch(),
    r = random(seed)
  const around = 42,
    rows = 30
  const locks = Array.from({ length: 98 + (seed % 33) }, () =>
    new V(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize().multiplyScalar(0.95 + r() * 0.1),
  )
  for (let j = 0; j <= rows; j++)
    for (let k = 0; k < around; k++) {
      const a = (tau * k) / around,
        t = (j / rows - 0.5) * Math.PI,
        x = Math.cos(a) * Math.cos(t),
        y = Math.sin(a) * Math.cos(t),
        z = Math.sin(t)
      const dir = new V(x, y, z)
      let d = 1
      for (const p of locks) d = Math.min(d, p.distanceToSquared(dir))
      const scale = 1 + 0.113 * Math.exp(-d * 23) + 0.018 * Math.sin(x * 11 + z * 18) * Math.cos(y * 19)
      const ring = Math.pow(Math.max(0.000001, Math.cos(t)), 0.69) * scale
      const pos = new V(
        Math.cos(a) * (0.284 + 0.009 * Math.sin(seed)) * ring * (1 - 0.076 * z),
        Math.sin(a) * 0.297 * ring +
          0.013 * Math.cos(t * 4) +
          0.069 * smooth((z - 0.12) / 0.79) * (1 + y * 0.43),
        z * (0.485 + 0.014 * Math.cos(seed)) * scale,
      )
      b.xyz.push(pos.x, pos.y, pos.z)
      b.norm.push(x, y, z)
      const tint = tone(c, (0.818 + 0.182 * Math.exp(-d * 24)) * (0.91 + 0.1 * y))
      b.rgb.push(tint.r, tint.g, tint.b)
      if (j) {
        const i = (j - 1) * around + k,
          m = (j - 1) * around + ((k + 1) % around)
        b.index.push(i, m, m + around, i, m + around, i + around)
      }
    }
  // Small curled locks rooted directly in the coat, leaning down the flank.
  for (let j = 0; j < 340; j++) {
    const id = 3 * (around * (3 + Math.floor(r() * (rows - 5))) + Math.floor(r() * around))
    const root = new V().fromArray(b.xyz, id),
      normal = new V().fromArray(b.norm, id)
    if (normal.y < -0.58) continue
    const size = 0.009 + 0.013 * r()
    const tip = root
      .clone()
      .addScaledVector(normal, size)
      .add(new V((r() - 0.5) * size, -size, size * 0.6))
    const side = new V()
      .crossVectors(normal, new V(0, 1, 0.3))
      .normalize()
      .multiplyScalar(size * 0.83)
    const start = root.clone().addScaledVector(normal, -0.007)
    const index = b.norm.length
    b.face(start.clone().add(side), tip, start.sub(side), tone(c, 0.85 + r() * 0.19))
    for (let n = index; n < b.norm.length; n += 3) normal.toArray(b.norm, n)
  }
  const mesh = b.mesh(fleece)
  mesh.geometry.computeVertexNormals()
  const n = mesh.geometry.attributes.normal
  for (let i = 0; i < n.count; i++) {
    const v = new V()
      .fromBufferAttribute(n, i)
      .lerp(new V().fromArray(b.norm, i * 3), i >= around * (rows + 1) ? 0.93 : 0.38)
      .normalize()
    n.setXYZ(i, v.x, v.y, v.z)
  }
  return mesh
}

function model(i: number) {
  const wool = ['#f4e7cd', '#ecdfc8', '#fff1d5', '#d9c8ac', '#f6e8ce', '#eee3d0'][i % 6]
  const hide = ['#86614b', '#685147', '#95745d', '#675047'][i % 4]
  const body = coat(715 + i * 71, wool),
    neck = new T.Group(),
    head = new T.Group()
  const eyes = new Batch(),
    face = new Batch(),
    collar = new Batch(),
    chin = new Batch(),
    ears: T.Mesh[] = []
  const nose = 0.284 + (i % 3) * 0.013
  sweep(
    collar,
    [
      [new V(0, -0.04, -0.06), 0.216],
      [new V(0, 0.065, 0.12), 0.214],
      [new V(0, 0.191, 0.237), 0.168],
      [new V(0, 0.233, 0.287), 0.111],
    ],
    wool,
    14,
    0.064,
  )
  neck.add(collar.mesh(fleece), head)
  head.position.set(0, 0.233, 0.287)
  sweep(
    face,
    [
      [new V(0, 0.02, -0.104), 0.067],
      [new V(0, 0.015, -0.028), 0.144, 0.152],
      [new V(0, 0.004, 0.072), 0.149, 0.148],
      [new V(0, -0.028, 0.169), 0.112, 0.112],
      [new V(0, -0.097, nose - 0.04), 0.088, 0.069],
      [new V(0, -0.116, nose), 0.072, 0.052],
    ],
    hide,
    16,
  )
  sweep(
    face,
    [
      [new V(0, 0.09, -0.14), 0.057],
      [new V(0, 0.103, -0.056), 0.162, 0.115],
      [new V(0, 0.12, 0.059), 0.154, 0.084],
      [new V(0, 0.099, 0.137), 0.074, 0.038],
    ],
    wool,
    14,
    0.114,
  )
  sweep(
    chin,
    [
      [new V(0, -0.086, 0.048), 0.093, 0.067],
      [new V(0, -0.136, 0.209), 0.083, 0.049],
      [new V(0, -0.155, nose - 0.01), 0.063, 0.025],
    ],
    tone(hide, 1.04),
    10,
  )
  const jaw = chin.mesh(fleece)
  for (const side of [-1, 1]) {
    eyes.blob(side * 0.124, 0.004, 0.126, 0.028, 0.034, 0.026, '#372820')
    eyes.blob(side * 0.139, 0.013, 0.142, 0.008, 0.009, 0.008, '#fff5df')
    face.blob(side * 0.037, -0.106, nose, 0.024, 0.017, 0.013, '#3e302d')
    const ear = new Batch()
    sweep(
      ear,
      [
        [new V(), 0.036, 0.032],
        [new V(side * 0.087, 0.009, 0.018), 0.066, 0.042],
        [new V(side * 0.154, -0.016, 0.011), 0.049, 0.024],
        [new V(side * 0.204, -0.062, -0.016), 0.008, 0.011],
      ],
      hide,
      9,
    )
    ear.face(
      new V(0, 0, 0.029),
      new V(side * 0.102, 0.027, 0.061),
      new V(side * 0.175, -0.028, 0.033),
      '#bd886e',
      new V(side * 0.094, -0.034, 0.056),
      new V(0, 0, side),
    )
    const mesh = ear.mesh(fleece)
    mesh.position.set(side * 0.1, 0.074, -0.008)
    head.add(mesh)
    ears.push(mesh)
  }
  const lids = eyes.mesh(fleece)
  head.add(face.mesh(fleece), jaw, lids)
  const tuft = new Batch()
  sweep(
    tuft,
    [
      [new V(), 0.045],
      [new V(0, -0.069, -0.093), 0.067],
      [new V(0, -0.154, -0.108), 0.025],
    ],
    wool,
    9,
    0.095,
  )
  const tail = tuft.mesh(fleece)
  tail.position.set(0, 0.079, -0.435)
  body.add(tail, neck)
  neck.position.set(0, 0.0, 0.245)
  const g = new T.Group()
  g.add(body)
  // One dynamic mesh for the four articulated legs including the hoof rings.
  const legs = new Batch(),
    feet = []
  for (let j = 0; j < 4; j++) {
    const x = j % 2 ? 0.15 : -0.15,
      z = j < 2 ? 0.267 : -0.273
    const start = legs.xyz.length / 3
    const radii = [0.099, 0.083, 0.049, 0.037, 0.03, 0.039, 0.043]
    sweep(
      legs,
      radii.map((w, k) => [new V(x, 0.48 - k * 0.08, z), w]),
      hide,
      8,
    )
    for (let k = 0; k < 7; k++) {
      const color = tone(k < 2 ? wool : k < 5 ? hide : '#493933', k === 1 ? 0.74 : 1)
      for (let l = 0; l < 8; l++) color.toArray(legs.rgb, (start + k * 8 + l) * 3)
    }
    feet.push({ x, z, start, plant: new V(), next: new V(), phase: 1 })
  }
  const limbs = legs.mesh(fleece)
  limbs.frustumCulled = false
  ;(limbs.geometry.attributes.position as T.BufferAttribute).setUsage(T.DynamicDrawUsage)
  g.add(limbs)
  return { g, body, neck, head, jaw, lids, ears, tail, limbs, feet, rest: legs.xyz }
}
export const states = [
  'standing',
  'walking',
  'grazing',
  'looking',
  'resting',
  'lying',
  'sleeping',
  'rising',
] as const
export type Behaviour = (typeof states)[number]
export class Sheep {
  rig: ReturnType<typeof model>
  r: ReturnType<typeof random>
  state: Behaviour = 'standing'
  timer = 0
  elapsed = 0
  dir = 0
  pace = 0
  speed = 0
  crouch = 0
  graze = 0
  sleep = 0
  think = 0
  time = 0
  scale: number
  escape?: Point
  constructor(
    public index: number,
    x: number,
    z: number,
    rig = model(index),
  ) {
    this.rig = rig
    this.r = random(5038 + index * 19703)
    this.dir = this.r() * tau
    this.scale = [1, 0.84, 1.05, 0.91, 0.78, 0.98][index % 6]
    this.g.scale.setScalar(this.scale)
    this.g.position.set(x, 0, z)
    this.g.rotation.y = this.dir
    this.time = 7 * this.r()
    this.enter((['grazing', 'looking', 'standing', 'walking', 'grazing', 'resting'] as const)[index % 6])
    this.timer = 1 + index * 0.71
    if (this.state === 'resting') this.crouch = 1
    if (this.state === 'grazing') this.graze = 1
  }
  get g() {
    return this.rig.g
  }
  enter(state: Behaviour) {
    this.elapsed = 0
    this.state = state
    const [short, long] = {
      walking: [4, 11],
      standing: [3, 8],
      grazing: [11, 32],
      looking: [2, 5],
      lying: [1.65, 2],
      resting: [13, 32],
      sleeping: [22, 54],
      rising: [1.3, 1.8],
    }[state]
    this.timer = short + this.r() * (long - short)
  }
  advance(dark: number) {
    const pick = this.r()
    switch (this.state) {
      case 'lying':
        return this.enter('resting')
      case 'resting':
        return this.enter(pick < 0.45 + 0.5 * dark ? 'sleeping' : 'rising')
      case 'sleeping':
        return this.enter('rising')
      case 'rising':
        return this.enter('standing')
      case 'walking':
        return this.enter(pick < 0.68 ? 'grazing' : 'looking')
      case 'grazing':
        return this.enter(pick < 0.26 + 0.39 * dark ? 'lying' : pick < 0.65 ? 'walking' : 'looking')
      default:
        return this.enter(pick < 0.41 ? 'walking' : pick > 0.93 - 0.32 * dark ? 'lying' : 'grazing')
    }
  }
  // Approach warnings leave time for a walk. Once the user actually
  // covers a patch, walking out would take the animal through a solid wall.
  rehome(f: Field, flock: Sheep[], reduced: boolean) {
    this.think = 0
    const p = this.g.position
    if (this.g.visible && freePasture(f, p, (reduced ? 0.61 : 0.51) * this.scale, !reduced)) return
    const q = refuge(
      f,
      p,
      flock.filter((o) => o !== this && o.g.visible).map((o) => o.g.position),
    )
    this.g.visible = !!q
    if (!q) return
    this.escape = undefined
    this.speed = 0
    p.x = q.x
    p.z = q.z
    for (const foot of this.rig.feet) foot.plant.set(0, 0, 0)
    this.pose(0, f)
  }
  // Lightweight steering decisions run at 5 Hz. Recheck the swept footprint
  // against the latest local field before taking each step.
  steer(f: Field, flock: Sheep[]) {
    const p = this.g.position,
      clear = freePasture(f, p, 0.61 * this.scale)
    if (!clear) {
      if (!this.escape || !freePasture(f, this.escape, 0.65))
        this.escape = refuge(
          f,
          p,
          flock.filter((a) => a !== this).map((a) => a.g.position),
        )
      if (this.crouch > 0.12) {
        if (this.state !== 'rising') this.enter('rising')
        return
      }
      if (this.state !== 'walking') this.enter('walking')
    } else this.escape = undefined
    if (this.state !== 'walking') return
    let x = 0,
      z = 0
    if (this.escape) {
      x = this.escape.x - p.x
      z = this.escape.z - p.z
    } else {
      let best = Infinity
      const preferred = this.dir + (this.r() - 0.5) * 0.31
      for (const delta of [0, 0.57, -0.57, 1.18, -1.18, 1.83, -1.83, 2.6, -2.6, Math.PI]) {
        const heading = preferred + delta
        const probes = [0.32, 0.72, 1.17].map((d) => ({
          x: p.x + Math.sin(heading) * d,
          z: p.z + Math.cos(heading) * d,
        }))
        if (probes.some((q) => !freePasture(f, q, 0.65 * this.scale))) continue
        const q = probes[2]
        let cost = Math.abs(delta) * 0.65 + 0.018 * Math.hypot(q.x, q.z)
        for (const other of flock)
          if (other !== this) {
            const gap = dist(q, other.g.position)
            if (gap < 1.7) cost += 6 * (1.7 - gap)
            else if (gap < 8) cost += 0.14 * gap + 0.08 * (1 - Math.cos(heading - other.dir))
          }
        if (cost < best) {
          best = cost
          x = Math.sin(heading)
          z = Math.cos(heading)
        }
      }
      if (!Number.isFinite(best)) {
        this.enter('looking')
        return
      }
    }
    this.dir = Math.atan2(x, z)
  }
  step(dt: number, f: Field, flock: Sheep[], dark: number) {
    this.time += dt
    this.timer -= dt
    this.elapsed += dt
    this.think -= dt
    if (this.timer <= 0) this.advance(dark)
    if (this.think <= 0) {
      this.steer(f, flock)
      this.think = 0.18 + this.r() * 0.045
    }
    const p = this.g.position,
      turn = this.dir - this.g.rotation.y
    this.g.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 3.6))
    const walk = this.state === 'walking' && Math.cos(turn) > 0.61
    const shuffle = this.state === 'grazing' && Math.sin(this.time * 1.24) > 0.875
    const goal = walk ? (this.escape ? 0.85 : 0.339 + 0.014 * (this.index % 4)) : shuffle ? 0.119 : 0
    this.speed += (goal - this.speed) * (1 - Math.exp(-dt * 7))
    const a = this.g.rotation.y,
      dx = Math.sin(a) * dt * this.speed,
      dz = Math.cos(a) * dt * this.speed
    const q = { x: p.x + dx, z: p.z + dz }
    if (
      (this.escape
        ? freePasture(f, q, 0.47 * this.scale, true) || !freePasture(f, p, 0.47 * this.scale, true)
        : freePasture(f, q, 0.61 * this.scale)) &&
      !flock.some(
        (o) =>
          o !== this &&
          o.g.visible &&
          dist(o.g.position, q) < 0.72 * (o.scale + this.scale) &&
          dist(o.g.position, q) < dist(p, o.g.position),
      )
    ) {
      p.x = q.x
      p.z = q.z
    } else {
      this.speed = 0
      this.think = Math.min(this.think, 0.05)
    }
    this.pace += (this.speed * dt) / (0.418 * this.scale)
    this.pose(dt, f)
  }
  pose(dt: number, f: Field) {
    const { g, body, head, neck, jaw, lids, ears, tail, limbs, feet, rest } = this.rig
    const p = g.position,
      c = Math.cos(g.rotation.y),
      s = Math.sin(g.rotation.y),
      scale = this.scale
    const at = (x: number, z: number) =>
      new V(p.x + scale * (x * c + z * s), 0, p.z + scale * (z * c - x * s))
    const t = this.time,
      move = clamp(this.speed / 0.35)
    const lie = ['resting', 'lying', 'sleeping'].includes(this.state)
    this.crouch += clamp((lie ? 1 : 0) - this.crouch, -dt * 0.84, dt * 0.73)
    const down = smooth(this.crouch)
    this.sleep += ((this.state === 'sleeping' ? 1 : 0) - this.sleep) * (1 - Math.exp(-dt * 2))
    this.graze += ((this.state === 'grazing' ? 1 : 0) - this.graze) * (1 - Math.exp(-dt * 3.7))
    const front = f.height(at(0, 0.31)),
      back = f.height(at(0, -0.31))
    p.y = (front + back) * 0.5
    const tread = this.pace * tau
    const bob = Math.sin(t * 2.45) * 0.005 + Math.cos(tread * 2) * 0.011 * move
    body.position.x = 0.016 * Math.sin(tread - 0.41) * move
    body.position.y = 0.55 - 0.256 * down + bob
    body.rotation.x = Math.atan2(back - front, 0.62 * scale) + 0.028 * Math.sin(this.pace * tau) * move
    body.rotation.z =
      Math.atan2(f.height(at(0.17, 0)) - f.height(at(-0.17, 0)), 0.34 * scale) +
      0.036 * move * Math.sin(this.pace * tau)
    body.scale.y = 1 + 0.012 * Math.sin(t * 2.45)
    const looking = this.state === 'looking' ? smooth(Math.min(this.elapsed, this.timer)) : 0
    const bend = this.graze * (1.405 + 0.032 * Math.sin(t * 4.8)) + this.sleep * 0.59 + down * 0.19
    neck.rotation.x = bend + 0.037 * Math.sin(t * 1.81) - move * 0.039 * Math.cos(tread * 2 - 0.5)
    neck.rotation.y = (0.111 + 0.46 * looking) * Math.sin(t * 1.08) + this.sleep * 0.85
    head.rotation.x = -bend * 0.63 + 0.044 * Math.cos(t * 1.64)
    lids.scale.y = 1 - 0.93 * Math.max(this.sleep, Math.max(0, Math.sin(t * 1.02)) ** 280)
    jaw.rotation.x = this.graze * (0.028 + 0.04 * Math.sin(t * 11))
    tail.rotation.x = 0.11 * Math.sin(t * 2) + 0.37 * Math.pow(Math.max(0, Math.sin(t * 0.9)), 14)
    ears.forEach(
      (ear, i) =>
        (ear.rotation.z =
          (i ? 1 : -1) *
          (-0.1 - 0.21 * this.sleep + 0.33 * Math.pow(Math.max(0, Math.sin(t * 2.7 + i)), 18))),
    )
    const pos = limbs.geometry.attributes.position
    for (const [j, foot] of feet.entries()) {
      const { x, z, start } = foot
      const target = at(x, z * (1 - 0.56 * down))
      const phase = (this.pace + [0, 0.5, 0.73, 0.23][j]) % 1
      if (!foot.plant.y && !foot.plant.x && !foot.plant.z) {
        foot.plant.copy(target)
        foot.next.copy(target)
      }
      // Aim past the shoulder by half the stance plus the distance the
      // body travels during swing. At mid-stance the leg is then vertical.
      if (phase < 0.36 && foot.phase >= 0.36 && move > 0.03)
        foot.next.copy(at(x, z + 0.418 * (0.68 - phase)))
      if (foot.phase < 0.36 && phase >= 0.36 && move > 0.03) foot.plant.copy(foot.next)
      foot.phase = phase
      const swing = phase < 0.36 && move > 0.03
      if ((!swing && dist(foot.plant, target) > 0.23 * scale) || move <= 0.03 || down > 0.02) {
        // Leave weight on a planted hoof at rest. Replant only to turn or fold.
        if (dt === 0 || down > 0.02 || dist(foot.plant, target) > 0.092 * scale)
          foot.plant.lerp(target, dt === 0 ? 1 : 1 - Math.exp(-dt * 9))
        foot.next.copy(foot.plant)
      }
      if (dist(foot.next, target) > 0.55) foot.next.copy(target)
      const planted = foot.plant.clone()
      if (swing) planted.lerp(foot.next, smooth(phase / 0.36))
      const floor =
        (f.height(planted) - p.y) / scale + (swing ? 0.081 * Math.sin((Math.PI * phase) / 0.36) * move : 0)
      const dx = planted.x - p.x,
        dz = planted.z - p.z
      const px = (dx * c - dz * s) / scale,
        pz = (dz * c + dx * s) / scale
      const top = body.position.y - 0.059 - body.rotation.x * z + body.rotation.z * x
      const bend = (j < 2 ? 1 : -1) * (0.026 + 0.136 * down + 0.045 * (swing ? 1 : 0))
      for (let k = 0; k < 7; k++) {
        const u = [0, 0.29, 0.47, 0.66, 0.84, 0.88, 1][k]
        const b = Math.sin(u * Math.PI) * bend
        for (let l = 0; l < 8; l++) {
          const i = start + k * 8 + l
          pos.setXYZ(
            i,
            rest[i * 3] + (px - x) * u,
            Math.max(floor, top * (1 - u) + floor * u),
            rest[i * 3 + 2] + (pz - z) * u + b + (k > 4 ? 0.021 : 0),
          )
        }
      }
    }
    pos.needsUpdate = true
  }
}
