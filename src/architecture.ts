import { arcade as supports } from './arch'
import { bays as bayCount, floors, address as slot } from './design'
import { hull, trim } from './join'
import { pitched, topAt } from './roof'
import * as T from 'three'
import { Batch, V, tone } from './mesh'
import { angle, building, globalPoint, inside, local, random, tau, type Item } from './world'
import { Field } from './field'
import { flag, glass, solid } from './light'
import { blossom } from './flower'

const oak = '#75513e',
  edge = '#946347',
  shadow = '#50332b',
  iron = '#4a3830',
  sand = '#d8c8af'
function lantern(b: Batch, l: Batch, x: number, y: number, z: number) {
  b.box(x, y + 0.22, z, 0.05, 0.06, 0.31, iron)
  l.box(x, y, z + 0.1, 0.14, 0.24, 0.14, '#ffbd47')
  for (const j of [-1, 1]) {
    b.box(x, y + j * 0.14, z + 0.1, 0.195, 0.053, 0.19, iron)
    b.box(x + j * 0.07, y, z + 0.174, 0.018, 0.26, 0.025, iron)
  }
}
function opening(
  b: Batch,
  l: Batch,
  a: Item,
  x: number,
  y: number,
  z: number,
  type: string,
  span: number,
  rand: () => number,
) {
  if (type === 'Blank') return
  if (type === 'Lantern') {
    lantern(b, l, x, y + 1.15, z)
    return
  }
  if (type === 'Door') {
    const w = Math.min(0.47, span * 0.32),
      h = 1.074 + rand() * 0.098
    const rise = a.seed % 3 === 0 ? 0.66 : 1
    const boards = a.finish === 'Lime' ? a.shutters : a.seed % 4 === 1 ? '#794835' : '#9b572b'
    b.box(x, y + h * 0.5, z, w * 2, h, 0.13, shadow)
    for (let i = 0; i < 7; i++) {
      const u = ((i - 3) * w) / 3.5,
        v = h + rise * Math.sqrt(w * w - u * u)
      b.box(x + u, y + v / 2, z + 0.065, w * 0.265, v, 0.075, tone(boards, 0.8 + rand() * 0.35))
    }
    for (let i = 0; i < 11; i++) {
      const t = ((i + 0.5) * Math.PI) / 11
      b.box(
        x + (w + 0.088) * Math.cos(t),
        y + h + (rise * w + 0.088) * Math.sin(t),
        z + 0.05,
        0.208,
        (w + 0.12) * 0.284 * Math.hypot(Math.sin(t), rise * Math.cos(t)),
        0.25,
        tone(sand, 0.76 + 0.24 * rand()),
        t,
      )
    }
    for (const j of [-1, 1]) {
      for (let i = 0; i < 4; i++)
        b.box(
          x + j * (w + 0.088),
          y + ((i + 0.5) * h) / 4,
          z + 0.05,
          0.19,
          h / 4 - 0.006,
          0.24,
          tone(sand, 0.83 + 0.22 * rand()),
        )
      b.box(x - w * 0.65, y + 0.61 + j * 0.37, z + 0.116, w * 0.63, 0.055, 0.04, iron)
    }
    b.blob(x + w * 0.58, y + 0.76, z + 0.133, 0.056, 0.056, 0.053, '#dfad41')
    if (span > 1.4) lantern(b, l, x + w + 0.29, y + 1.42, z + 0.09)
    return
  }
  const w = Math.min(0.636 + rand() * 0.072, span * 0.49),
    v = y + 0.996 + rand() * 0.036,
    h = 0.827 + rand() * 0.068
  b.box(x, v, z, w + 0.14, h + 0.15, 0.13, shadow)
  l.box(x, v, z + 0.077, w, h, 0.046, '#394853')
  for (const j of [-1, 1]) {
    b.box(x + j * w * 0.5, v, z + 0.112, 0.07, h + 0.106, 0.11, edge)
    b.box(x, v + j * h * 0.56, z + 0.102, w + 0.21, 0.097, 0.163, oak)
    if (span > 1.19 && a.finish !== 'Masonry' && (a.finish === 'Timber' || a.seed % 3 !== 0)) {
      const u = x + j * (w * 0.5 + 0.179)
      b.box(u, v, z + 0.04, 0.256, h + 0.05, 0.08, a.shutters)
      for (const s of [-1, 1])
        b.box(u, v + s * 0.286, z + 0.094, 0.278, 0.063, 0.054, tone(a.shutters, 0.69))
      b.box(u, v, z + 0.087, 0.016, h, 0.018, tone(a.shutters, 0.65))
    }
  }
  b.box(x, v, z + 0.103, 0.04, h, 0.09, edge)
  if (a.seed % 4 === 2) {
    for (const sign of [-1, 1]) b.box(x, v + sign * 0.15, z + 0.121, w, 0.033, 0.056, edge)
  } else b.box(x, v + 0.097, z + 0.121, w, 0.046, 0.064, edge)
  b.box(x, v - 0.54, z + 0.08, w + 0.29, 0.115, 0.36, sand)
  if (span >= 1 && a.finish !== 'Masonry' && rand() > 0.21) {
    b.box(x, v - 0.56, z + 0.244, w + 0.16, 0.177, 0.22, edge)
    for (let i = 0; i < 9; i++) {
      const u = x + (i - 4) * w * 0.115
      b.blob(u, v - 0.42, z + 0.272, 0.092, 0.092, 0.117, i % 2 ? '#58702f' : '#738935', true)
      blossom(b, u, v - 0.364 + rand() * 0.077, z + 0.33, 0.091, i % 3 ? '#fff7d2' : '#f69375')
    }
  }
}

