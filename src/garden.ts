import * as T from 'three'
import { Batch, V, tone, color, type Tint } from './mesh'
import { type Item, random, tau, samples, clamp, inside } from './world'
import { Field, smooth } from './field'
import { ground, wind, solid, water, canopy, trunkMaterial } from './light'

// Reuse six warped lobes. Blend surface normals upward to suggest light
// filtering through the outer leaves, keeping the branch interior darker.
const crowns = Array.from({ length: 6 }, (_, i) => {
  const g = new T.SphereGeometry(1, i < 3 ? 14 : 7, i < 3 ? 10 : 5)
  const a = g.attributes.position,
    n = g.attributes.normal,
    v = new V()
  for (let j = 0; j < a.count; j++) {
    v.fromBufferAttribute(a, j)
    const { x, y, z } = v
    const d =
      1 +
      0.079 * Math.sin(7 * x + 3 * y + i) * Math.sin(z * 6 - y * 4) +
      0.053 * Math.cos(z * 10 + x * 7 + i) * Math.cos(y * 8 + 1.3 * i)
    a.setXYZ(j, d * x, d * y, d * z)
    v.y += 0.34
    v.normalize()
    n.setXYZ(j, v.x, v.y, v.z)
  }
  return g
})
const greens = ['#739f58', '#93af54', '#528859', '#a7b85d', '#649357', '#80a660']
const petals = ['#fff8de', '#fffef0', '#f3ca6b', '#eeada8', '#ccc1e8']
const stone = ['#a49883', '#928c7d', '#b4ab93', '#837d75']
export function blossom(b: Batch, x: number, y: number, z: number, s: number, c: Tint) {
  for (let k = 0; k < 5; k++) {
    const a = (k * tau) / 5,
      dx = Math.cos(a) * s,
      dz = Math.sin(a) * s
    b.face(
      new V(x, y, z),
      new V(x + dx - dz * 0.51, y + 0.42 * s, z + dz + dx * 0.51),
      new V(x + dx + dz * 0.51, y + 0.52 * s, z + dz - dx * 0.51),
      c,
      undefined,
      new V(0, 1, 0),
    )
  }
  b.face(
    new V(x - s * 0.48, y + s * 0.25, z - s * 0.28),
    new V(x, y + s * 0.42, z + s * 0.55),
    new V(x + s * 0.48, y + s * 0.26, z - s * 0.28),
    '#ffb51c',
  )
}
export function vegetation(a: Item, f: Field) {
  const g = new T.Group(),
    b = new Batch(),
    l = new Batch(),
    r = random(a.seed)
  g.position.set(a.x, f.height(a), a.z)
  const rose = a.kind === 'Rose',
    pink = a.kind === 'Blossom',
    s = a.w
  g.userData.tree = a.kind === 'Tree' || pink
  if (a.kind === 'Rock') {
    b.part('rock', 'stone')
    for (let i = 0; i < 4; i++) {
      const w = i ? s * (0.12 + 0.14 * r()) : s * 0.46
      b.blob(
        i ? (r() - 0.5) * s : 0,
        0,
        i ? (r() - 0.5) * s : 0,
        w,
        w * (0.6 + 0.6 * r()),
        w * 0.8,
        stone[i],
      )
    }
    g.add(b.mesh(solid))
    return g
  }
  const far = Math.hypot(a.x, a.z) > 21
  const trunk = '#75604c',
    slim = !pink && !rose && a.seed % 4 === 0
  const leaf = pink ? '#d7a29e' : rose ? '#67824e' : greens[Math.floor(r() * greens.length)]
  const waist = new V(-0.031 * s, 0.28 * s, 0.023 * s),
    fork = new V(0.024 * s, 0.51 * s, 0.042 * s)
  if (!rose) {
    b.part('roots', 'leaf')
    for (let i = 0; i < 5; i++)
      b.beam(
        new V(0, 0.12 * s, 0),
        new V(Math.cos(i * 1.26) * s * 0.117, -0.09, Math.sin(i * 1.26) * s * 0.117),
        0.044 * s,
        0.054 * s,
        trunk,
        6,
      )
    b.beam(new V(0, -0.16, 0), waist, 0.094 * s, 0.089 * s, trunk, 10)
    b.beam(waist.clone().multiplyScalar(0.93), fork, 0.073 * s, 0.072 * s, trunk, 9)
    b.beam(fork.clone().multiplyScalar(0.95), new V(0.024 * s, 1.02 * s, 0), 0.05 * s, 0.05 * s, trunk, 7)
  }
  const count = rose ? 7 : far ? 8 : slim ? 10 : 14
  for (let i = 0; i < count; i++) {
    const t = i * 2.4 + r() * 0.36,
      height = 1 - i / count
    const d =
      s * (slim ? 0.143 : rose ? 0.315 : 0.347) * Math.sqrt(1 - height * height) * (0.71 + r() * 0.38)
    const x = d * Math.cos(t),
      z = d * Math.sin(t)
    const y =
      s * (rose ? 0.153 + 0.152 * height : slim ? 0.5 + height * 0.86 : 0.61 + height * 0.405) +
      s * (r() - 0.5) * 0.097
    if (!rose) {
      b.part('twig' + i, 'leaf', 0.08)
      const root = waist.clone().lerp(fork, height)
      const mid = new V(x * 0.69, root.y + (y - root.y) * 0.38, z * 0.71)
      b.beam(root, mid, 0.045 * s, 0.04 * s, trunk, 7)
      b.beam(mid, new V(x, y, z), 0.032 * s, 0.031 * s, trunk, 7)
    }
    const base = tone(leaf, 0.74 + height * 0.25 + r() * 0.14)
    const k = s * (slim ? 0.143 : rose ? 0.233 : 0.242) * (0.88 + r() * 0.21)
    const h = k * (slim ? 1.72 : rose ? 0.91 : 0.82)
    l.part('crown' + i, 'leaf', 0.06 + height * 0.13)
    const clump = (u: number, v: number, w: number, size: number, c: Tint) => {
      l.add(
        crowns[((i + Math.floor(r() * 3)) % 3) + (far || size < 1 ? 3 : 0)],
        new V(u, v, w),
        new V(k * size, h * size, k * size),
        c,
      )
    }
    clump(x, y, z, 1, base)
    if (!far && !rose) {
      const leafRand = random(a.seed + i * 319)
      for (let n = 0; n < 42; n++) {
        const t = leafRand() * tau,
          dy = leafRand() * 1.82 - 0.82,
          rad = Math.sqrt(1 - dy * dy)
        const dx = Math.sin(t) * rad,
          dz = Math.cos(t) * rad
        const m = k * (0.98 + leafRand() * 0.13)
        const center = new V(x + m * dx, y + dy * m * 0.82, z + m * dz)
        const norm = new V(dx, dy + 0.61, dz).normalize()
        const u = new V(Math.cos(t), 0.36, -Math.sin(t)).multiplyScalar(k * 0.057)
        const v = new V().crossVectors(norm, u).multiplyScalar(0.7)
        const c = tone(base, 1.15 + dy * 0.31 + leafRand() * 0.18)
        l.face(
          center.clone().sub(u),
          center.clone().sub(v),
          center.clone().add(u),
          c,
          center.clone().add(v),
          norm,
        )
      }
    }
    if (!far)
      for (let j = 0; j < 9; j++) {
        const az = j * 2.4 + i,
          dy = r() * 1.53 - 0.54,
          rad = Math.sqrt(1 - dy * dy)
        const dx = rad * Math.sin(az),
          dz = rad * Math.cos(az)
        const u = x + dx * k * 0.84,
          v = y + dy * h * 0.84,
          w = z + dz * k * 0.84
        clump(u, v, w, 0.19 + r() * 0.16, tone(base, 0.97 + dy * 0.19 + r() * 0.12))
        if (rose && dy > 0.06 && j % 2 === 0)
          blossom(
            l,
            x + dx * k * 1.21,
            y + dy * h * 1.29,
            z + dz * k * 1.21,
            0.068 * s,
            petals[a.seed % petals.length],
          )
      }
  }
  if (b.xyz.length) g.add(b.mesh(trunkMaterial))
  g.add(l.mesh(rose ? wind : canopy))
  return g
}
export function terrain(f: Field, X: number, Z: number, size = 10, live = false) {
  const g = new T.Group(),
    b = new Batch(),
    lake = new Batch(),
    flora = new Batch(),
    rocks = new Batch()
  const far = Math.max(Math.abs(X + size / 2), Math.abs(Z + size / 2)) > 30
  const count = far ? 15 : Math.round(size * (live ? 2.4 : 4.8)),
    step = size / count
  const r = random(X * 7831 + Z * 723 + 234)
  // A single sample grid with a one-vertex apron supplies centered normals.
  const grid = Array.from({ length: count + 3 }, (_, i) =>
    Array.from({ length: count + 3 }, (_, j) => f.at(X + (i - 1) * step, Z + (j - 1) * step)),
  )
  function vertex(x: number, z: number, i: number, j: number) {
    const h = grid[i][j],
      { y, road, stone, shade } = h
    const dx = (grid[i + 1][j].y - grid[i - 1][j].y) / (2 * step)
    const dz = (grid[i][j + 1].y - grid[i][j - 1].y) / (2 * step)
    const c = color('#a2b956')
      .clone()
      .lerp(
        color('#759e54'),
        clamp(
          0.46 +
            0.25 * Math.sin(x * 1.61 + z) +
            0.25 * Math.cos(z * 0.8 + x * 0.5) +
            0.15 * Math.sin(0.46 * x),
        ),
      )
    c.lerp(color('#92866c'), smooth(Math.hypot(dx, dz) - 0.55)).lerp(
      color(stone ? '#b5aa94' : '#d6bc90'),
      road,
    )
    if (h.water > y - 0.12) c.lerp(color('#c4b688'), 0.75)
    c.multiplyScalar(shade * (0.98 + 0.044 * Math.sin(x * 15 - z * 24)))
    b.xyz.push(x, y, z)
    b.rgb.push(c.r, c.g, c.b)
    const n = new V(-dx, 1, -dz).normalize()
    b.norm.push(n.x, n.y, n.z)
    return h
  }
  const values = []
  for (let i = 0; i <= count; i++)
    for (let j = 0; j <= count; j++) {
      const x = X + i * step,
        z = Z + j * step,
        k = values.length
      const h = vertex(x, z, i + 1, j + 1)
      values.push(h)
      // A skirt seals the near/far terrain transition.
      if ((i === 0 || i === count) && j > 0 && (live || Math.abs(x) === 30)) {
        const end = values[k - 1].y
        rocks.face(
          new V(x, h.y, z),
          new V(x, end, z - step),
          new V(x, end - 0.38, z - step),
          '#8aa069',
          new V(x, h.y - 0.38, z),
        )
      }
      if ((j === 0 || j === count) && i > 0 && (live || Math.abs(z) === 30)) {
        const end = values[k - count - 1].y
        rocks.face(
          new V(x, h.y, z),
          new V(x - step, end, z),
          new V(x - step, end - 0.38, z),
          '#8aa069',
          new V(x, h.y - 0.38, z),
        )
      }
      if (!i || !j) continue
      const u = k - count - 1
      b.index.push(k, u - 1, u, k, k - 1, u - 1)
      if (h.water > h.y - 0.25) {
        const t = h.water,
          c = color('#659393')
        lake.face(
          new V(x - step, t, z - step),
          new V(x - step, t, z),
          new V(x, t, z),
          c,
          new V(x, t, z - step),
        )
        for (const [j, q] of [u - 1, u, k, k - 1].entries()) {
          const shade = color('#477b79')
            .clone()
            .lerp(color('#92af85'), clamp(1 - (t - values[q].y) * 2.1))
          shade.toArray(lake.rgb, lake.rgb.length - 12 + 3 * j)
        }
      }
    }
  g.add(b.mesh(ground, false))
  if (lake.xyz.length) {
    const pond = lake.mesh(water, false)
    pond.layers.set(1)
    g.add(pond)
  }
  if (!far) {
    for (let i = 0; i < size * size * (live ? 16 : 40); i++) {
      const x = X + r() * size,
        z = Z + r() * size
      const { y, water, road, stone: stonePath, blocked, flowers, erase } = f.at(x, z)
      const pick = r(),
        p = r(),
        q = r(),
        t = r() * tau
      if (water >= y) {
        if (y > water - 0.25 && pick < 0.3) {
          if (p < 0.49) rocks.blob(x, y, z, 0.22, 0.21, 0.28, stone[i % 4])
          else
            for (let j = 0; j < 6; j++)
              flora.face(
                new V(x - 0.032, y, z),
                new V(x + 0.032, y, z),
                new V(x + 0.2 * Math.cos(j), y + 0.25 + q * 0.44, z + 0.19 * Math.sin(j)),
                '#839633',
              )
        }
        continue
      }
      if (road > 0.2) {
        if ((stonePath && pick < 0.58) || pick < 0.037) {
          const m = stonePath ? 0.13 + p * 0.085 : 0.025 + 0.04 * p
          rocks.blob(x, y, z, m, m * 0.26, m * 0.8, tone(stone[i % 4], 1.44), true)
        }
        continue
      }
      if (blocked || erase) continue
      const patch = Math.sin(x * 1.8 + z * 1.1) + Math.cos(z * 2.2 - x * 0.8)
      if (pick < Math.max(0, patch - 0.9) ** 2 * 0.27 + (flowers ? 0.48 : 0)) {
        const h = 0.115 + p * 0.17
        flora.face(
          new V(x - 0.009, y - 0.03, z),
          new V(x + 0.009, y - 0.03, z),
          new V(x, y + h, z),
          '#587426',
        )
        blossom(
          flora,
          x,
          y + h,
          z,
          0.052 + q * 0.057,
          petals[Math.abs(Math.floor(x * 0.48) + Math.floor(z * 0.61)) % 5],
        )
      } else if (i < size * size * (Math.hypot(X + size / 2, Z + size / 2) < 20 ? 37 : 15)) {
        const c = color(greens[i % greens.length])
        const tip = tone(c, 1.29 + q * 0.46 + patch * 0.105)
        for (let j = 0; j < 3; j++) {
          const dx = 0.092 * Math.cos(t + j * 2),
            dz = 0.092 * Math.sin(t + j * 2)
          flora.face(
            new V(x - dz * 0.37, y - 0.035, z + dx * 0.37),
            new V(x + dz * 0.37, y - 0.035, z - dx * 0.37),
            new V(x + dx, y + (0.081 + p * 0.113) * (0.9 + patch * 0.18), z + dz),
            c,
            undefined,
            new V(dx * 5, 1, dz * 5).normalize(),
          )
          tip.toArray(flora.rgb, flora.rgb.length - 3)
        }
      }
    }
    const grasses = flora.mesh(wind, false)
    grasses.layers.set(1)
    g.add(grasses)
  }
  if (rocks.xyz.length) g.add(rocks.mesh(solid))
  return g
}
export function fence(a: Item, f: Field) {
  const b = new Batch(true),
    wall = a.kind === 'Wall',
    pts = samples(a, wall ? 0.64 : 1.22)
  let prev: T.Vector3 | undefined
  for (const [index, p] of pts.entries()) {
    const sample = f.at(p.x, p.z)
    if (
      f.onSteps(p, 0.36) ||
      sample.road > 0.55 ||
      sample.water > sample.y ||
      f.near(p.x, p.z, 0.25).some((v) => (v.kind === 'Tower' || v.kind === 'Cottage') && inside(v, p, 0.28))
    ) {
      prev = undefined
      continue
    }
    b.part('span' + index, wall ? 'stone' : 'timber', (0.16 * index) / pts.length)
    const v = new V(p.x, sample.y, p.z)
    if (!wall) {
      b.box(
        v.x,
        v.y + a.h * 0.46,
        v.z,
        0.145 * a.thickness,
        a.h * 1.18,
        0.145 * a.thickness,
        '#935c33',
        0.028,
      )
      b.box(v.x, v.y + a.h * 1.047, v.z, 0.16 * a.thickness, 0.062, 0.16 * a.thickness, '#c59255')
    }
    if (prev) {
      if (wall) {
        const d = v.clone().sub(prev),
          mid = v.clone().lerp(prev, 0.5)
        const n = Math.ceil(a.h / 0.29)
        for (let j = 0; j < n; j++)
          b.box(
            mid.x,
            mid.y + ((j + 0.33) * a.h) / n,
            mid.z,
            d.length() + 0.06,
            a.h / n + 0.05,
            (j === n - 1 ? 0.52 : 0.43) * a.thickness,
            tone('#b3a58d', 0.87 + (j % 3) * 0.1),
            Math.atan2(d.y, Math.hypot(d.x, d.z)),
            0,
            -Math.atan2(d.z, d.x),
          )
      } else
        for (const t of [0.34, 0.8]) {
          const off = new V(0, a.h * t, 0)
          b.beam(
            prev.clone().add(off),
            v.clone().add(off),
            0.094 * a.thickness,
            0.116 * a.thickness,
            '#b17b45',
          )
        }
    }
    prev = v
  }
  return b.mesh(solid)
}
