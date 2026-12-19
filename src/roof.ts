import { Batch, V, tone, type Vec } from './mesh'
import { random, type Item } from './world'

// Sample the same roof section for the rake, the shingle beds and the gable.
export function profile(a: Item, t: number) {
  return a.h + a.pitch * (1 - t - a.curve * t * (1 - t))
}
export function pitched(a: Item, b: Batch) {
  const run = a.w / 2 + a.eaves,
    length = a.d + 2 * a.eaves
  const rows = Math.max(4, Math.round(Math.hypot(run, a.pitch) / 0.32))
  const cols = Math.max(3, Math.round(length / 0.38)),
    step = length / cols
  for (const sign of [-1, 1]) {
    for (let i = 0; i < rows; i++) {
      const t = i / rows,
        u = (i + 1) / rows
      const point = (s: number, z: number, dy = 0) => new V(sign * s * run, profile(a, s) + dy, z)
      const y0 = profile(a, t),
        y1 = profile(a, u),
        rot = sign * Math.atan2(y1 - y0, run / rows)
      const len = Math.hypot(y0 - y1, run / rows)
      b.part('bed' + sign + ':' + i, 'timber', 0.08)
      b.box(sign * run * (u + t) * 0.5, (y0 + y1) * 0.5, 0, len + 0.026, 0.123, length, '#62483b', rot)
      for (const edge of [-1, 1])
        b.box(
          sign * run * (u + t) * 0.5,
          (y0 + y1) * 0.5 + 0.04,
          edge * length * 0.5,
          len + 0.047,
          0.209,
          0.116,
          '#93694b',
          rot,
        )
      const r = random(a.seed + 137 * i + sign * 7281)
      for (let k = 0; k < cols + (i % 2); k++) {
        const z0 = Math.max(-length / 2, -length / 2 + step * (k - (i % 2) * 0.5)) + 0.005
        const z1 = Math.min(length / 2, -length / 2 + step * (k + 1 - (i % 2) * 0.5)) - 0.005
        const mid = (z0 + z1) * 0.5,
          v = 0.135 + r() * 0.027
        const c = tone(a.roof, 0.82 + r() * 0.34),
          lip = tone(c, 0.59)
        b.part('tile' + sign + ':' + i + ':' + k, 'tile', 0.11 + 0.14 * (1 - u) + k * 0.003)
        const A = point(t, z0, 0.086),
          B = point(t, z1, 0.086),
          C = point(u, z1, v),
          D = point(u, z0, v)
        const E = point(u + 0.112 / rows, mid, v + 0.006)
        const normal = new V(-Math.sin(rot), Math.cos(rot), 0)
        // Consistent winding on both slopes prevents inverted lighting on double-sided tiles.
        if (sign > 0) {
          b.face(A, B, C, c, D)
          b.face(D, C, E, c)
        } else {
          b.face(B, A, D, c, C)
          b.face(C, D, E, c)
        }
        const lower = (p: Vec) => p.clone().addScaledVector(normal, -0.089)
        b.face(D, E, lower(E), lip, lower(D))
        b.face(E, C, lower(C), lip, lower(E))
        b.face(A, D, lower(D), lip, lower(A))
        b.face(B, C, lower(C), lip, lower(B))
      }
    }
    b.part('eave' + sign, 'timber', 0.07)
    b.box(sign * run, a.h - 0.018, 0, 0.136, 0.163, length + 0.12, '#805239')
    for (let k = 0; k < cols; k += 2)
      b.box(
        sign * (run - 0.135),
        a.h - 0.126,
        (k + 0.5) * step - length / 2,
        0.28,
        0.159,
        0.124,
        '#876245',
        sign * 0.38,
      )
  }
  for (let i = 0; i < cols; i++) {
    const z = i * step - length / 2
    b.part('cap' + i, 'tile', 0.28 + i * 0.006)
    b.beam(
      new V(0, a.h + a.pitch + 0.092, z - 0.018),
      new V(0, a.h + a.pitch + 0.092, z + step + 0.018),
      0.327,
      0.327,
      tone(a.roof, 1.12 + 0.087 * Math.sin(i * 73)),
      10,
    )
  }
}
