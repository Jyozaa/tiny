import { gallery } from './tower'
import { archCut, carve, inMouth } from './carve'
import { roofEnds, valleys, gutters, towerFlashing } from './docking'
import type { OpeningAnchor } from './grips'
import { dimensions, skin, courseBlocks, type Reveal } from './facade'
import { landing, conflict } from './crossing'
import { entrance, layout, boundFit, sillLift, type Fitting } from './context'
import { arcade as supports } from './arch'
import { bays as bayCount, floors } from './design'
import { hull, trim, adjacent, roofSeat } from './join'
import { pitched, topAt, ridge, bow, clay } from './roof'
import * as T from 'three'
import { Batch, V, tone } from './mesh'
import { angle, path, building, globalPoint, inside, local, random, tau, type Item } from './world'
import { Field } from './field'
import { flag, glass, solid } from './light'
import { blossom } from './flower'

const edge = '#a08262',
  shadow = '#544236',
  iron = '#4a3830'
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
  seed: number,
  lit: boolean,
  style: Fitting['style'] = 'Auto',
  sy = 1,
  size: ReturnType<typeof dimensions>,
) {
  const owner = b.parts.at(-1)!.id
  const rand = random(seed)
  rand() // dimensions consumes the first draw in version one
  const recess = a.kind === 'Tower' ? 0 : a.finish === 'Masonry' ? 0.219 : 0.144
  const oak = a.frames ?? a.timber ?? '#987459',
    sand = a.trim ?? '#d9c19f'
  if (type === 'Blank') return
  if (type === 'Lantern') {
    lantern(b, l, x, y + 1.15, z)
    return
  }
  if (type === 'Door') {
    const w = size.half,
      h = size.height,
      rise = size.rise / w
    const boards = a.door ?? (a.finish === 'Lime' || a.seed % 2 ? a.shutters : '#906446')
    b.box(x, y + h * 0.5, z - recess, w * 2, h, 0.13, shadow)
    for (let i = 0; i < 7; i++) {
      const u = ((i - 3) * w) / 3.5,
        v = h + rise * Math.sqrt(w * w - u * u)
      b.box(
        x + u,
        y + v / 2,
        z + 0.065 - recess,
        w * (0.258 + rand() * 0.02),
        v,
        0.075,
        tone(boards, 0.87 + rand() * 0.23),
      )
    }
    b.part(owner + ':arch', 'stone', 0.103)
    for (let i = 0; i < 11; i++) {
      const t = ((i + 0.5) * Math.PI) / 11
      b.stone(
        i,
        x + (w + 0.072) * Math.cos(t),
        y + h + (rise * w + 0.072) * Math.sin(t),
        z + 0.05,
        i === 5 ? 0.218 : 0.173,
        (w + 0.12) * 0.284 * Math.hypot(Math.sin(t), rise * Math.cos(t)),
        0.25,
        tone(sand, 0.76 + 0.24 * rand()),
        t,
      )
    }
    for (const j of [-1, 1]) {
      b.part(owner + ':jamb' + ':' + j, 'stone', 0.091)
      for (let i = 0; i < 4; i++)
        b.stone(
          i + j,
          x + j * (w + 0.072),
          y + ((i + 0.5) * h) / 4,
          z + 0.05,
          0.16,
          h / 4 - 0.006,
          0.24,
          tone(sand, 0.83 + 0.22 * rand()),
        )
      b.part(owner + ':hinge' + ':' + j, 'timber', 0.135)
      const hinge = y + 0.61 + j * 0.37
      b.box(x - w * 0.64, hinge, z + 0.116 - recess, w * 0.67, 0.043, 0.035, iron)
      b.box(x - w * 0.32, hinge, z + 0.116 - recess, 0.062, 0.062, 0.035, iron, Math.PI / 4)
      b.box(x - w * 0.91, hinge, z + 0.122 - recess, 0.053, 0.122, 0.061, iron)
    }
    // A wedge-shaped hood shields the threshold on roomy walls.
    if (span > 1.39 && a.h / floors(a) > 2.14 * sy && a.kind !== 'Tower') {
      for (const side of [-1, 1]) {
        const u = x + side * 0.54
        b.beam(new V(u, y + 1.39, z + 0.05), new V(u, y + 1.72, z + 0.48), 0.072, 0.078, oak, 5)
        b.box(u, y + 1.74, z + 0.308, 0.084, 0.083, 0.66, oak)
      }
      b.box(x, y + 1.838, z + 0.264, 1.29, 0.097, 0.75, oak, 0, 0.26)
      b.part(owner + ':hood', 'tile', 0.181)
      for (let row = 0; row < 3; row++)
        for (let k = -3; k <= 3; k++)
          b.box(
            x + k * 0.185,
            y + 1.916 - row * 0.066 + 0.066,
            z + 0.29 + (row - 1) * 0.244,
            0.182,
            0.071,
            0.293,
            tone(a.roof, 0.69 + rand() * 0.42),
            0,
            0.19,
          )
    }
    b.part(owner + ':latch', 'timber', 0.166)
    const knob = x + w * 0.58
    b.box(knob, y + 0.72, z + 0.109 - recess, 0.091, 0.14, 0.038, iron, 0.07)
    b.blob(knob, y + 0.76, z + 0.147 - recess, 0.039, 0.04, 0.043, '#c19862')
    for (let k = 0; k < 8; k++) {
      const ring = (n: number) =>
        new V(
          knob + 0.05 * Math.sin((n * Math.PI) / 4),
          y + 0.704 + 0.055 * Math.cos((n * Math.PI) / 4),
          z + 0.169 - recess,
        )
      b.beam(ring(k), ring(k + 1), 0.015, 0.016, '#98744d')
    }
    if (span > 1.54) lantern(b, l, x + w + 0.29, y + 1.42, z + 0.09)
    return
  }
  // Choose a family of casements per house. Narrow reveals lose their shutters first.
  const stone = a.finish === 'Masonry' || a.kind === 'Tower'
  const w = size.half * 2,
    h = size.height
  const v = y + 1.034
  const surround = a.frames ?? (stone ? sand : oak)
  const sill = v - h / 2 - 0.078
  // Consume the same choice even when the shutters are temporarily
  // folded away, so clearance cannot reroll the sill or its planting.
  const shutters = !stone && rand() > 0.13 && span > w + 0.584
  // Shadowed reveal, projecting drip edge, and separate sill brackets.
  b.box(x, v + h / 2 + 0.094, z + 0.089, w + 0.287, 0.062, 0.239, tone(surround, 1.13))
  for (const side of [-1, 1])
    b.box(x + side * w * 0.4, sill - 0.071, z + 0.077, 0.076, 0.138, 0.159, tone(surround, 0.81))
  b.box(x, v, z - recess, w + 0.131, h + 0.13, 0.067, shadow)
  l.box(x, v, z + 0.039 - recess, w, h, 0.023, lit ? '#596568' : '#343844')
  for (const j of [-1, 1]) {
    b.box(x + j * (w / 2 + 0.029), v, z + 0.065, stone ? 0.118 : 0.082, h + 0.06, 0.168, surround)
    b.box(
      x,
      v + j * (h / 2 + 0.047),
      z + 0.07,
      w + 0.22,
      0.085,
      j < 0 ? 0.242 : 0.16,
      surround,
      (rand() - 0.5) * 0.023,
    )
    if (shutters) {
      const u = x + j * (w / 2 + 0.206)
      for (const k of [-1, 1]) {
        b.box(
          u + k * 0.055,
          v,
          z + 0.06 - j * k * 0.013,
          0.103,
          h + 0.043,
          0.043,
          tone(a.shutters, k > 0 ? 0.93 : 1),
          0,
          0,
          j * 0.24,
        )
        b.box(u, v + k * h * 0.32, z + 0.092, 0.23, 0.043, 0.035, tone(a.shutters, 0.74), 0, 0, j * 0.24)
      }
    }
  }
  if (recess) {
    // Rebate the fixed casement into the reveal. The shutter hinges and
    // drip edge stay on the exterior face.
    for (const j of [-1, 1]) {
      b.box(
        x + j * (w / 2 - 0.013),
        v,
        z - recess * 0.5 + 0.022,
        0.042,
        h + 0.026,
        recess + 0.068,
        tone(oak, 0.75),
      )
      b.box(x, v + j * (h / 2 - 0.011), z - recess * 0.5 + 0.022, w, 0.045, recess + 0.068, tone(oak, 0.88))
    }
  }
  if (stone && span > 1) {
    // Shallow relieving arch with a keyed crown above the lintel.
    for (let k = -3; k <= 3; k++) {
      const t = k * 0.165
      b.stone(
        a.seed + k,
        x + 0.54 * Math.sin(t),
        v + h / 2 + 0.16 + 0.54 * (Math.cos(t) - 1),
        z + 0.074,
        0.088,
        k ? 0.095 : 0.144,
        0.159,
        tone(sand, k ? 0.94 : 1.09),
        -t,
      )
    }
  }
  if (style === 'Lattice' || (style === 'Auto' && (stone || a.seed % 3 === 2))) {
    // Clip the lead cames at the inside of the reveal.
    for (const sign of [-1, 1])
      for (let i = -3; i <= 3; i++) {
        const offset = 0.241 * i
        const lo = Math.max(-w / 2, (-h / 2 - offset) / 1.41),
          hi = Math.min(w / 2, (h / 2 - offset) / 1.41)
        if (hi <= lo) continue
        const point = (u: number, d: number) =>
          new V(x + sign * u, v + offset + 1.41 * u + d, z + 0.058 - recess)
        b.face(point(lo, -0.014), point(hi, -0.014), point(hi, 0.014), '#594c43', point(lo, 0.014))
      }
  } else {
    b.box(x, v, z + 0.065 - recess, 0.029, h, 0.056, oak)
    b.box(x, v + 0.062, z + 0.066 - recess, w, 0.032, 0.055, oak)
  }
  if (!stone && span > 1.18 && rand() > 0.63) {
    b.part('box:' + b.parts.at(-1)!.id, 'timber', 0.185)
    b.box(x, sill - 0.057, z + 0.214, w + 0.136, 0.132, 0.183, edge)
    b.box(x, sill, z + 0.214, w + 0.171, 0.043, 0.204, oak)
    for (let i = 0; i < 7; i++) {
      const u = x + (i - 3) * w * 0.17
      b.blob(
        u,
        sill + 0.047,
        z + 0.267,
        0.084,
        0.049 + rand() * 0.07,
        0.11,
        i % 2 ? '#567141' : '#76894c',
        true,
      )
      if (i % 3)
        blossom(b, u, sill + 0.096 + rand() * 0.078, z + 0.32, 0.073, i % 2 ? '#fff4d8' : '#e18773')
    }
  }
}