export function architecture(a: Item, f: Field) {
  const lights: T.Vector3[] = []
  const treads: { x: number; z: number }[] = []
  const g = new T.Group(),
    b = new Batch(true),
    l = new Batch(true),
    roof = new Batch(true),
    cloth = new Batch(),
    r = random(a.seed)
  const { y, depth } = f.base(a),
    h = a.h,
    w = a.w,
    d = a.d,
    p = a.pitch,
    e = a.eaves
  const near = f
    .near(a.x, a.z, Math.max(w, d))
    .filter(
      (v) =>
        building(v) &&
        v.id !== a.id &&
        Math.hypot(a.x - v.x, a.z - v.z) <
          Math.hypot(w, d) * 0.5 + Math.hypot(v.w, v.d) * 0.5 + e + v.eaves + 0.72,
    )
    .map((v) => ({ v, top: f.base(v).y + v.h + (v.flat ? 0 : v.pitch) }))
  const covered = (x: number, z: number, height: number, pad = 0.25) => {
    const pos = globalPoint(a, x, z)
    return near.some(({ v, top }) => {
      if (top < height + y || !inside(v, pos, pad + v.eaves * 0.35)) return false
      const q = local(v, pos),
        base = f.base(v).y
      if (v.lift >= 1.8 && height + y < base - 0.15 && v.kind === 'Cottage') return false
      return base + Math.max(v.h, topAt(v, q.x, q.z)) > height + y - 0.05
    })
  }
  g.position.set(a.x, y, a.z)
  g.rotation.y = angle(a)
  const tower = a.kind === 'Tower',
    masonry = a.finish === 'Masonry'
  const sides = tower ? 28 : 4,
    levels = floors(a)
  const offset = (a.seed % 109) * 0.00009
  // A small stable course offset prevents coplanar joins along aligned wings.
  const coreTop = h + offset
  b.part('envelope', 'stone')
  roof.part('parapet', 'stone', 0.14)
  const arcade = !tower && a.lift >= 1.8
  const bottom = arcade ? 0.05 : depth
  if (!tower) {
    b.box(
      0,
      (coreTop - bottom) / 2,
      0,
      w + offset,
      coreTop + bottom,
      d + offset,
      masonry ? tone(a.wall, 0.72) : a.wall,
    )
    b.box(0, (0.38 - bottom) / 2, 0, w + 0.045, 0.38 + bottom, d + 0.045, '#a79480')
  }
  if (arcade) supports(b, w, d, depth, sand)
  if (tower) {
    const body = new T.CylinderGeometry(0.5, 0.5, h + depth, sides)
    b.add(body, new V(0, (h - depth) / 2, 0), new V(w, 1, d), tone(a.wall, masonry ? 0.72 : 1))
    body.dispose()
  }
  for (let i = 0; i < sides; i++) {
    b.part('side' + i, 'stone')
    const t = (i * tau) / sides
    const width = tower ? (Math.hypot(w * Math.cos(t), d * Math.sin(t)) * Math.PI) / sides : i % 2 ? d : w
    const z = tower ? 0 : (i % 2 ? w : d) * 0.5 + offset
    if (tower) {
      const n = Math.atan2(Math.sin(t) * d, Math.cos(t) * w)
      for (const m of [b, l]) m.place(w * 0.5 * Math.sin(t), 0, d * 0.5 * Math.cos(t), n)
    } else for (const m of [b, l]) m.place(0, 0, 0, t)
    const rows = Math.ceil(((masonry ? h : 0.38) + bottom) / 0.305)
    const row = ((masonry ? h : 0.38) + bottom) / rows
    for (let j = 0; j < rows; j++) {
      const v = -bottom + (j + 0.5) * row
      b.part('stone' + i + ':' + j, 'stone', 0.09 * (j / rows))
      const r = random(a.seed + i * 9123 + j * 235)
      if (tower) {
        const u = t + ((j % 2) * Math.PI) / sides
        b.place(
          w * 0.5 * Math.sin(u),
          0,
          d * 0.5 * Math.cos(u),
          Math.atan2(Math.sin(u) * d, Math.cos(u) * w),
        )
        b.box(
          0,
          v,
          0,
          width * 0.987,
          row - 0.011 - r() * 0.008,
          0.118 + r() * 0.034,
          tone(a.wall, (0.79 + r() * 0.29) * (j === 0 ? 0.78 : 1)),
          (r() - 0.5) * 0.014,
        )
      } else {
        const count = Math.ceil(width / 0.6),
          bw = width / count
        for (let k = 0; k < count + (j % 2); k++) {
          const shift = (l: number) =>
            l <= 0 || l >= count + (j % 2) ? 0 : 0.069 * Math.sin(l * 243.73 + j * 4.8 + a.seed)
          const short = j % 2 && (k === 0 || k === count)
          if (v < -0.12 && !arcade) {
            const along = -width / 2 + bw * (k + (j % 2 ? 0 : 0.5))
            const point = globalPoint(
              a,
              along * Math.cos(t) + z * Math.sin(t),
              z * Math.cos(t) - along * Math.sin(t),
            )
            const ground = f.height(point) - y
            if (v < ground - row) continue
            if (v - row * 0.5 < ground && ground < -0.43) {
              b.box(along, v, z + 0.05, bw + 0.018, row + 0.12, 0.31, tone(sand, 0.78))
            }
          }
          b.box(
            -width / 2 +
              (shift(k) + shift(k + 1)) * 0.5 +
              bw * (k + (j % 2 ? 0 : 0.5) + (short ? (k ? -0.25 : 0.25) : 0)),
            v,
            z,
            bw * (short ? 0.5 : 1) - 0.009 + shift(k + 1) - shift(k),
            row - 0.011 - r() * 0.008,
            0.133 + r() * 0.038,
            tone(masonry ? a.wall : sand, (0.73 + 0.34 * r()) * (v < 0.2 ? 0.78 : 1)),
            (r() - 0.5) * 0.016,
          )
        }
      }
    }
    b.part('frame' + i, tower ? 'stone' : 'timber', 0.095)
    if (tower) {
      b.place(w * 0.5 * Math.sin(t), 0, d * 0.5 * Math.cos(t), Math.atan2(Math.sin(t) * d, Math.cos(t) * w))
      b.box(0, h - 0.09, 0, width * 1.16, 0.22, 0.36, sand)
      b.box(0, h - 0.49, 0, width * 1.11, 0.095, 0.18, tone(sand, 0.83))
      if (i % 2 === 0) b.box(0, h - 0.294, 0.063, width * 0.61, 0.29, 0.238, tone(sand, 0.95))
    } else {
      for (const sign of [-1, 1]) {
        b.box(sign * (width * 0.5 - 0.04), h * 0.5, z, 0.16, h, 0.145, oak)
        for (let j = 0; j < h / 0.35 - 1; j++)
          if (j < 3 || a.finish !== 'Timber')
            b.box(
              sign * (width * 0.5 - 0.091),
              j * 0.35 + 0.17,
              z,
              0.28 + 0.11 * (j % 2),
              0.335,
              0.221,
              tone(sand, 0.78 + 0.22 * r()),
            )
      }
      for (let j = 1; j <= levels; j++)
        b.box(0, (h * j) / levels - 0.072, z, width + 0.18, 0.153, 0.205, oak)
      if (!a.flat) {
        const high = (x: number) =>
          topAt(a, x * Math.cos(t) + z * Math.sin(t), z * Math.cos(t) - x * Math.sin(t))
        if (i % 2 || a.profile === 'Hip') {
          b.part('cornice' + i, 'timber', 0.08)
          const steps = a.profile === 'Hip' ? 18 : 1
          for (let j = 0; j < steps; j++) {
            const x = width * (j / steps - 0.5),
              q = x + width / steps
            b.face(
              new V(x, h - 0.015, z),
              new V(q, h - 0.015, z),
              new V(q, high(q), z),
              a.wall,
              new V(x, high(x), z),
            )
          }
          if (high(0) > h + 0.48) {
            const n = Math.ceil(width / 1.5)
            for (let j = 0; j <= n; j++) {
              const x = (width - 0.1) * (j / n - 0.5),
                l = high(x) - h
              b.box(x, h + l / 2, z, 0.13, l, 0.14, oak)
            }
            b.box(0, high(0) - 0.06, z, width, 0.13, 0.15, oak)
          }
        } else {
          b.part('infill' + i, 'stone', 0.115)

          for (let j = 0; j < 14; j++) {
            const x = width * (j / 14 - 0.5),
              q = x + width / 14
            b.face(
              new V(x, h - 0.025, z),
              new V(q, h - 0.025, z),
              new V(q, high(q), z),
              a.wall,
              new V(x, high(x), z),
            )
          }
          b.part('gable' + i, 'timber', 0.115)
          const roundel =
            (!a.profile || a.profile === 'Gable') &&
            width >= 3.85 &&
            a.pitch > 1.49 &&
            i === 0 &&
            !covered(0, z, h + 0.56, 0.53)
          if (roundel) {
            const center = h + a.pitch * 0.36
            l.part('oculus', 'glass', 0.14)
            l.beam(new V(0, center, z), new V(0, center, z + 0.085), 0.735, 0.735, '#4a6268', 18)
            for (let j = 0; j < 16; j++) {
              const t = ((j + 0.5) * tau) / 16
              b.box(
                Math.cos(t) * 0.327,
                center + Math.sin(t) * 0.327,
                z + 0.086,
                0.116,
                0.145,
                0.162,
                edge,
                t,
              )
            }
            for (const t of [0, Math.PI / 2]) b.box(0, center, z + 0.096, 0.63, 0.04, 0.062, oak, t)
            lights.push(new V(0, center, z + 0.36))
          }
          for (let k = -2; k <= 2; k++) {
            if (roundel && !k) continue
            const x = k * width * 0.155,
              H = high(x) - h
            b.box(x, h + H * 0.5, z + 0.021, 0.113, H, 0.14, oak)
            if (k !== 0 && (!roundel || Math.abs(k) === 2))
              b.beam(
                new V(x, h, z + 0.017),
                new V(Math.abs(k) === 1 ? 0 : x * 0.5, h + H * 0.68, z + 0.017),
                0.096,
                0.106,
                oak,
              )
          }
        }
      }
    }
    if (tower && i % 7) continue
    const bays = bayCount(a, i)
    const span = width / bays
    for (let k = 0; k < bays; k++) {
      const x = -width / 2 + (k + 0.5) * span
      b.part('brace' + i + ':' + k, 'timber', 0.09)
      if (a.finish === 'Timber' && k && !tower) {
        const grain = random(a.seed + i * 907 + k * 23)
        b.box(
          x - span * 0.5,
          h * 0.5,
          z + 0.016,
          0.103 + grain() * 0.021,
          h,
          0.123,
          tone(oak, 0.9 + grain() * 0.17),
        )
        for (let j = 1; j <= levels; j++)
          for (const sign of [-1, 1]) {
            const v = (j * h) / levels
            if (sign === 1)
              b.box(x - span * 0.5, v - 0.415, z + 0.099, 0.037, 0.037, 0.025, tone(oak, 0.56))
            b.beam(
              new V(x - span * 0.5, v - 0.51, z + 0.035),
              new V(x - span * 0.5 + sign * 0.43, v - 0.06, z + 0.035),
              0.081 + grain() * 0.015,
              0.12,
              tone(oak, 0.91 + grain() * 0.15),
            )
          }
      }
      for (let j = 0; j < levels; j++) {
        const v = (j * h) / levels
        const xx = x * Math.cos(t) + (tower ? w * 0.5 : z) * Math.sin(t),
          zz = (tower ? d * 0.5 : z) * Math.cos(t) - x * Math.sin(t)
        // Test jambs and projecting shutters, not only the centre of a bay.
        const jambBlocked = (width: number) =>
          [-1, 0, 1].some((side) =>
            covered(xx + side * width * Math.cos(t), zz - side * width * Math.sin(t), v + 0.32, 0.09),
          )
        const narrow = near.length > 0 && jambBlocked(0.57)
        if (narrow && jambBlocked(0.29)) continue
        const index = slot(a, tower ? i / 7 : i, k, j)
        const entry = i === 0 && k === Math.floor(bays / 2) && !j && !a.passage
        let type = a.bays[index] ?? (entry ? 'Door' : 'Window')
        if (type === 'Door') {
          const run = Math.min(4.6, Math.max(0.65, y - f.height(globalPoint(a, xx, zz)) + 0.6))
          if (
            narrow ||
            j ||
            a.passage ||
            Array.from({ length: Math.ceil(run / 0.32) }, (_, m) => 0.35 + m * 0.32).some((s) => {
              const X = xx + s * Math.sin(t),
                Z = zz + s * Math.cos(t),
                pt = globalPoint(a, X, Z)
              const soil = f.at(pt.x, pt.z)
              return soil.water > soil.y || covered(X, Z, 0, 0.61)
            })
          )
            type = 'Window'
        }
        if (type !== 'Door' && f.wallAt(globalPoint(a, xx, zz), y + v + 0.39)) continue
        const delta = tower || masonry ? 0.088 : 0.016
        const address = 'bay' + index + type
        b.part(address, 'timber', 0.116)
        l.part(address, 'glass', 0.129)
        if (h / levels < 1.77) continue
        opening(
          b,
          l,
          a,
          x,
          v + (type === 'Window' ? Math.max(0, h / levels - 2.12) * 0.37 : 0),
          z + delta,
          type,
          narrow ? 0.79 : tower ? 1.12 : span,
          random(a.seed + index * 7189),
        )
        if (type === 'Window' || type === 'Lantern' || (type === 'Door' && span > 1.4)) {
          const side = type === 'Door' ? 0.76 : 0
          const glow = new V(
            xx + side * Math.cos(t) + 0.41 * Math.sin(t),
            v + (type === 'Window' ? 1.02 : 1.36),
            zz - side * Math.sin(t) + 0.41 * Math.cos(t),
          )
          lights.push(glow)
        }
        if (type === 'Door' && !j) {
          b.part('stair' + index, 'stone', 0.018)
          // Re-sample both treads and supports along the slope, including the outer corners.
          const floor = (run: number, side = 0) =>
            f.height(
              globalPoint(
                a,
                xx + Math.sin(t) * run + Math.cos(t) * side,
                zz + Math.cos(t) * run - Math.sin(t) * side,
              ),
            )
          let steps = 1
          while (steps < 18 && steps * 0.235 < y - floor(0.34 + steps * 0.24)) steps++
          const rise = Math.max(0.08, y - floor(0.34 + steps * 0.24))
          for (let s = 0; s < steps; s++) {
            const run = 0.24 + s * 0.24,
              top = 0.04 - (rise * s) / steps
            treads.push(globalPoint(a, xx + Math.sin(t) * run, zz + Math.cos(t) * run))
            const bottom = Math.min(
              top - 0.15,
              floor(run + 0.18, -0.66) - y - 0.18,
              floor(run + 0.18, 0.66) - y - 0.18,
              floor(run) - y - 0.16,
            )
            b.box(
              x,
              (top + bottom) * 0.5,
              z + run - (s ? 0 : 0.105),
              1.29,
              top - bottom,
              s ? 0.252 : 0.49,
              s % 2 ? sand : '#c9ae8b',
            )
          }
        }
      }
    }
  }
  if (a.flat) {
    if (!tower) roof.box(0, h + 0.04, 0, w + e, 0.14, d + e, a.roof)
    for (let j = 0; j < sides; j++) {
      const t = (j * tau) / sides,
        L = j % 2 ? d : w
      if (tower) {
        roof.place(
          w * 0.5 * Math.sin(t),
          0,
          d * 0.5 * Math.cos(t),
          Math.atan2(d * Math.sin(t), w * Math.cos(t)),
        )
        roof.box(
          0,
          h + 0.13,
          0,
          Math.hypot(w * Math.cos(t), d * Math.sin(t)) * 0.128,
          j % 2 ? 0.29 : 0.72,
          0.33,
          a.wall,
        )
      } else {
        roof.place(0, 0, 0, t)
        const count = Math.ceil(L / 0.78)
        for (let k = 0; k < count; k++)
          roof.box(
            ((k + 0.5) * L) / count - L * 0.5,
            h + 0.25,
            (j % 2 ? w : d) / 2,
            (L / count) * 0.56,
            0.49,
            0.31,
            a.wall,
          )
      }
    }
  } else if (tower) {
    const rows = Math.ceil(p / 0.24)
    for (let j = 0; j < rows; j++) {
      const count = Math.max(9, Math.ceil((2 * Math.PI * (1 - j / rows) * (w + d) * 0.25) / 0.39))
      for (let k = 0; k < count; k++) {
        roof.part('slate' + j + ':' + k, 'tile', 0.12 + (0.155 * j) / rows)
        function v(i: number, n: number) {
          const t = ((k + i + (j % 2) * 0.5) * tau) / count,
            rate = (j + n) / rows,
            scale = (1 - rate) * (1 - rate * a.curve * 1.36) + (n ? 0 : 0.019)
          return new V(Math.sin(t) * (w / 2 + e) * scale, h + rate * p, Math.cos(t) * (d / 2 + e) * scale)
        }
        const A = v(0, 0),
          B = v(1, 0),
          C = v(1, 1),
          D = v(0, 1)
        roof.face(A, B, C, tone(a.roof, 0.78 + r() * 0.49), D)

        roof.face(
          A,
          B,
          B.clone()
            .multiplyScalar(0.89)
            .setY(B.y - 0.065),
          tone(a.roof, 0.52),
          A.clone()
            .multiplyScalar(0.89)
            .setY(A.y - 0.065),
        )
        roof.face(A, A.clone().setY(A.y - 0.061), B.clone().setY(B.y - 0.061), tone(a.roof, 0.55), B)
      }
    }
    roof.part('spire', 'timber', 0.075)
    const core = new T.CylinderGeometry(0.015, 1, p, sides, rows)
    const coords = core.attributes.position
    for (let i = 0; i < coords.count; i++) {
      const factor = 1 - (coords.getY(i) / p + 0.5) * a.curve * 1.36
      coords.setX(i, coords.getX(i) * factor)
      coords.setZ(i, coords.getZ(i) * factor)
    }
    roof.add(
      core,
      new V(0, h + p * 0.5, 0),
      new V((w / 2 + e) * 0.825, 1, (d / 2 + e) * 0.825),
      tone(a.roof, 0.55),
    )
    core.dispose()
    const apex = h + p
    roof.box(0, apex + 0.26, 0, 0.062, 1, 0.062, oak)
    roof.blob(0, apex + 0.77, 0, 0.092, 0.103, 0.092, '#f9ab3f')
    for (let i = 0; i < 15; i++) {
      const pt = (k: number, j: number) =>
        new V(
          k * 0.113,
          apex + 0.65 - j * 0.36 - 0.014 * k + 0.07 * Math.sin(k * 0.42),
          0.1 * Math.sin(k * 0.49),
        )
      cloth.face(pt(i, 0), pt(i, 1), pt(i + 1, 1), '#cf3929', pt(i + 1, 0))
    }
  } else {
    pitched(a, roof)
  }
  roof.part('chimney', 'stone', 0.19)
  roof.place()
  const [cx, cz] = [
    [-0.22 * w, -d * 0.18],
    [-0.22 * w, d * 0.19],
    [0.23 * w, -d * 0.17],
    [0.22 * w, d * 0.15],
  ].find(([x, z]) => !covered(x, z, h, 0.48)) ?? [0, 0]
  if (a.chimney && !tower && !covered(cx, cz, h, 0.48)) {
    const top =
      (a.flat
        ? h + 0.84
        : a.profile === 'Lean-to'
          ? Math.max(h + 1.2, topAt(a, cx, cz) + 1.14)
          : h + p + 0.66) +
      random(a.seed + 316)() * 0.215
    roof.box(cx, (h + top) * 0.5, cz, 0.5, top - h, 0.51, '#9a7356')
    for (let i = 0; i < (top - h) / 0.23; i++)
      for (const j of [-1, 1])
        roof.box(
          cx + j * 0.144,
          h + 0.23 * i,
          cz,
          0.28,
          0.219,
          0.555,
          tone(a.seed % 3 === 1 ? edge : sand, 0.66 + 0.38 * random(a.seed + i * 131 + j)()),
        )
    roof.box(cx, top, cz, 0.687, 0.168, 0.68, sand)
    if (a.seed % 3 === 2) {
      for (const dx of [-0.158, 0.158]) {
        roof.beam(new V(cx + dx, top + 0.04, cz), new V(cx + dx, top + 0.37, cz), 0.252, 0.252, edge, 10)
        roof.beam(
          new V(cx + dx, top + 0.31, cz),
          new V(cx + dx, top + 0.39, cz),
          0.282,
          0.282,
          '#905133',
          10,
        )
        roof.beam(
          new V(cx + dx, top + 0.39, cz),
          new V(cx + dx, top + 0.4, cz),
          0.194,
          0.194,
          '#462e27',
          10,
        )
      }
    } else {
      roof.box(cx, top + 0.166, cz, 0.39, 0.213, 0.394, edge)
      roof.box(cx, top + 0.256, cz, 0.438, 0.061, 0.448, tone(edge, 1.14))
      roof.box(cx, top + 0.29, cz, 0.33, 0.01, 0.33, '#462e27')
    }
    g.userData.smoke = new V(cx, top + (a.seed % 3 === 2 ? 0.41 : 0.32), cz)
  }
  for (const { v } of near) {
    const planes = hull(a, y, v, f.base(v).y)
    for (const batch of [b, roof, l, cloth]) {
      batch.part('cut:' + v.id, 'stone')
      trim(batch, planes)
    }
    if (!v.flat) {
      // The eaves cover a separate volume above the neighbouring wall.
      const over = hull(a, y, v, f.base(v).y, true)
      trim(roof, over)
    }
  }
  g.add(b.mesh(solid), roof.mesh(solid))
  if (l.xyz.length) g.add(l.mesh(glass))
  if (cloth.xyz.length) g.add(cloth.mesh(flag))
  if (!tower && !a.flat && a.profile !== 'Lean-to') {
    const mid = globalPoint(a, a.profile === 'Offset' ? -0.31 * (w / 2 + e) : 0, 0)
    if (!g.userData.smoke || Math.hypot(cx - (a.profile === 'Offset' ? -0.31 * (w / 2 + e) : 0), cz) > 0.82)
      g.userData.perches = [new V(mid.x, y + h + p + 0.37, mid.z)]
  }
  g.userData.treads = treads
  g.userData.lights = lights
  return g
}
