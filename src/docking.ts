import { trim } from './join'
import { angle, globalPoint, local, type Item } from './world'
import { bow, ridge, topAt } from './roof'
import { Batch, V, type Vec } from './mesh'

const house = (a: Item) => a.kind === 'Cottage' && (!a.form || a.form === 'House')
const gable = (a: Item) => house(a) && !a.flat && !['Lean-to', 'Hip'].includes(a.profile ?? '')

// Use the same magnetic contact for preview and release. Keep both buildings
// independent. A deliberate deeper overlap always passes through the catch.
export function dock(a: Item, items: Item[]) {
  if (!house(a) || a.support) return a
  let best = a,
    score = Infinity
  for (const other of items) {
    if (!house(other) || other.id === a.id || other.support === a.id) continue
    const delta = angle(a) - angle(other)
    const turn = Math.round(delta / (Math.PI / 2)) * 90
    if (Math.abs((delta * 180) / Math.PI - turn) > 4.5) continue
    const p = local(other, a)
    const parallel = Math.abs(Math.cos(delta)) > 0.5
    const w = parallel ? a.w : a.d,
      d = parallel ? a.d : a.w
    for (const axis of ['x', 'z'] as const) {
      const along = axis === 'x' ? 'z' : 'x'
      const span = (axis === 'x' ? other.d + d : other.w + w) / 2
      const reach = (axis === 'x' ? other.w + w : other.d + d) / 2
      const gap = Math.abs(p[axis]) - reach
      if (gap < -0.48 || gap > 0.34 || Math.abs(p[along]) > span - 0.69) continue
      const q = { ...p }
      q[axis] = Math.sign(p[axis]) * (reach - 0.14)
      const end = Math.abs(axis === 'x' ? other.d - d : other.w - w) / 2
      const target = [0, end, -end].find((t) => Math.abs(t - p[along]) < 0.32)
      if (target !== undefined) q[along] = target
      const rank = Math.abs(gap + 0.14) + Math.abs(p[along]) * 0.035
      if (rank >= score) continue
      best = { ...a, angle: (other.angle + turn) % 360, ...globalPoint(other, q.x, q.z) }
      score = rank
    }
  }
  return best
}

export type EndJoin = { edge: number; other: Item; base: number; cross: boolean }
export type RoofEnds = { start?: EndJoin; end?: EndJoin }
export function roofEnds(a: Item, level: number, neighbours: { v: Item; base: number }[]) {
  const ends: RoofEnds = {}
  if (!gable(a)) return ends
  for (const { v, base } of neighbours) {
    if (!gable(v)) continue
    const delta = angle(v) - angle(a)
    if (Math.abs(Math.sin(2 * delta)) > 0.001) continue
    const q = local(a, v),
      sign = Math.sign(q.z)
    const cross = Math.abs(Math.sin(delta)) > 0.5
    const wall = Math.abs(q.z) - (cross ? v.w : v.d) / 2
    const gap = wall - a.d / 2
    if (gap > 0.015 || wall < -0.01 || gap < -a.d * 0.48) continue
    const key = sign < 0 ? 'start' : 'end'
    const height = level + a.h - base - v.h
    if (cross) {
      // Extend the lower roof into the steeper slope. Keep the far
      // verge when it would project beyond the supporting gable.
      const edge = q.z - Math.sin(delta) * ridge(v)
      if (
        Math.abs(q.x) + a.w / 2 + a.eaves > v.d / 2 + v.eaves + 0.51 ||
        Math.abs(ridge(a) - q.x) > v.d / 2 - 0.38 ||
        height + a.pitch > v.pitch + 0.08 ||
        height + a.pitch < 0.16 ||
        Math.abs(edge) < a.d / 2 + 0.08
      )
        continue
      if (!ends[key] || Math.abs(edge) < Math.abs(ends[key]!.edge))
        ends[key] = { edge, other: v, base: base - level, cross: true }
    } else if (
      Math.abs(height) < 0.14 &&
      Math.abs(a.pitch - v.pitch) < 0.065 &&
      Math.abs(q.x) < 0.025 &&
      Math.abs(a.w - v.w) < 0.04 &&
      Math.abs(a.eaves - v.eaves) < 0.03 &&
      Math.abs(a.curve - v.curve) < 0.025 &&
      Math.abs(ridge(a) - Math.cos(delta) * ridge(v)) < 0.02
    ) {
      ends[key] = { edge: sign * (wall + a.d / 2) * 0.5, other: v, base: base - level, cross: false }
    }
  }
  return ends
}

