import * as T from 'three'
import { Batch, V, tone, type Tint } from './mesh'
import { type Item, random, tau } from './world'
import type { Field } from './field'
import { canopy, trunkMaterial } from './light'
import { blossom } from './flower'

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
export function tree(a: Item, f: Field) {
  const g = new T.Group(),
    b = new Batch(),
    l = new Batch(),
    r = random(a.seed)
  g.position.set(a.x, f.height(a), a.z)
  const rose = a.kind === 'Rose',
    pink = a.kind === 'Blossom',
    s = a.w
  g.userData.tree = a.kind === 'Tree' || pink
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
            petals[Math.abs(a.seed) % petals.length],
          )
      }
  }
  if (b.xyz.length) g.add(b.mesh(trunkMaterial))
  g.add(l.mesh(canopy))
  return g
}
