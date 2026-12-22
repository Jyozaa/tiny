import type { RoofEnds } from './docking'
import { Batch, V, tone, color, type Vec } from './mesh'
import { random, type Item } from './world'

// Sample the same roof section for the rake, the shingle beds and the gable.
export function profile(a: Item, t: number) {
  return a.h + a.pitch * (1 - t - a.curve * t * (1 - t))
}
export function ridge(a: Item) {
  return (a.w * 0.5 + a.eaves) * (a.profile === 'Lean-to' ? -1 : a.profile === 'Offset' ? -0.31 : 0)
}
export function topAt(a: Item, x: number, z: number) {
  if (a.flat) return a.h
  const rx = a.w * 0.5 + a.eaves,
    rz = a.d * 0.5 + a.eaves,
    peak = ridge(a)
  const side = (x - peak) / Math.max(0.00001, x < peak ? rx + peak : rx - peak)
  const hip = Math.min(rx, rz * 0.84)
  return profile(
    a,
    a.kind === 'Tower'
      ? Math.hypot(x / rx, z / rz)
      : Math.max(Math.abs(side), a.profile === 'Hip' ? 1 - (rz - Math.abs(z)) / hip : 0),
  )
}

export function clay(a: Item) {
  const c = color(a.roof)
  return c.clone().lerp(color(c.b > c.r ? '#817e73' : '#997b69'), 0.21)
}
export function bow(a: Item, z: number) {
  return Math.min(0.127, a.d * 0.024) * Math.max(0, 1 - ((2 * z) / a.d) ** 2)
}
export function pitched(
  a: Item,
  b: Batch,
  seat?: { start: number; end: number; x: number },
  ends: RoofEnds = {},
) {
  const tile = clay(a)
  const run = a.w / 2 + a.eaves,
    start = seat?.start ?? ends.start?.edge ?? -a.d / 2 - a.eaves,
    end = seat?.end ?? ends.end?.edge ?? a.d / 2 + a.eaves,
    length = end - start,
    middle = (end + start) / 2
  const peak = ridge(a)
  if (a.profile === 'Hip') return hipRoof(a, b)
  // Register the clay to the back verge and ridge. Only the last tile
  // absorbs a short offcut. Lengthening a roof leaves the field alone.
  const step = 0.372
  const cols = Math.ceil((length - 0.07) / step)
  for (const sign of [-1, 1]) {
    const reach = run - sign * peak
    if (reach < 0.001) continue
    const slope = Math.hypot(reach, a.pitch)
    const gauge = Math.min(0.309, slope / 4)
    const rows = Math.ceil((slope - 0.069) / gauge)
    for (let i = 0; i < rows; i++) {
      const t = (i * gauge) / slope,
        u = i === rows - 1 ? 1 : ((i + 1) * gauge) / slope
      const slice = (u - t) * reach
      const point = (s: number, z: number, dy = 0) =>
        new V(peak + sign * s * reach, profile(a, s) + dy - bow(a, z) * (1 - s), z)
      const y0 = profile(a, t),
        y1 = profile(a, u),
        rot = sign * Math.atan2(y1 - y0, slice)
      const len = Math.hypot(y0 - y1, slice)
      b.part('bed' + sign + ':' + i, 'timber', 0.08)
      // Four strips approximate the shallow bow on the concealed underside.
      const strip = length / 4
      for (let k = 0; k < 4; k++) {
        const z = start + k * strip
        b.face(point(t, z), point(t, z + strip), point(u, z + strip), '#856452', point(u, z))
      }
      // A continuous timber bargeboard below the overhanging clay verge.
      for (const edge of [-1, 1]) {
        if (edge < 0 ? ends.start : ends.end) continue
        b.box(
          peak + sign * reach * (u + t) * 0.5,
          (y0 + y1) * 0.5 - 0.018,
          middle + edge * length * 0.5,
          len + 0.047,
          0.173,
          0.137,
          a.timber ?? '#936e54',
          rot,
        )
        const start = point(t, middle + edge * (length / 2 + 0.088), 0.139)
        const end = point(u, middle + edge * (length / 2 + 0.088), 0.173)
        const shade = tone(tile, 0.91 + 0.18 * Math.sin(i * 73 + a.seed))
        b.part('verge' + sign + ':' + edge + ':' + i, 'tile', 0.12)
        b.beam(start, end, 0.1, 0.188, shade)
        // Close the outer course to the timber even at steep pitches.
        b.face(
          start,
          end,
          end.clone().add(new V(0, -0.163, 0)),
          tone(shade, 0.67),
          start.clone().add(new V(0, -0.127, 0)),
        )
      }
      const r = random(a.seed + 137 * i + sign * 7281)
      let joint = start
      for (let k = 0; joint < end; k++) {
        const j = k + 1
        const seam = start + step * (j - (i % 2) * 0.5 + 0.123 * Math.sin(a.seed + i * 13.5 + 4.4 * j))
        const z0 = joint + 0.004
        joint = seam < end - 0.062 ? seam : end
        const z1 = joint - 0.004
        const mid = (z0 + z1) * 0.5,
          v = 0.135 + r() * 0.028
        // Tiles from the same firing share a colour cast. A few courses
        // near the verge catch more weather and develop a lichen tint.
        const firing = Math.sin(a.seed + 0.64 * k + 0.33 * i) + Math.cos(1.21 * i - k * 0.38)
        const warm = tile.r > tile.b
        const c = tone(tile, 0.91 + r() * 0.61).lerp(
          color(warm ? (firing > 0 ? '#e0a06e' : '#a56957') : '#8493a1'),
          0.14 + 0.13 * Math.abs(firing),
        )
        if (firing > 1.11) c.lerp(color(warm ? '#b2a169' : '#738279'), (firing - 1.11) * 0.44)
        const lip = tone(c, 0.51 + r() * 0.17)
        b.part('tile' + sign + ':' + i + ':' + k, 'tile', 0.11 + 0.14 * (1 - u) + k * 0.003)
        const A = point(t, z0, 0.088),
          B = point(t, z1, 0.088),
          C = point(u + (r() - 0.5) * 0.063 * (u - t), z1, v),
          D = point(u, z0, v)
        const E = point(u + (0.118 + 0.134 * r()) * (u - t), mid, v + 0.001)
        const normal = new V(-Math.sin(rot), Math.cos(rot), 0)
        // Consistent winding on both slopes prevents inverted lighting on double-sided tiles.
        if (sign > 0) {
          b.face(A, B, C, c, D)
          b.face(D, C, E, tone(c, 1.064))
        } else {
          b.face(B, A, D, c, C)
          b.face(C, D, E, tone(c, 1.064))
        }
        const lower = (p: Vec) => p.clone().addScaledVector(normal, -0.058)
        b.face(D, E, lower(E), lip, lower(D))
        b.face(E, C, lower(C), lip, lower(E))
      }
    }
    b.part('eave' + sign, 'timber', 0.07)
    b.box(sign * run, a.h, middle, 0.134, 0.188, length + 0.12, a.timber ?? '#89664d')
    b.box(sign * (run + 0.061), a.h + 0.058, middle, 0.046, 0.042, length + 0.164, '#a07a52')
    for (let k = 0; k < cols; k += 2)
      b.box(
        sign * (run - 0.135),
        a.h - 0.126,
        start + k * step + Math.min(step, length - k * step) / 2,
        0.28,
        0.159,
        0.124,
        '#876245',
        sign * 0.38,
      )
  }
  if (seat) {
    // Fold a continuous lead apron up the host wall and down the
    // top course. Its lower hem follows both pitch and ridge sag.
    b.part('flashing', 'tile', 0.176)
    const point = (z: number, dx: number, dy: number) => {
      const x = seat.x + dx
      return new V(x, topAt(a, x, z) - (bow(a, z) * (run - x)) / (run - peak) + dy, z)
    }
    for (let k = 0; k < 4; k++) {
      const left = start + (length * k) / 4,
        right = start + (length * (k + 1)) / 4
      const fold = (z: number) => point(z, 0.034, 0.211)
      const hem = (z: number) => point(z, 0.196, 0.167)
      b.face(point(left, 0.015, 0.325), fold(left), fold(right), '#615450', point(right, 0.015, 0.325))
      b.face(fold(left), fold(right), hem(right), '#827774', hem(left))
      b.face(hem(left), hem(right), point(right, 0.196, 0.118), '#584c47', point(left, 0.196, 0.118))
    }
    return
  }
  for (let i = 0; i < cols; i++) {
    const z = start + i * step,
      next = i === cols - 1 ? end : z + step
    if ((!i && !ends.start) || (i === cols - 1 && !ends.end)) {
      const edge = i ? end : start
      b.part('finial' + (i ? 1 : -1), 'timber', 0.29)
      b.box(peak, a.h + a.pitch + 0.14, edge, 0.115, 0.53, 0.116, '#856544')
      b.blob(peak, a.h + a.pitch + 0.418, edge, 0.085, 0.11, 0.085, tone(tile, 1.29), true)
    }
    b.part('cap' + i, 'tile', 0.28 + i * 0.006)
    b.beam(
      new V(peak, a.h + a.pitch + 0.092 - bow(a, z), z - 0.018),
      new V(peak, a.h + a.pitch + 0.092 - bow(a, next), next + 0.018),
      0.237,
      0.237,
      tone(tile, 1.12 + 0.087 * Math.sin(i * 73)),
      10,
    )
  }
}