// Wall-trained honeysuckle follows a continuous stem, rooted at the sampled soil.
function climber(b: Batch, x: number, y: number, z: number, height: number, seed: number) {
  const r = random(seed)
  const n = Math.ceil(height / 0.086)
  const stem = (i: number) =>
    new V(
      x + 0.088 * Math.sin(i * 0.41) + 0.07 * Math.sin(i * 0.21),
      y + (height * i) / n,
      z + 0.025 * Math.sin(i * 0.74),
    )
  for (let i = 1; i <= n; i++) {
    const p = stem(i)
    b.beam(stem(i - 1), p, 0.021, 0.016, '#706439', 4)
    if (r() < 0.12) continue
    const side = i % 2 ? 1 : -1
    const group = 0.6 + 0.45 * Math.cos(i * 0.45 + seed)
    const end = p.clone().add(new V(side * (0.081 + 0.176 * group), 0.11 * r(), 0.04 + 0.054 * r()))
    b.beam(p, end, 0.013, 0.008, '#797440', 4)
    for (let j = 0; j < 3; j++) {
      const root = p.clone().lerp(end, 0.34 + j * 0.33)
      const len = (0.083 + 0.113 * r()) * (1 - 0.49 * (i / n) ** 5)
      const t = (j - 1) * 0.94 + r() * 0.48 - 0.53
      const axis = new V(side * Math.cos(t), Math.sin(t), 0.22).multiplyScalar(len)
      const tip = root.clone().add(axis)
      tip.y -= 0.043
      const rib = root.clone().addScaledVector(axis, 0.48)
      rib.z += 0.034
      const c = tone(i % 4 ? '#627d44' : '#95a657', 0.71 + 0.44 * r())
      for (const sign of [-1, 1]) {
        const edge = new V(-axis.y, axis.x, 0.034 * (r() - 0.5)).multiplyScalar(sign * 0.42)
        const ear = root.clone().addScaledVector(axis, 0.16).add(edge)
        const elbow = ear.clone().addScaledVector(axis, 0.37)
        b.face(root, ear, elbow, c, rib)
        b.face(rib, elbow, tip, tone(c, 1.138))
      }
    }
    if (i > 5 && group > 0.72 && r() < 0.28) blossom(b, end.x, end.y, end.z + 0.073, 0.078, '#ffebc3')
  }
}

