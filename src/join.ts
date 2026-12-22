import { bow, ridge } from './roof'
import { angle, local, type Item } from './world'
import type { Batch } from './mesh'

// Planes in the target building's local space. Positive distances lie outside.
// A small inset leaves the wall finish over the cut, even at curved junctions.
type Plane = [number, number, number, number]
export function hull(a: Item, y: number, other: Item, base: number, canopy = false) {
  const planes: Plane[] = []
  const c = Math.cos(angle(a)),
    s = Math.sin(angle(a)),
    dx = a.x - other.x,
    dz = a.z - other.z
  function side(t: number, r: number, up = 0) {
    const u = Math.sin(t + angle(other)),
      v = Math.cos(t + angle(other))
    planes.push([u * c - v * s, up, u * s + v * c, dx * u + dz * v - r + (y - base) * up])
  }
  const tower = other.kind === 'Tower',
    n = tower ? 16 : 4
  for (let j = 0; j < n; j++) {
    const t = (j * Math.PI * 2) / n
    const radius = Math.hypot(Math.sin(t) * other.w, Math.cos(t) * other.d) * 0.5
    side(t, (radius + (canopy ? other.eaves : 0)) * (tower ? 0.98 : 1) - 0.012)
  }
  // Keep adjoining walls intact beneath an elevated arcade.
  if (!tower && other.lift >= 1.8) planes.push([0, -1, 0, base - y - 0.05])
  if (canopy) planes.push([0, -1, 0, base + other.h - y - 0.045])
  if (tower && canopy && !other.flat && !other.crown) {
    // Conservative taper inside the tiled cone.
    const p = other.pitch
    for (let j = 0; j < 12; j++) {
      const t = (j * Math.PI) / 6
      const run =
        (Math.hypot(Math.sin(t) * other.w, Math.cos(t) * other.d) * 0.5 + other.eaves) *
        (0.935 - Math.max(0, other.curve) * 0.52)
      side(t, ((other.h + p) * run) / p, run / p)
    }
  } else if (other.flat || tower) planes.push([0, 1, 0, y - base - other.h + 0.025])
  else {
    const half = other.w / 2 + other.eaves,
      peak = ridge(other)
    const slope = (t: number, run: number, offset: number) => {
      if (run < 0.001) return
      // A raised bow is concave. The intersection of three chords stays
      // within the roof while cutting closer to the actual tile beds.
      if (other.curve < -0.025) {
        const drop = other.profile === 'Hip' ? 0 : bow(other, 0)
        for (let i = 0; i < 3; i++) {
          const u = i / 3,
            v = (i + 1) / 3
          const k = run / (other.pitch * (1 + other.curve * (1 - u - v)))
          const high = other.h + other.pitch * (1 - u - other.curve * u * (1 - u))
          side(t, offset + u * run + (high - drop - 0.037) * k, k)
        }
        return
      }
      const k = run / other.pitch
      // Positive bow dips below its chord. Only remove fully buried material.
      const drop =
        Math.max(0, other.curve) * other.pitch * 0.25 + (other.profile === 'Hip' ? 0 : bow(other, 0))
      side(t, offset + (other.h + other.pitch - drop - 0.037) * k, k)
    }
    for (const sign of [-1, 1]) {
      slope((sign * Math.PI) / 2, half - sign * peak, sign * peak)
      if (other.profile === 'Hip') {
        const end = other.d * 0.5 + other.eaves,
          run = Math.min(half, end * 0.84)
        slope(sign < 0 ? Math.PI : 0, run, end - run)
      }
    }
  }
  return planes
}
export function trim(batch: Batch, planes: Plane[]) {
  const { xyz, norm, rgb } = batch,
    indices: number[] = []
  // Cache outside masks. Most triangles need only a bitwise test.
  const masks = new Uint32Array(xyz.length / 3)
  const value = (p: Plane, i: number) =>
    p[0] * xyz[i * 3] + p[1] * xyz[i * 3 + 1] + p[2] * xyz[i * 3 + 2] + p[3]
  for (let i = 0; i < masks.length; i++) {
    let mask = 0
    for (let j = 0; j < planes.length; j++) if (value(planes[j], i) >= 0) mask |= 1 << j
    masks[i] = mask
  }
  function cut(i: number, j: number, t: number) {
    const k = xyz.length / 3
    batch.cuts.push(k, i, j, t)
    for (const attr of [xyz, norm, rgb])
      for (let d = 0; d < 3; d++) attr.push(attr[i * 3 + d] * (1 - t) + attr[j * 3 + d] * t)
    return k
  }
  for (let i = 0; i < batch.index.length; i += 3) {
    const a = batch.index[i],
      b = batch.index[i + 1],
      c = batch.index[i + 2]
    if (masks[a] & masks[b] & masks[c]) {
      indices.push(a, b, c)
      continue
    }
    const mask = masks[a] | masks[b] | masks[c]
    if (!mask) continue
    let polygon = [a, b, c]
    for (let j = 0; j < planes.length && polygon.length >= 3; j++) {
      if (!(mask & (1 << j))) continue
      const outside: number[] = [],
        inside: number[] = []
      const plane = planes[j]
      let last = polygon[polygon.length - 1],
        d = value(plane, last)
      for (const v of polygon) {
        const e = value(plane, v)
        if (d >= 0 !== e >= 0) {
          const k = cut(last, v, d / (d - e))
          outside.push(k)
          inside.push(k)
        }
        ;(e >= 0 ? outside : inside).push(v)
        last = v
        d = e
      }
      for (let k = 2; k < outside.length; k++) indices.push(outside[0], outside[k - 1], outside[k])
      polygon = inside
    }
  }
  batch.index = indices
}