// Four slopes share the same parameter along their hips. Join course beds
// continuously, then lay staggered tapered slates and cap each arris.
function hipRoof(a: Item, b: Batch) {
  const tile = clay(a)
  const x = a.w / 2 + a.eaves,
    z = a.d / 2 + a.eaves,
    hip = Math.min(x, z * 0.84),
    ridge = z - hip
  const corners = [
    [-x, z],
    [x, z],
    [x, -z],
    [-x, -z],
  ]
  const rows = Math.ceil(Math.hypot(Math.max(x, hip), a.pitch) / 0.31)
  for (let side = 0; side < 4; side++) {
    const [x0, z0] = corners[side],
      [x1, z1] = corners[(side + 1) % 4]
    const point = (t: number, u: number, h = 0) => {
      const X = x0 + (x1 - x0) * u,
        Z = z0 + (z1 - z0) * u
      return new V(t * X, profile(a, t) + h, Z * (t + ((1 - t) * ridge) / z))
    }
    const rng = random(a.seed + side * 757)
    for (let j = 0; j < rows; j++) {
      const t = j / rows,
        v = (j + 1) / rows
      b.part('hipBed' + side + ':' + j, 'timber', 0.07)
      const tip = j === 0 && side % 2 === 0
      if (tip) b.face(point(t, 0), point(v, 1), point(v, 0), '#543628')
      else b.face(point(t, 0), point(t, 1), point(v, 1), '#543628', point(v, 0))
      const n = Math.max(1, Math.round(point(v, 0).distanceTo(point(v, 1)) / 0.4))
      for (let k = 0; k < n; k++) {
        const seam = (k: number) =>
          k === 0 || k === n
            ? k / n
            : (k + Math.sin(a.seed + j * 47 + k * 12.4) * 0.088 + (j % 2) * 0.21) / n
        const u = seam(k) + 0.006 / n,
          r = seam(k + 1) - 0.006 / n,
          h = 0.081 + 0.017 * rng()
        const col = tone(tile, 0.856 + 0.281 * rng())
        b.part('hipTile' + side + ':' + j + ':' + k, 'tile', 0.1 + 0.14 * (1 - v))
        const c = point(v, r, h),
          d = point(v, u, h)
        if (tip) b.face(point(t, u, 0.068), c, d, col)
        else b.face(point(t, u, 0.068), point(t, r, 0.068), c, col, d)
        b.face(c, d, point(v, u, 0.017), tone(col, 0.716), point(v, r, 0.017))
      }
      b.part('hipCap' + side + ':' + j, 'tile', 0.18)
      b.beam(point(t, 0, 0.09), point(v, 0, 0.09), 0.174, 0.173, tone(tile, 1.08), 8)
    }
    b.part('eave' + side, 'timber', 0.07)
    b.beam(point(1, 0, -0.05), point(1, 1, -0.05), 0.17, 0.15, '#795038')
  }
  b.part('ridge', 'tile', 0.24)
  b.beam(
    new V(0, a.h + a.pitch + 0.08, -ridge),
    new V(0, a.h + a.pitch + 0.08, ridge),
    0.241,
    0.241,
    tone(tile, 1.12),
    10,
  )
}