function surface(a: Item, x: number, z: number) {
  const peak = ridge(a)
  const run = a.w / 2 + a.eaves - (x < peak ? -peak : peak)
  return topAt(a, x, z) - bow(a, z) * (1 - Math.abs(x - peak) / run)
}

// Trace the valley on the two actual bowed roof sections. A folded strip
// turns up each slope. Each end belongs to the incoming roof only.
export function valleys(a: Item, b: Batch, ends: RoofEnds) {
  for (const join of [ends.start, ends.end]) {
    if (!join?.cross) continue
    const { other: v, edge, base } = join
    const sign = Math.sign(edge)
    const wall = local(a, v).z - sign * (v.w / 2 + v.eaves)
    const host = (x: number, z: number) => {
      const q = local(v, globalPoint(a, x, z))
      return base + surface(v, q.x, q.z)
    }
    // A short transverse house may be slightly narrower than the
    // incoming eaves. Fold the two exposed corners back at its verge.
    const centre = local(a, v).x
    const half = v.d / 2 + v.eaves
    for (const side of [-1, 1]) {
      const reach = half + side * centre - 0.03
      if (reach >= a.w / 2 + a.eaves) continue
      const stop = sign * (a.d / 2 + 0.095)
      b.part('cut:shoulder:' + side + v.id, 'tile')
      trim(b, [
        [-side, 0, 0, reach],
        [0, 0, -sign, sign * stop],
      ])
      const at = (x: number) => new V(side * x, surface(a, side * x, stop) + 0.037, stop)
      b.part('shoulder:' + side + v.id, 'timber')
      b.beam(at(reach), at(a.w / 2 + a.eaves), 0.148, 0.155, a.timber ?? '#876044')
    }
    b.part('valley:' + v.id, 'tile', 0.17)
    for (const side of [-1, 1]) {
      let last: Vec[] | undefined
      for (let i = 0; i <= 32; i++) {
        const x = ridge(a) + ((side * (a.w / 2 + a.eaves) - ridge(a)) * i) / 32
        if (Math.abs(x - centre) > half || surface(a, x, wall) < host(x, wall) - 0.01) break
        let lo = wall,
          hi = edge
        for (let j = 0; j < 12; j++) {
          const mid = (lo + hi) / 2
          if (surface(a, x, mid) > host(x, mid)) lo = mid
          else hi = mid
        }
        const z = (lo + hi) / 2
        const strip = [-0.081, 0, 0.081].map((t) => {
          const X = x + side * t,
            Z = z + sign * t
          return new V(X, Math.max(surface(a, X, Z), host(X, Z)) + (t ? 0.16 : 0.186), Z)
        })
        if (last) {
          for (let j = 0; j < 2; j++)
            b.face(last[j], strip[j], strip[j + 1], j ? '#b89478' : '#a58169', last[j + 1])
          b.beam(last[1], strip[1], 0.034, 0.038, '#856655')
        }
        last = strip
      }
    }
  }
}