// Separating axes of both footprints, including their projecting eaves.
// A long diagonal alone is a poor proxy for contact in a crowded street.
export function adjacent(a: Item, b: Item, clearance = 0.15) {
  const delta = angle(a) - angle(b)
  const c = Math.abs(Math.cos(delta)),
    s = Math.abs(Math.sin(delta))
  const separate = (u: Item, v: Item) => {
    const p = local(u, v)
    const m = u.eaves + clearance
    const w = v.w / 2 + v.eaves,
      d = v.d / 2 + v.eaves
    return Math.abs(p.x) > u.w / 2 + m + w * c + d * s || Math.abs(p.z) > u.d / 2 + m + d * c + w * s
  }
  return !separate(a, b) && !separate(b, a)
}

// A supported shed has one high edge against a known wall. Work in
// the shed's frame so either end can approach a parent corner. Only
// shorten the verge, never the player's footprint or an independent roof.
export function roofSeat(a: Item, parent: Item | undefined, level: number, floor: number) {
  if (
    !parent ||
    parent.id !== a.support ||
    a.profile !== 'Lean-to' ||
    a.flat ||
    parent.kind !== 'Cottage' ||
    (parent.form && parent.form !== 'House')
  )
    return
  const delta = angle(parent) - angle(a)
  if (Math.abs(Math.sin(2 * delta)) > 0.001) return
  const alongX = Math.abs(Math.cos(delta)) > 0.5
  const center = local(a, parent)
  const half = (alongX ? parent.d : parent.w) / 2
  const x = center.x + (alongX ? parent.w : parent.d) / 2
  const start = Math.max(-a.d / 2 - a.eaves, center.z - half - 0.035)
  const end = Math.min(a.d / 2 + a.eaves, center.z + half + 0.035)
  // If the wing crosses the corner, or a player has raised the high
  // edge clear of the parent, keep the exposed ridge and use hull cuts.
  if (
    center.z - half > -a.d / 2 + 0.002 ||
    center.z + half < a.d / 2 - 0.002 ||
    x < -a.w / 2 - 0.02 ||
    x > -a.w / 2 + 0.54 ||
    level + a.h + a.pitch > floor + parent.h + 0.04 ||
    (parent.lift >= 1.8 && level + a.h < floor - 0.04)
  )
    return
  return { start, end, x }
}