export function architecture(a: Item, f: Field, auto = entrance(a, f)) {
  const oak = a.timber ?? '#987459',
    sand = a.trim ?? '#d9c19f'
  const openings = new Map<number, OpeningAnchor>()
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
    .map((v) => ({ v, base: f.base(v).y, top: f.base(v).y + v.h + (v.flat ? 0 : v.pitch) }))
  const cut = archCut(a)
  const ends = roofEnds(a, y, near)
  const connection = ends.start ?? ends.end
  if (connection) g.userData.join = connection.cross ? 'Roof valley' : 'Shared ridge'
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
  // Even a duplicated building with the same seed gets a distinct plane.
  const rank = near.filter(({ v }) => v.seed === a.seed && v.id < a.id).length
  const offset = (a.seed % 109) * 0.00009 + rank * 0.0014
  // A small stable course offset prevents coplanar joins along aligned wings.
  const coreTop = h + offset
  b.part('envelope', masonry ? 'stone' : 'lime')
  roof.part('parapet', 'stone', 0.14)
  const arcade = !tower && a.lift >= 1.8
  const bottom = arcade ? 0.05 : depth
  const ruin = !tower && a.form === 'Ruin' && a.flat
  const terrace = !tower && a.form === 'Terrace' && a.flat
  const open = !tower && (a.form === 'Terrace' || a.form === 'Porch')
  const inset = Math.min(0.221, w * 0.24, d * 0.24)
  if (ruin) {
    // Broken courses step down toward the entrance. Individual blocks
    // carry through the full wall thickness so both faces remain visible.
    for (let side = 0; side < 4; side++) {
      const t = (side * Math.PI) / 2
      const span = (side % 2 ? d : w) - (side % 2 ? 0.68 : 0)
      const z = (side % 2 ? w : d) * 0.5 - 0.17
      const count = Math.ceil(span / 0.59)
      b.place(0, 0, 0, t)
      for (let j = -Math.ceil(depth / 0.28); j < Math.ceil(h / 0.28); j++) {
        b.part('remnant' + side + ':' + j, 'stone', 0.04)
        for (let k = 0; k < count + Math.abs(j % 2); k++) {
          const left = Math.max(0, k - Math.abs(j % 2) * 0.5),
            right = Math.min(count, left + (k === 0 && j % 2 ? 0.5 : 1))
          const x = ((left + right) / (2 * count) - 0.5) * span
          const top = h * (0.62 + 0.34 * Math.cos(a.seed + side * 2 + x * 1.4) + 0.18 * r())
          if (j * 0.28 >= top || (!side && Math.abs(x) < 0.76)) continue
          b.stone(
            a.seed + j * 17 + k,
            x,
            0.28 * j + 0.135,
            z,
            (span * (right - left)) / count - 0.012,
            0.274,
            0.331,
            tone(a.wall, 0.76 + r() * 0.27),
            (r() - 0.5) * 0.032,
          )
        }
      }
    }
  } else if (open) {
    b.part('deck', 'timber')
    if (!terrace) b.box(0, -0.074, 0, w, 0.15, d, oak)
    for (const sign of [-1, 1])
      for (const end of [-1, 1]) {
        const x = sign * (w / 2 - 0.1),
          z = end * (d / 2 - 0.1)
        const high = a.flat ? h + 0.05 : h
        b.box(x, (high - depth) / 2, z, 0.174, high + depth, 0.174, oak)
        b.box(x, 0.04, z, 0.261, 0.28, 0.261, sand)
        if (end === 1) b.box(x, h - 0.086, 0, 0.174, 0.176, d, oak)
        if (sign === 1) b.box(0, h - 0.086, z, w, 0.176, 0.174, oak)
        if (a.form === 'Porch')
          b.beam(new V(x, h - 0.57, z), new V(x - sign * 0.54, h - 0.075, z), 0.069, 0.064, oak, 5)
      }
  } else if (!tower) {
    b.box(0, (coreTop - bottom) / 2, 0, w - 2 * inset, coreTop + bottom, d - 2 * inset, shadow)
    b.part('plinth', 'stone')
    b.box(0, -bottom / 2 - 0.004, 0, w - 0.04, bottom, d - 0.04, '#998877')
    b.box(0, h - 0.045, 0, w - 0.02, 0.09, d - 0.02, a.wall)
  }
  if (arcade && !open && !ruin) supports(b, w, d, depth, sand)
  if (tower) {
    const body = new T.CylinderGeometry(0.5, 0.5, h + depth, sides)
    b.add(body, new V(0, (h - depth) / 2, 0), new V(w, 1, d), tone(a.wall, masonry ? 0.838 : 1))
    body.dispose()
  }
  for (let i = 0; i < sides && !open && !ruin; i++) {
    b.part('side' + i, 'stone')
    const t = (i * tau) / sides
    const width = tower ? (Math.hypot(w * Math.cos(t), d * Math.sin(t)) * Math.PI) / sides : i % 2 ? d : w
    const z = tower ? 0 : (i % 2 ? w : d) * 0.5 + offset
    if (tower) {
      const n = Math.atan2(Math.sin(t) * d, Math.cos(t) * w)
      for (const m of [b, l]) m.place(w * 0.5 * Math.sin(t), 0, d * 0.5 * Math.cos(t), n)
    } else for (const m of [b, l]) m.place(0, 0, 0, t)
    // A jettied upper storey sits on projecting joist ends, below the rake.
    const jetty =
      !tower &&
      !masonry &&
      !(cut && !cut.across) &&
      a.finish === 'Timber' &&
      levels > 1 &&
      !(i % 2) &&
      !a.flat &&
      a.profile !== 'Lean-to' &&
      a.profile !== 'Hip'
        ? Math.min(0.27, a.eaves * 0.78)
        : 0
    const split = h / levels
    const bays = bayCount(a, i)
    const rowsOfLights = Array.from({ length: levels }, (_, j) => layout(a, tower ? i / 7 : i, j, auto))
    const moved = rowsOfLights
      .flat()
      .filter(
        (o) =>
          o.kind !== 'Blank' &&
          (a.fittings?.[o.id]?.along !== undefined || Math.abs(o.x - o.anchor) > 0.01),
      )
    const clear = (x: number, pad: number) => moved.every((o) => Math.abs(o.x - x) > o.half + pad)
    const holes: Reveal[] = []
    const storeys: Reveal[][] = Array.from({ length: levels }, () => [])
    if (tower) {
      const rows = Math.ceil(((masonry ? h : 0.38) + bottom) / 0.305)
      const average = ((masonry ? h : 0.38) + bottom) / rows
      const course = (j: number) =>
        average * (j + (j > 0 && j < rows ? 0.25 * Math.sin(a.seed + 4.55 * j) : 0)) - bottom
      for (let j = 0; j < rows; j++) {
        const row = course(j + 1) - course(j),
          v = course(j) + row * 0.5
        b.part('stone' + i + ':' + j, 'stone', 0.09 * (j / rows))
        const r = random(a.seed + i * 9123 + j * 235)
        // Vary the arc lengths while sharing both endpoints across each joint.
        const seam = (k: number) =>
          (tau / sides) * (k + (j % 2) * 0.5 + 0.145 * Math.sin(a.seed + j * 3.7 + (tau * k * 9) / sides))
        const u = (seam(i) + seam(i + 1)) / 2
        const chord = Math.hypot(w * Math.cos(u), d * Math.sin(u)) * Math.sin((seam(i + 1) - seam(i)) / 2)
        b.place(
          w * 0.5 * Math.sin(u),
          0,
          d * 0.5 * Math.cos(u),
          Math.atan2(Math.sin(u) * d, Math.cos(u) * w),
        )
        b.stone(
          i * 11 + j * 7 + a.seed,
          0,
          v,
          0,
          chord * 0.989,
          row - 0.006 - r() * 0.004,
          (v < 0.38 ? 0.19 : 0.114) + r() * 0.047,
          tone(a.wall, (0.768 + r() * 0.315) * (j === 0 ? 0.78 : 1)),
          (r() - 0.5) * 0.014,
        )
      }
    }
    b.part('frame' + i, tower ? 'stone' : 'timber', 0.095)
    if (tower) {
      b.place(w * 0.5 * Math.sin(t), 0, d * 0.5 * Math.cos(t), Math.atan2(Math.sin(t) * d, Math.cos(t) * w))
      b.box(0, h - 0.09, 0, width * 1.116, 0.157, 0.308, sand)
      b.box(0, h - 0.49, 0, width * 1.082, 0.069, 0.184, tone(sand, 0.83))
      if (i % (a.flat ? 2 : 4) === 0)
        b.stone(i, 0, h - 0.294, 0.052, width * 0.58, 0.302, 0.218, tone(sand, 0.93))
    } else {
      if (jetty) {
        b.part('jetty' + i, 'lime', 0.083)
        for (const sign of [-1, 1])
          b.box(
            sign * (width / 2 - 0.034),
            (split + h) / 2,
            z + jetty / 2,
            0.068,
            h - split,
            jetty + 0.014,
            a.wall,
          )
        b.box(0, h - 0.036, z + jetty / 2, width, 0.072, jetty + 0.024, a.wall)
        b.part('joists' + i, 'timber', 0.077)
        b.box(0, split - 0.086, z + jetty, width + 0.15, 0.167, 0.169, tone(oak, 0.87))
        b.box(0, split + 0.026, z + jetty + 0.022, width + 0.21, 0.047, 0.193, tone(oak, 1.21))
        for (let j = 0; j <= bayCount(a, i); j++) {
          const x = (j / bayCount(a, i) - 0.5) * (width - 0.17)
          if (clear(x, 0.1)) {
            b.box(x, split - 0.15, z + jetty * 0.5, 0.16, 0.17, jetty + 0.36, oak)
            b.beam(new V(x, split - 0.57, z), new V(x, split - 0.18, z + jetty + 0.05), 0.12, 0.13, oak, 6)
          }
          if (clear(x, 0.14)) b.box(x, (split + h) / 2, z + jetty, 0.13, h - split, 0.13, oak)
        }
        if (!moved.some((o) => o.id % 10 === 1)) {
          b.box(0, split + 0.321, z + jetty, width, 0.078, 0.148, tone(oak, 1.12))
          const n = bays * 2
          for (let j = 0; j < n; j++) {
            const x0 = (j / n - 0.5) * (width - 0.16),
              x1 = ((j + 1) / n - 0.5) * (width - 0.16)
            b.beam(
              new V(x0, split + (j % 2 ? 0.31 : 0.04), z + jetty + 0.018),
              new V(x1, split + (j % 2 ? 0.04 : 0.31), z + jetty + 0.018),
              0.059,
              0.08,
              tone(oak, 1.08),
            )
          }
        }
      }
      // Return alternating long and short limestone quoins around a
      // corner. The upper timber storey rests on the masonry below.
      b.part('quoins' + i, 'stone', 0.06)
      for (const sign of [-1, 1]) {
        const cap = a.finish === 'Timber' && levels > 1 ? split - 0.09 : h - 0.09
        const rows = Math.max(1, Math.round(cap / 0.29))
        const corner = (i + (sign < 0 ? 1 : 0)) % 4
        const weather = random(a.seed + corner * 3041)
        for (let j = 0; j < rows; j++) {
          const len = (j + i) % 2 ? 0.254 : 0.394
          const length = len + 0.078 * weather()
          const shade = tone(sand, 0.77 + 0.31 * weather())
          if (!clear((sign * width) / 2, length - 0.12)) continue
          const rise = cap / rows
          b.stone(
            a.seed + j * 3 + corner,
            sign * (width / 2 - length / 2 + 0.048),
            (j + 0.5) * rise,
            z - 0.031,
            length,
            rise - 0.011,
            0.164,
            shade,
            (weather() - 0.5) * 0.031,
          )
        }
      }
      b.part('plates' + i, 'timber', 0.09)
      for (let j = 1; j <= levels; j++)
        if (j === levels || a.finish === 'Timber')
          b.box(0, (h * j) / levels - 0.063, z + jetty, width + 0.11, 0.106, 0.143, masonry ? sand : oak)
      if (a.finish === 'Timber' && levels > 1) {
        b.part('sole' + i, 'timber', 0.06)
        let left = -width / 2
        for (const door of rowsOfLights[0].filter((o) => o.kind === 'Door').sort((a, b) => a.x - b.x)) {
          const right = door.x - door.half + 0.082
          if (right > left) b.box((left + right) / 2, 0.398, z + 0.017, right - left, 0.091, 0.165, oak)
          left = door.x + door.half - 0.082
        }
        if (width / 2 > left)
          b.box((left + width / 2) / 2, 0.398, z + 0.017, width / 2 - left, 0.091, 0.165, oak)
      }
      if (!a.flat) {
        const high = (x: number) =>
          topAt(a, x * Math.cos(t) + z * Math.sin(t), z * Math.cos(t) - x * Math.sin(t))
        if (i % 2 || a.profile === 'Hip') {
          b.part('cornice' + i, masonry ? 'stone' : 'lime', 0.08)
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
          if (a.profile !== 'Hip' && high(0) > h + 0.48 && a.finish === 'Timber') {
            b.part('stud' + i, 'timber', 0.1)
            const n = Math.ceil(width / 1.5)
            for (let j = 0; j <= n; j++) {
              const x = (width - 0.1) * (j / n - 0.5),
                l = high(x) - h
              b.box(x, h + l / 2, z, 0.086, l, 0.104, oak)
            }
            b.box(0, high(0) - 0.06, z, width, 0.095, 0.119, oak)
          }
        } else if ((i === 0 ? ends.end : ends.start)?.cross !== false) {
          b.part('infill' + i, masonry ? 'stone' : 'lime', 0.115)
          for (const m of [b, l]) m.place(jetty * Math.sin(t), 0, jetty * Math.cos(t), t)
          b.box(0, h - 0.028, z, width + 0.035, 0.11, 0.112, tone(oak, 0.8))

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
            l.beam(new V(0, center, z), new V(0, center, z + 0.085), 0.565, 0.565, '#4a6268', 18)
            for (let j = 0; j < 16; j++) {
              const t = ((j + 0.5) * tau) / 16
              b.box(
                Math.cos(t) * 0.27,
                center + Math.sin(t) * 0.27,
                z + 0.086,
                0.082,
                0.112,
                0.108,
                edge,
                t,
              )
            }
            for (const t of [0, Math.PI / 2]) b.box(0, center, z + 0.096, 0.494, 0.031, 0.046, oak, t)
            lights.push(new V(0, center, z + 0.36))
          }
          if (a.finish === 'Timber' && p > 0.67 && a.profile !== 'Lean-to')
            for (let k = -2; k <= 2; k++) {
              if ((roundel && !k) || (Math.abs(k) === 2 && width < 5.9)) continue
              const x = k * width * 0.155,
                H = high(x) - h
              b.box(x, h + H * 0.5, z + 0.021, 0.082, H, 0.104, oak)
              if (k !== 0 && (!roundel || Math.abs(k) === 2))
                b.beam(
                  new V(x, h, z + 0.017),
                  new V(Math.abs(k) === 1 ? 0 : x * 0.5, h + H * 0.68, z + 0.017),
                  0.072,
                  0.084,
                  oak,
                )
            }
        }
      }
    }
    if (!tower) for (const m of [b, l]) m.place(0, 0, 0, t)
    if (tower && i % 7) continue
    const span = width / bays
    if (
      !tower &&
      !arcade &&
      !a.passage &&
      clear(width / 2, 0.39) &&
      span > 1.26 &&
      (a.seed + i) % 3 !== 0
    ) {
      const x = width * 0.5 - 0.111
      const xx = x * Math.cos(t) + z * Math.sin(t),
        zz = z * Math.cos(t) - x * Math.sin(t)
      const pt = globalPoint(a, xx + 0.2 * Math.sin(t), zz + 0.2 * Math.cos(t))
      const soil = f.at(pt.x, pt.z)
      const height = Math.min(jetty ? split - 0.19 : h - 0.23, 1.91 + random(a.seed + i * 59)() * 1.71)
      if (
        soil.water <= soil.y &&
        soil.y > y - 0.56 &&
        !covered(xx, zz, 0.09, 0.44) &&
        !covered(xx, zz, height, 0.44) &&
        !f.wallAt(pt, soil.y + 0.12)
      ) {
        b.part('vine' + i, 'timber', 0.211)
        climber(b, x, soil.y - y - 0.03, z + 0.102, height + y - soil.y, a.seed + i)
        climber(b, x - 0.098, soil.y - y - 0.03, z + 0.129, (height + y - soil.y) * 0.57, a.seed + i + 47)
      }
    }
    const owners = Math.max(bays, ...rowsOfLights.map((row) => row.length))
    for (let k = 0; k < owners; k++) {
      const x = -width / 2 + (k + 0.5) * span
      b.part('brace' + i + ':' + k, 'timber', 0.09)
      if (
        a.finish === 'Timber' &&
        (levels > 1 || width > 5.5) &&
        k &&
        k < bays &&
        !tower &&
        clear(x - span * 0.5, 0.21)
      ) {
        const grain = random(a.seed + i * 907 + k * 23)
        const post = x - span * 0.5
        if (span > 1.4)
          for (let j = 1; j <= levels; j++) {
            const top = (j * h) / levels
            if (jetty && j === 1) continue
            const over = j === levels ? Math.min(a.eaves, 0.24) : 0.16
            if (over < 0.09) continue
            b.box(post, top - 0.079, z + over * 0.54, 0.133, 0.139, over + 0.144, oak)
            b.beam(
              new V(post, top - 0.38, z + 0.044),
              new V(post, top - 0.123, z + over),
              0.066,
              0.051,
              tone(oak, 0.91),
              5,
            )
          }
        if (!jetty)
          b.box(
            x - span * 0.5,
            h * 0.5,
            z + 0.016,
            0.078 + grain() * 0.014,
            h,
            0.094,
            tone(oak, 0.9 + grain() * 0.17),
          )
        for (let j = 1; j <= levels; j++) {
          if ((jetty && j === 1) || split < 2.17 || span < 1.32) continue
          const top = split * j - 0.072
          const face = z + (j > 1 ? jetty : 0) + 0.022
          // Curved knees run from the post into the plate, outside
          // the head of the adjacent casement.
          for (const sign of [-1, 1]) {
            const reach = Math.min(span * 0.37, 0.76)
            const at = (u: number) =>
              new V(post + sign * reach * (1 - Math.cos(u)), top - reach * (1 - Math.sin(u)), face)
            const shade = tone(oak, 0.89 + grain() * 0.22)
            for (let k = 0; k < 4; k++) {
              const a = at((k * Math.PI) / 8),
                c = at(((k + 1) * Math.PI) / 8)
              b.beam(a, c, 0.09, 0.106, shade)
            }
          }
          b.box(post, top - 0.55, face + 0.051, 0.036, 0.036, 0.018, tone(oak, 0.44))
        }
      }
      for (let j = 0; j < levels; j++) {
        const v = (j * h) / levels
        const fixture = rowsOfLights[j][k]
        if (!fixture || fixture.kind === 'Blank') continue
        const x = tower ? 0 : fixture.x,
          span = tower ? width : fixture.span
        const z = (tower ? 0 : (i % 2 ? w : d) * 0.5 + offset) + (j ? jetty : 0)
        const xx = x * Math.cos(t) + (tower ? w * 0.5 : z) * Math.sin(t),
          zz = (tower ? d * 0.5 : z) * Math.cos(t) - x * Math.sin(t)
        // Test jambs and projecting shutters, not only the centre of a bay.
        if (cut && v < cut.crown + 0.18 && inMouth(cut, i, x, fixture.half + 0.29)) continue
        const jambBlocked = (width: number) =>
          [-1, 0, 1].some((side) =>
            covered(xx + side * width * Math.cos(t), zz - side * width * Math.sin(t), v + 0.32, 0.09),
          )
        const narrow = near.length > 0 && jambBlocked(0.57)
        if (narrow && jambBlocked(0.29)) continue
        const index = fixture.id
        let type = fixture.kind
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
              return (
                soil.water > soil.y ||
                covered(X, Z, 0, 0.61) ||
                f
                  .near(pt.x, pt.z, 1)
                  .some(
                    (o) =>
                      ['Tree', 'Blossom', 'Rock', 'Rose'].includes(o.kind) &&
                      Math.hypot(o.x - pt.x, o.z - pt.z) <
                        0.62 + o.w * (o.kind === 'Rock' || o.kind === 'Rose' ? 0.43 : 0.102),
                  )
              )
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
        const lit = Math.abs((a.seed + index * 17) % 7) > 1
        const fit = a.fittings?.[index]
        const adjusted =
          fit &&
          boundFit(
            tower ? fit : { ...fit, x: 0 },
            narrow ? 0.79 : tower ? 1.12 : fit.along !== undefined ? Math.max(span, 2) : width / bays,
            h / levels,
            type === 'Door',
          )
        const sillOffset = type === 'Window' ? sillLift(h / levels) : 0
        const left = b.xyz.length,
          pane = l.xyz.length
        const openingSpan = narrow ? 0.79 : tower ? 1.12 : span
        // Clearance controls shutters, hoods and planters. Keep the pane
        // and door leaf independent of that clearance while dragging.
        const aperture = fit?.along !== undefined && !tower && !narrow ? 1.55 : openingSpan
        const dims = dimensions(a, type === 'Door', aperture, a.seed + index * 7189, fit?.style)
        if (!tower && (type === 'Window' || type === 'Door')) {
          const door = type === 'Door'
          const sy = adjusted?.height ?? 1,
            sx = adjusted?.width ?? 1
          const center = v + sillOffset + (adjusted?.y ?? 0) + (door ? 0 : 1.034)
          const cut = {
            x: x + (adjusted?.x ?? 0),
            half: dims.half * sx,
            bottom: door ? v : center - (dims.height * sy) / 2,
            spring: center + dims.height * sy * (door ? 1 : 0.5),
            rise: dims.rise * sy,
          }
          const top = cut.spring + cut.rise
          const pivot = door ? cut.bottom : center
          const at = (u: number, v: number) => new V(u, v, z + delta + 0.084).applyMatrix4(b.frame)
          openings.set(index, {
            center: at(cut.x, pivot),
            widthOrigin: at(cut.x, (top + cut.bottom) / 2),
            width: at(cut.x + cut.half, (top + cut.bottom) / 2),
            height: at(cut.x, top),
          })
          holes.push(cut)
          storeys[j].push(cut)
        }
        opening(
          b,
          l,
          a,
          x,
          v + sillOffset,
          z + delta,
          type,
          openingSpan,
          a.seed + index * 7189,
          lit,
          fit?.style,
          adjusted?.height,
          dims,
        )
        if (adjusted) {
          // Transform the whole local assembly, including the sill, glass,
          // planter and hinges. The door threshold stays on the landing.
          const u = adjusted
          const anchor = type === 'Door' ? v : v + 1.034 + sillOffset
          for (const m of [b, l]) {
            const inv = m.frame.clone().invert()
            const pt = new V()
            for (let at = m === b ? left : pane; at < m.xyz.length; at += 3) {
              pt.fromArray(m.xyz, at).applyMatrix4(inv)
              pt.x = x + u.x + (pt.x - x) * u.width
              pt.y = anchor + u.y + (pt.y - anchor) * u.height
              pt.applyMatrix4(m.frame).toArray(m.xyz, at)
            }
          }
        }
        if ((type === 'Window' && lit) || type === 'Lantern' || (type === 'Door' && span > 1.54)) {
          const side = type === 'Door' ? 0.72 * (adjusted?.width ?? 1) : (adjusted?.x ?? 0)
          const glow = new V(
            xx + side * Math.cos(t) + 0.41 * Math.sin(t),
            v +
              sillOffset +
              (adjusted?.y ?? 0) +
              (type === 'Window' ? 1.02 : type === 'Door' ? 1.36 * (adjusted?.height ?? 1) : 1.15),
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
          while (steps < 23 && steps * 0.235 < y - floor(0.34 + steps * 0.24)) steps++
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
    if (!tower) {
      const mortar = masonry ? tone(a.wall, 0.63) : a.wall
      for (let level = 0; level < levels; level++) {
        b.part('skin' + i + ':' + level, masonry ? 'stone' : 'lime', 0.06)
        skin(
          b,
          storeys[level],
          width + 2 * offset,
          level ? split * level : -bottom,
          split * (level + 1),
          z + (level ? jetty : 0),
          mortar,
          inset,
        )
      }
      // Small patches of exposed brick, staggered and kept clear of
      // jambs and the stone courses. The same chips return after undo.
      if (!masonry && (a.wear ?? 0.52) > 0) {
        const age = a.wear ?? 0.52
        const rng = random(a.seed + 291 * i)
        for (let patch = 0; patch < Math.ceil(width / 2.9); patch++) {
          const mid = (rng() - 0.5) * (width - 0.71)
          b.part('brick:' + i + ':' + patch, 'stone', 0.064)
          for (let row = 0; row < 4; row++) {
            for (let j = -2; j <= 2; j++) {
              const x = mid + 0.245 * (j + 0.5 * (row % 2))
              const v = 0.46 + row * 0.126
              const exposed = age * 2.92 - 0.68 * row - 0.76 * Math.abs(j)
              const tint = rng(),
                crack = rng()
              if (
                crack > exposed ||
                Math.abs(x) > width / 2 - 0.29 ||
                holes.some((o) => Math.abs(o.x - x) < o.half + 0.17 && o.bottom < v + 0.14)
              )
                continue
              b.stone(
                a.seed + j + row * 14,
                x,
                v,
                z + 0.008,
                0.215 + 0.026 * tint,
                0.114,
                0.055 + 0.024 * crack,
                tone(sand, 0.82 + 0.2 * crack).lerp(new T.Color('#b46c43'), 0.21 + 0.46 * tint),
                0.065 * (crack - 0.5),
              )
            }
          }
        }
      }
      holes.sort((a, b) => a.x - b.x)
      const high = masonry ? h : 0.38
      // Grow the footing down from a fixed datum so terrain changes
      // do not shuffle the exposed courses above it.
      const course = (j: number) => j * 0.262 + 0.037 * Math.sin(a.seed + 4.55 * j)
      for (let j = -Math.ceil((bottom + 0.04) / 0.262); j < Math.ceil((high + 0.04) / 0.262); j++) {
        const low = Math.max(-bottom, course(j)),
          top = Math.min(high, course(j + 1))
        const v = (low + top) / 2,
          row = top - low
        if (row < 0.042) continue
        b.part('stone' + i + ':' + j, 'stone', 0.09 * Math.max(0, v / high))
        for (const block of courseBlocks(width, a.seed + i * 131, j, low, top, holes)) {
          const along = (block.left + block.right) / 2
          const bw = block.right - block.left
          if (v < -0.12 && !arcade) {
            const point = globalPoint(
              a,
              along * Math.cos(t) + z * Math.sin(t),
              z * Math.cos(t) - along * Math.sin(t),
            )
            if (top < f.height(point) - y - 0.11) continue
          }
          const key = a.seed + i * 131 + j * 41 + block.key * 17
          const stone = random(Math.imul(key, 2654435761))
          const damp = v < 0.25 ? 0.16 : 0
          b.stone(
            key,
            along,
            v,
            z,
            bw - 0.009 - (a.wear ?? 0.52) * 0.015 * stone(),
            row - 0.006,
            0.127 + stone() * 0.063,
            tone(masonry ? a.wall : sand, (0.76 + 0.34 * stone()) * (1 - damp)).lerp(
              new T.Color('#778057'),
              damp,
            ),
            (stone() - 0.5) * (0.022 + 0.064 * (a.wear ?? 0.52)),
          )
        }
      }
    }
  }
  if (cut) {
    const lamp = carve(b, l, cut, bottom, sand, (masonry ? 0.101 : 0.029) + offset, a.door ?? a.shutters)
    if (lamp) lights.push(lamp)
    for (const side of cut.mouth ? [cut.mouth] : [-1, 1])
      for (let x = -cut.radius; x <= cut.radius + 0.2; x += 0.38) {
        const z = (cut.depth / 2 + 0.48) * side
        treads.push(cut.across ? globalPoint(a, z, -cut.center - x) : globalPoint(a, cut.center + x, z))
      }
  }
  // Batter the lower courses and their fittings as a single shell. Keep
  // the coping radius fixed, and leave the stair run in world units.
  if (tower)
    for (const batch of [b, l]) {
      const last = batch.parts.at(-1)
      if (last) last.end = batch.xyz.length
      for (const part of batch.parts) {
        if (part.id.startsWith('stair')) continue
        const end = part.end
        if (part.start === end || part.start >= batch.xyz.length) continue
        for (let k = part.start; k < end; k += 3) {
          const basal = Math.max(0, 1 - Math.max(0, batch.xyz[k + 1]) / h)
          const scale = 1 + Math.min(0.068, 0.27 / Math.max(w, d)) * basal
          batch.xyz[k] *= scale
          batch.xyz[k + 2] *= scale
        }
      }
    }
  const tile = clay(a)
  if (terrace) {
    roof.part('landing', 'timber', 0.09)
    const planks = Math.ceil(d / 0.27)
    for (let i = 0; i < planks; i++)
      roof.box(
        0,
        h + 0.016,
        d * ((i + 0.5) / planks - 0.5),
        w + 0.12,
        0.107,
        d / planks - 0.009,
        tone(oak, 0.91 + r() * 0.24),
      )
    const gaps: { side: number; offset: number; half: number }[] = []
    for (const line of f.near(a.x, a.z, Math.max(w, d))) {
      if (!path(line) || line.points.length < 2 || !['Bridge', 'Stairs'].includes(line.connection ?? ''))
        continue
      for (const point of [line.points[0], line.points.at(-1)!]) {
        const seat = landing(f, point)
        if (seat?.home === a && !conflict(line, f))
          gaps.push({ ...seat, half: Math.min(1.6, Math.max(0.41, line.w * 0.5)) + 0.07 })
      }
    }
    const automaticSteps = gaps.length === 0
    if (automaticSteps) gaps.push({ side: 0, offset: 0, half: 0.66 })
    for (let j = 0; j < 4; j++) {
      const len = (j % 2 ? d : w) - 0.16,
        z = (j % 2 ? w : d) * 0.5 - 0.08
      roof.place(0, 0, 0, (j * Math.PI) / 2)
      let rails = [[-len / 2, len / 2]]
      for (const g of gaps)
        if (g.side === j)
          rails = rails
            .flatMap(([lo, hi]) => [
              [lo, Math.min(hi, g.offset - g.half)],
              [Math.max(lo, g.offset + g.half), hi],
            ])
            .filter(([lo, hi]) => hi - lo > 0.12)
      for (const [from, to] of rails) {
        const count = Math.ceil((to - from) / 0.39)
        for (let k = 0; k <= count; k++) {
          if (j % 2 && (!k || k === count)) continue
          roof.box(from + (k * (to - from)) / count, h + 0.42, z, 0.073, 0.73, 0.078, oak)
        }
        roof.box((to + from) / 2, h + 0.8, z, to - from + 0.091, 0.083, 0.107, tone(oak, 1.1))
      }
    }
    const steps = automaticSteps ? Math.ceil((h + depth - 0.28) / 0.187) : 0
    for (let i = 0; i < Math.min(steps, 22); i++) {
      const run = d / 2 + 0.14 + i * 0.273
      const foot = globalPoint(a, 0, run)
      const low = f.height(foot) - y - 0.08
      const high = h + 0.06 - (i + 1) * 0.184
      if (high < low + 0.04 || covered(0, run, high, 0.58)) break
      treads.push(foot)
      b.box(0, (high + low) / 2, run, 1.29, high - low, 0.28, tone(oak, i % 2 ? 0.97 : 1.05))
    }
  } else if (a.flat) {
    if (!tower && !ruin) roof.box(0, h + 0.04, 0, w + e, 0.14, d + e, tile)
    for (let j = 0; j < sides; j++) {
      if (ruin) continue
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
          j % 2 ? 0.249 : 0.683,
          0.318,
          tone(a.wall, 0.91 + 0.14 * r()),
        )
      } else {
        roof.place(0, 0, 0, t)
        roof.box(0, h + 0.133, (j % 2 ? w : d) / 2, L + 0.16, 0.187, 0.315, tone(a.wall, 0.884))
        const count = Math.ceil(L / 0.84)
        for (let k = 0; k < count; k++)
          roof.box(
            ((k + 0.5) * L) / count - L * 0.5,
            h + 0.35,
            (j % 2 ? w : d) / 2,
            (L / count) * 0.56,
            0.452,
            0.34,
            tone(a.wall, 0.914 + r() * 0.113),
          )
      }
    }
  } else if (tower && a.crown) {
    gallery(a, roof)
  } else if (tower) {
    const rows = Math.ceil(p / 0.24)
    for (let j = 0; j < rows; j++) {
      const count = Math.max(9, Math.ceil((2 * Math.PI * (1 - j / rows) * (w + d) * 0.25) / 0.39))
      for (let k = 0; k < count; k++) {
        roof.part('slate' + j + ':' + k, 'tile', 0.12 + (0.155 * j) / rows)
        function v(i: number, n: number) {
          const t = ((k + i + (j % 2) * 0.5) * tau) / count,
            rate = (j + n) / rows,
            scale = (1 - rate) * (1 - rate * a.curve * 1.36) + (n ? 0 : 0.012)
          return new V(Math.sin(t) * (w / 2 + e) * scale, h + rate * p, Math.cos(t) * (d / 2 + e) * scale)
        }
        const A = v(0, 0),
          B = v(1, 0),
          C = v(1, 1),
          D = v(0, 1)
        roof.face(A, B, C, tone(tile, 0.85 + r() * 0.302), D)

        roof.face(
          A,
          B,
          B.clone()
            .multiplyScalar(0.91)
            .setY(B.y - 0.037),
          tone(tile, 0.744),
          A.clone()
            .multiplyScalar(0.91)
            .setY(A.y - 0.037),
        )
        roof.face(A, A.clone().setY(A.y - 0.034), B.clone().setY(B.y - 0.034), tone(tile, 0.681), B)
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
      tone(tile, 0.628),
    )
    core.dispose()
    const apex = h + p
    roof.box(0, apex + 0.26, 0, 0.062, 1, 0.062, oak)
    roof.blob(0, apex + 0.77, 0, 0.092, 0.103, 0.092, '#f9ab3f')
    for (let i = 0; i < 15; i++) {
      const pt = (k: number, j: number) =>
        new V(
          k * 0.087,
          apex + 0.65 - j * 0.36 - 0.014 * k + 0.07 * Math.sin(k * 0.42),
          0.1 * Math.sin(k * 0.49),
        )
      cloth.face(pt(i, 0), pt(i, 1), pt(i + 1, 1), a.seed % 2 ? '#ae5343' : '#548782', pt(i + 1, 0))
    }
  } else {
    roof.place()
    const host = a.support ? near.find(({ v }) => v.id === a.support)?.v : undefined
    const seat = roofSeat(a, host, y, host ? f.base(host).y : 0)
    pitched(a, roof, seat, ends)
    valleys(a, roof, ends)
    gutters(a, y, near, roof)
    if (!connection && roof.parts.some((p) => p.id.startsWith('cut:gutter:')))
      g.userData.join = 'Shared gutter'
    towerFlashing(a, y, near, roof)
    if (seat) {
      // A projecting verge just outside the host depth must terminate
      // on the same wall plane as the tiles within the host footprint.
      roof.part('cut:seat', 'tile')
      trim(roof, [[1, 0, 0, 0.011 - seat.x]])
    }
    // A small shed dormer on the long slope, with cheeks buried into the
    // tiled bed. Keep the chimney on the other half of the gable.
    if (
      !open &&
      (a.seed % 2 || d > 5.6) &&
      w >= 3.65 &&
      d >= 3.4 &&
      p >= 1.72 &&
      !a.profile?.match(/Hip|Lean-to/) &&
      p / w < 0.96
    ) {
      const run = w * 0.5 + e,
        face = run * 0.74,
        along = d * 0.135
      const sill = topAt(a, face, along) + 0.186
      const span = Math.min(1.21, d * 0.28)
      const reach = (run - ridge(a)) * (0.91 / p)
      const top = sill + 0.736
      if (!covered(face, along, sill, 0.87) && !covered(face - reach * 0.6, along, top, 0.84)) {
        roof.part('dormer', 'timber', 0.133)
        roof.box(face - reach / 2, sill + 0.311, along, reach, 0.814, span - 0.12, tone(a.wall, 0.86))
        for (const sign of [-1, 1])
          roof.box(
            face - reach / 2,
            sill + 0.681,
            along + sign * (span / 2 - 0.057),
            reach,
            0.096,
            0.082,
            oak,
          )
        roof.box(face + 0.023, sill + 0.333, along, 0.065, 0.608, span - 0.2, shadow)
        l.place()
        l.part('loft', 'glass', 0.172)
        l.box(face + 0.062, sill + 0.328, along, 0.026, 0.494, span - 0.282, '#536565')
        for (const sign of [-1, 1]) {
          roof.box(face + 0.069, sill + 0.332, along + sign * (span / 2 - 0.1), 0.14, 0.731, 0.126, oak)
          roof.box(face + 0.088, sill + 0.33 + sign * 0.285, along, 0.18, 0.088, span, oak)
        }
        roof.box(face + 0.087, sill + 0.32, along, 0.062, 0.53, 0.046, oak)
        roof.box(face + 0.09, sill + 0.39, along, 0.045, 0.031, span - 0.19, oak)
        // Follow the roof bed to its intersection with a shallow shed
        // plane. The top of each cheek shares the fascia's exact gradient.
        const slope = Math.min(0.19, (p / (run - ridge(a))) * 0.25)
        let runIn = 0
        while (
          runIn < face - ridge(a) &&
          topAt(a, face - runIn, along) - bow(a, along) < top + slope * runIn + 0.06
        )
          runIn += 0.04
        const cap = (u: number) => top + slope * u
        const angle = -Math.atan(slope)
        const length = Math.hypot(1, slope)
        for (const sign of [-1, 1]) {
          const z = along + sign * (span / 2 - 0.06)
          const at = (u: number, y: number) => new V(face - u, y, z)
          roof.face(
            at(0, sill + 0.53),
            at(runIn, sill + 0.53),
            at(runIn, cap(runIn)),
            tone(a.wall, 0.84),
            at(0, top),
          )
          roof.beam(at(0, top - 0.04), at(runIn, cap(runIn) - 0.04), 0.104, 0.105, oak)
        }
        const step = (runIn + 0.19) / 5
        roof.box(
          face - (runIn - 0.19) / 2,
          cap((runIn - 0.19) / 2),
          along,
          step * 5 * length,
          0.108,
          span + 0.17,
          oak,
          angle,
        )
        for (let k = 0; k < 5; k++)
          for (let j = -2; j <= 2; j++) {
            const u = (k + 0.5) * step - 0.19
            roof.box(
              face - u,
              cap(u) + 0.084,
              along + (j * (span + 0.17)) / 5,
              step * length + 0.025,
              0.069,
              (span + 0.17) * 0.196,
              tone(tile, 0.79 + random(Math.imul(a.seed + k * 5 + j, 27331))() * 0.42),
              angle + 0.068,
            )
          }
      }
    }
  }
  roof.part('chimney', 'stone', 0.19)
  roof.place()
  const [cx, cz] = [
    [Math.max(-w * 0.32, ridge(a) - w * 0.122), -d * 0.269],
    [-0.22 * w, d * 0.19],
    [0.23 * w, -d * 0.17],
    [0.22 * w, d * 0.15],
  ].find(([x, z]) => !covered(x, z, h, 0.48)) ?? [0, 0]
  if (!open && a.form !== 'Ruin' && a.chimney && !tower && !covered(cx, cz, h, 0.48)) {
    const top =
      (a.flat
        ? h + 0.84
        : a.profile === 'Lean-to'
          ? Math.max(h + 1.2, topAt(a, cx, cz) + 1.14)
          : h + p + 0.364) +
      random(a.seed + 316)() * 0.215
    roof.box(cx, (h + top) * 0.5, cz, 0.426, top - h, 0.393, '#9a7356')
    for (let i = 0; i < (top - h) / 0.23; i++)
      for (const j of [-1, 1])
        roof.box(
          cx + j * 0.12,
          h + 0.23 * i,
          cz,
          0.232,
          0.222,
          0.46,
          tone(a.seed % 3 === 1 ? edge : sand, 0.66 + 0.38 * random(a.seed + i * 131 + j)()),
        )
    roof.box(cx, top, cz, 0.596, 0.122, 0.538, sand)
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
    if (!adjacent(a, v)) continue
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
  g.add(b.mesh(solid, true, a))
  if (roof.xyz.length) g.add(roof.mesh(solid, true, a))
  if (l.xyz.length) g.add(l.mesh(glass))
  if (cloth.xyz.length) g.add(cloth.mesh(flag))
  if (!tower && !a.flat && a.profile !== 'Lean-to') {
    const mid = globalPoint(a, ridge(a), 0)
    if (
      !covered(ridge(a), 0, h + p - 0.2, 0.48) &&
      (!g.userData.smoke || Math.hypot(cx - ridge(a), cz) > 0.82)
    )
      g.userData.perches = [
        new V(mid.x, y + h + p + (a.profile === 'Hip' ? 0.313 : 0.327 - bow(a, 0)), mid.z),
      ]
  }
  // The high bit in the existing finish byte masks sheltered faces.
  // Only winter needs the overhead tests and they run at rebuild time.
  if (f.environment === 'Snowy Forest') {
    g.traverse((m) => {
      if (!(m instanceof T.Mesh)) return
      const { position, finish } = m.geometry.attributes
      if (!finish) return
      for (let i = 0; i < position.count; i++) {
        const x = position.getX(i),
          z = position.getZ(i),
          v = position.getY(i)
        const below =
          !terrace &&
          !ruin &&
          v < topAt(a, x, z) - 0.035 &&
          Math.abs(x) < w * 0.5 + e &&
          Math.abs(z) < d * 0.5 + e
        if (below || covered(x, z, v + 0.18, 0)) finish.setX(i, finish.getX(i) + 4)
      }
    })
  }
  g.userData.openings = openings
  g.userData.treads = treads
  g.userData.lights = lights
  return g
}