// Parallel gables meet in a box gutter. Trim only the stretch where
// the two buildings share a wall, preserving both exposed eave ends.
export function gutters(a: Item, y: number, neighbours: { v: Item; base: number }[], b: Batch) {
  if (!gable(a)) return
  for (const { v, base } of neighbours) {
    if (!gable(v) || Math.abs(Math.sin(angle(a) - angle(v))) > 0.001) continue
    const q = local(a, v),
      sign = Math.sign(q.x),
      gap = Math.abs(q.x) - (a.w + v.w) / 2
    const start = Math.max(-a.d / 2 - a.eaves, q.z - v.d / 2 - v.eaves)
    const end = Math.min(a.d / 2 + a.eaves, q.z + v.d / 2 + v.eaves)
    if (gap > 0.015 || gap < -0.57 || end - start < 0.64) continue
    const x = (sign * (a.w + gap)) / 2
    const other = local(v, globalPoint(a, x, (start + end) / 2))
    const h = surface(a, x, (start + end) / 2),
      k = surface(v, other.x, other.z) + base - y
    if (Math.abs(h - k) > 0.34) continue
    b.part('cut:gutter:' + v.id, 'tile')
    trim(b, [
      [-sign, 0, 0, sign * x],
      [0, 0, -1, start],
      [0, 0, 1, -end],
    ])
    if (a.id > v.id) continue
    b.part('gutter:' + v.id, 'tile')
    const low = Math.min(h, k) - 0.04
    b.box(x, low, (start + end) / 2, 0.27, 0.15, end - start, '#6f5544')
    b.box(x, low + 0.134, (start + end) / 2, 0.122, 0.177, end - start + 0.045, '#52453c')
    for (const z of [start, end]) b.box(x, low + 0.04, z, 0.24, Math.abs(h - k) + 0.31, 0.09, '#866d56')
  }
}

// A skirt following a round tower closes the cut tile lips. Stop where
// the roof runs out or the cone starts rather than circling open air.
export function towerFlashing(a: Item, y: number, near: { v: Item; base: number }[], b: Batch) {
  if (!house(a) || a.flat || a.profile === 'Lean-to') return
  const height = (x: number, z: number) => (a.profile === 'Hip' ? topAt(a, x, z) : surface(a, x, z))
  for (const { v, base } of near) {
    if (v.kind !== 'Tower' || base + v.h < y + a.h) continue
    const n = Math.ceil(14 * Math.max(v.w, v.d))
    let last: Vec[] | undefined
    b.part('collar:' + v.id, 'tile', 0.18)
    for (let i = 0; i <= n; i++) {
      const t = (i * 2 * Math.PI) / n
      const at = (pad: number, rise: number) => {
        const { x, z } = local(
          a,
          globalPoint(v, Math.sin(t) * (v.w / 2 + pad), Math.cos(t) * (v.d / 2 + pad)),
        )
        return new V(x, height(x, z) + rise, z)
      }
      const section = [at(0.035, 0.36), at(0.14, 0.21), at(0.255, 0.145)]
      if (
        section.some(
          (p) =>
            Math.abs(p.x) > a.w / 2 + a.eaves ||
            Math.abs(p.z) > a.d / 2 + a.eaves ||
            p.y >= base + v.h - y - 0.14,
        )
      ) {
        last = undefined
        continue
      }
      if (last)
        for (let k = 0; k < 2; k++)
          b.face(last[k], section[k], section[k + 1], k ? '#84705e' : '#584840', last[k + 1])
      last = section
    }
  }
}

// Traverse only reciprocal end-to-end seams. The graph is derived from
// the committed shells so a live pitch change cannot sever its own link.
export function sharedRidge(a: Item, f: import('./field').Field) {
  const ids = new Set([a.id])
  const queue = [a]
  const neighbors = (home: Item) => {
    const nearby = f
      .near(home.x, home.z, Math.max(home.w, home.d))
      .filter((v) => v.id !== home.id && gable(v))
      .map((v) => ({ v, base: f.base(v).y }))
    const ends = roofEnds(home, f.base(home).y, nearby)
    return [ends.start, ends.end].flatMap((edge) => (edge && !edge.cross ? [edge.other] : []))
  }
  for (const home of queue)
    for (const other of neighbors(home)) {
      if (ids.has(other.id) || !neighbors(other).some((v) => v.id === home.id)) continue
      ids.add(other.id)
      queue.push(other)
    }
  return ids
}
