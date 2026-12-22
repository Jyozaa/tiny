import { vault } from './arch'
import { blossom } from './flower'
import * as T from 'three'
import { Batch, V, tone, color } from './mesh'
import { type Item, random, tau, samples, clamp, inside } from './world'
import { Field, smooth } from './field'
import { tree } from './trees'
import { ground, wind, solid, water } from './light'

const greens = ['#86a765', '#95ad67', '#6c965c', '#a2b469', '#789a59', '#8da667']
const petals = ['#fcf3d9', '#fffbee', '#efd691', '#e8b5ae', '#b7a1dd', '#d5bfef', '#f2c685']
const stone = ['#a49883', '#928c7d', '#b4ab93', '#837d75']
export function vegetation(a: Item, f: Field) {
  if (a.kind !== 'Rock') return tree(a, f)
  const g = new T.Group(),
    b = new Batch(),
    r = random(a.seed),
    s = a.w
  g.position.set(a.x, f.height(a), a.z)
  b.part('rock', 'stone')
  for (let i = 0; i < 4; i++) {
    const w = i ? s * (0.12 + 0.14 * r()) : s * 0.46
    b.blob(i ? (r() - 0.5) * s : 0, 0, i ? (r() - 0.5) * s : 0, w, w * (0.6 + 0.6 * r()), w * 0.8, stone[i])
  }
  g.add(b.mesh(solid))
  return g
}

function patch(x: number, z: number) {
  const u = x + 0.33 * Math.sin(z * 2.24 + x * 0.63),
    v = z + 0.45 * Math.cos(1.67 * x)
  return (
    0.49 +
    0.18 * Math.sin(1.67 * u + 0.83 * v) +
    0.16 * Math.cos(2.58 * v - 0.72 * u) +
    0.09 * Math.sin(6 * u + 3 * v) +
    0.07 * Math.sin(10 * v - 4 * u)
  )
}
// Rosettes and flower spires grow in clumps, with broad folded leaves
// tapering to the outer edge of each colony. Use the local sample for
// every choice so a footprint edit leaves the surrounding meadow still.
function border(
  flora: Batch,
  x: number,
  y: number,
  z: number,
  h: number,
  phase: number,
  tint: number,
  bloom: number,
) {
  const leaf = color(tint < 0.36 ? '#75934b' : tint < 0.7 ? '#588451' : '#91a94f')
  const root = new V(x, y - 0.041, z)
  for (let k = 0; k < 8; k++) {
    const a = phase + k * 2.4,
      dx = Math.cos(a),
      dz = Math.sin(a)
    const length = h * (0.94 - 0.068 * k)
    const height = h * (0.58 + 0.049 * k + 0.13 * Math.sin(a * 3.7))
    const mid = new V(x + dx * length * 0.53, y + height * 0.81, z + dz * length * 0.53)
    const tip = new V(x + dx * length, y + height, z + dz * length)
    const w = h * (0.17 + 0.048 * Math.sin(a * 2))
    const base = root.clone().lerp(mid, 0.37)
    const ridge = mid.clone().add(new V(0, h * 0.095, 0))
    const shade = 0.69 + 0.054 * k
    for (const sign of [-1, 1]) {
      const side = mid.clone().add(new V(dz * w * sign, 0, -dx * w * sign))
      const normal = new V(dx * 0.55 + dz * sign * 0.38, 1, dz * 0.55 - dx * sign * 0.38).normalize()
      flora.face(root, base.clone().lerp(side, 0.49), side, tone(leaf, shade * 0.62), ridge, normal)
      flora.face(ridge, side, tip, tone(leaf, shade + sign * 0.09), undefined, normal)
    }
  }
  if (tint < 0.39) {
    const stem = new V(x + Math.cos(phase) * 0.081, y + h * 1.12, z + Math.sin(phase) * 0.081)
    const stalk = new V(0.012, 0, 0.009)
    const tall = bloom < 0.49
    const tip = stem.clone().add(new V(0, tall ? 0.19 : 0.02, 0))
    flora.face(
      root.clone().sub(stalk),
      root.clone().add(stalk),
      tip.clone().add(stalk),
      '#668043',
      tip.clone().sub(stalk),
    )
    if (tall) {
      for (let j = 0; j < 5; j++) {
        const a = phase + j * 2.4
        flora.blob(
          stem.x + 0.034 * Math.cos(a),
          stem.y + j * 0.047,
          stem.z + 0.034 * Math.sin(a),
          0.05 - j * 0.005,
          0.047,
          0.048,
          j < 2 ? '#9564ae' : '#c994db',
          true,
        )
      }
    } else blossom(flora, stem.x, stem.y, stem.z, 0.084, bloom > 0.74 ? '#fffbe9' : '#ffb599')
  }
}
export function terrain(f: Field, X: number, Z: number, size = 10, live = false) {
  const g = new T.Group(),
    b = new Batch(),
    lake = new Batch(),
    flora = new Batch(),
    rocks = new Batch()
  const flex: number[] = []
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
    const c = color('#acc574')
      .clone()
      .lerp(
        color('#709856'),
        clamp(
          0.46 +
            0.25 * Math.sin(x * 1.61 + z) +
            0.25 * Math.cos(z * 0.8 + x * 0.5) +
            0.15 * Math.sin(0.46 * x),
        ),
      )
    const bank = patch(x, z)
    c.lerp(color('#687f47'), smooth(h.fringe * 0.84 + bank * 0.31))
    c.lerp(color('#c3b379'), smooth((0.29 - bank) * 3.4) * 0.54 + h.wear * 0.24)
    c.lerp(color('#92866c'), smooth(Math.hypot(dx, dz) - 0.55)).lerp(
      color(stone ? '#b5aa94' : '#d6bc90'),
      road,
    )
    if (h.water > y - 0.35) c.lerp(color('#8b896d'), 0.43)
    if (h.water > y - 0.12) c.lerp(color('#c4b688'), 0.75)
    if (f.environment === 'Snowy Forest') c.lerp(color('#ebf1ee'), (1 - road * 0.94) * (0.83 + 0.16 * bank))
    if (f.environment === 'Autumn Grove') c.lerp(color('#b08c4a'), (1 - road) * (0.27 + 0.51 * bank))
    if (f.environment === 'Sand Hills') {
      c.copy(color('#e7bf87'))
        .lerp(color('#f8dca3'), 0.14 + 0.59 * bank)
        .lerp(color('#be8859'), 0.42 * smooth(Math.hypot(dx, dz)))
      c.lerp(color('#b3955d'), h.wear * 0.38).lerp(color(stone ? '#a79482' : '#b77a48'), road)
      if (h.water > y - 0.32) c.lerp(color('#998763'), 0.48)
    }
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
          const shade = color('#386d6d')
            .clone()
            .lerp(color('#99b288'), clamp(1 - (t - values[q].y) * 2.1))
          shade.toArray(lake.rgb, lake.rgb.length - 12 + 3 * j)
        }
      }
    }
  // Only live tiles interpolate. Static tile arrays stay immutable in the cache.
  if (live) b.parts.push({ id: 'soil', family: 'lime', start: 0, end: b.xyz.length, delay: 0 })
  g.add(b.mesh(ground, false))
  if (lake.xyz.length) {
    const pond = lake.mesh(water, false)
    pond.layers.set(1)
    g.add(pond)
  }
  if (!far) {
    for (
      let i = 0;
      i < size * size * (live ? 5 : Math.hypot(X + size / 2, Z + size / 2) < 21 ? 29 : 11);
      i++
    ) {
      const x = X + r() * size,
        z = Z + r() * size
      const {
        y,
        water,
        road,
        stone: stonePath,
        blocked,
        flowers,
        erase,
        fringe,
        wear,
        shade,
        garden,
        debris,
      } = f.at(x, z)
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
        while (flex.length < flora.xyz.length / 3)
          flex.push(Math.max(0, flora.xyz[flex.length * 3 + 1] - y))
        continue
      }
      if (road > 0.34 || (road > 0.06 && pick < road * 2.8)) {
        if ((stonePath && pick < 0.58) || pick < 0.037) {
          const m = stonePath ? 0.13 + p * 0.085 : 0.025 + 0.04 * p
          rocks.blob(x, y, z, m, m * 0.26, m * 0.8, tone(stone[i % 4], 1.44), true)
        }
        continue
      }
      if (blocked || erase || (f.environment === 'Snowy Forest' && !flowers && pick > 0.32)) continue
      const tuft = patch(x, z)
      const dunes = f.environment === 'Sand Hills'
      if (!live && road < 0.02 && pick < debris * (0.08 + 0.47 * tuft)) {
        const size = 0.048 + p * 0.106
        const c = q < 0.29 ? '#ae6e48' : q < 0.7 ? '#bfaa85' : '#8b816d'
        rocks.stone(i, x, y + 0.009, z, size * 1.5, size * 0.72, size, c, 0.41 * Math.sin(t), t)
        rocks.blob(x + 0.109, y, z + 0.042, size * 0.46, size * 0.37, size * 0.57, tone(c, 0.8), true)
        continue
      }
      if (dunes && !flowers && garden < 0.06) {
        if (pick < 0.012) rocks.blob(x, y, z, 0.085, 0.065, 0.116, q < 0.54 ? '#ca986d' : '#b48962', true)
        if (tuft < 0.66 || p < 0.65) continue
      }
      const bloom = patch(x * 0.69 + 4, z * 0.73 - 1)
      const sheltered = garden * (0.43 + 0.72 * smooth((tuft - 0.23) * 2.3))
      if (
        !live &&
        !flowers &&
        f.environment !== 'Snowy Forest' &&
        road < 0.025 &&
        pick < sheltered * 0.56
      ) {
        border(flora, x, y, z, (0.23 + 0.23 * p) * (0.57 + 0.62 * sheltered), t, q, bloom)
      } else if (
        (!live || flowers) &&
        (flowers || f.environment !== 'Snowy Forest') &&
        pick < (flowers ? 0.52 : 0.64 * smooth((bloom - 0.73) * 5.7)) * (1 - wear * 0.64)
      ) {
        const h = (0.135 + p * 0.215) * (0.78 + tuft * 0.58),
          u = x + Math.cos(t) * h * 0.24,
          v = z + Math.sin(t) * h * 0.24
        const shadeIndex = Math.floor(bloom * 28 + Math.sin(x * 0.4) * 3 + z * 0.51)
        const c = petals[q > 0.93 ? 6 : Math.abs(shadeIndex) % 6]
        flora.face(
          new V(x - 0.012, y - 0.025, z),
          new V(x + 0.012, y - 0.025, z),
          new V(u + 0.009, y + h, v),
          '#668541',
          new V(u - 0.009, y + h, v),
          new V(0.25, 1, 0).normalize(),
        )
        blossom(flora, u, y + h, v, 0.044 + q * 0.046, c)
        if (shadeIndex % 3 === 0) {
          flora.face(
            new V(u - 0.007, y + h, v),
            new V(u + 0.007, y + h, v),
            new V(u + 0.004, y + h + 0.13, v),
            '#668541',
            new V(u - 0.004, y + h + 0.13, v),
            new V(0, 1, 0),
          )
          for (let j = 1; j < 4; j++) blossom(flora, u, y + h + j * 0.043, v, 0.051 - j * 0.008, c)
        }
      } else if (pick < 0.046 + tuft * 1.06 + 0.38 * fringe) {
        const c = tone(
          dunes ? (q < 0.53 ? '#c09959' : '#a6a062') : greens[Math.floor(q * greens.length)],
          shade * (0.93 + tuft * 0.15),
        )
        const h = (0.072 + p * 0.201) * (0.58 + tuft * 0.94 + fringe * 0.87) * (1 - 0.71 * wear)
        const n = 2 + Math.floor(2.4 * tuft + fringe * 2)
        for (let j = 0; j < n; j++) {
          const a = t + j * 2.38,
            dx = Math.cos(a),
            dz = Math.sin(a)
          const rise = h * (0.72 + 0.29 * Math.sin(t + j * 3)),
            w = 0.016 + 0.017 * q
          const root = new V(x + dx * 0.022, y - 0.027, z + dz * 0.022)
          const side = new V(dz * w, 0, -dx * w)
          const tip = root.clone().add(new V((dx * 0.51 + 0.23) * rise, rise + 0.028, dz * rise * 0.52))
          const norm = new V(dx * 0.32, 1, dz * 0.32).normalize()
          const bend = root
            .clone()
            .lerp(tip, 0.57)
            .add(new V(-dx * rise * 0.123, rise * 0.118, -dz * rise * 0.13))
          const start = flora.xyz.length / 3
          if (!live && h > 0.144) {
            const mid = side.clone().multiplyScalar(0.63)
            flora.face(
              root.clone().sub(side),
              root.clone().add(side),
              bend.clone().add(mid),
              c,
              bend.clone().sub(mid),
              norm,
            )
            flora.face(bend.clone().sub(mid), bend.clone().add(mid), tip, c, undefined, norm)
          } else flora.face(root.clone().sub(side), root.clone().add(side), tip, c, undefined, norm)
          for (let k = start; k < flora.xyz.length / 3; k++) {
            const lum = 0.72 + 0.52 * clamp((flora.xyz[k * 3 + 1] - y) / rise)
            for (let l = 0; l < 3; l++) flora.rgb[k * 3 + l] *= lum
          }
        }
      } else if ((fringe > 0.18 && p < 0.19) || (f.environment === 'Autumn Grove' && p < 0.47)) {
        const v = new V(x, y + 0.012, z),
          d = new V(Math.cos(t) * 0.066, 0.006, Math.sin(t) * 0.066),
          edge = new V(-d.z * 0.4, 0.01, d.x * 0.4)
        rocks.face(
          v.clone().sub(d),
          v.clone().add(edge),
          v.clone().add(d),
          q < 0.48 ? '#ae844a' : '#917042',
          v.clone().sub(edge),
          new V(0, 1, 0),
        )
      } else if (p < 0.021) rocks.blob(x, y, z, 0.07, 0.041, 0.055, stone[i % 4], true)
      while (flex.length < flora.xyz.length / 3) flex.push(Math.max(0, flora.xyz[flex.length * 3 + 1] - y))
    }
    const grasses = flora.mesh(wind, false)
    grasses.geometry.setAttribute('flex', new T.Float32BufferAttribute(flex, 1))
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
  const perches: T.Vector3[] = []
  let prev: T.Vector3 | undefined
  // Detect the complete path crossing before laying the wall, including
  // its far abutment. A low wall keeps a simple open gap.
  const roads = pts.map((p) => !a.closed && f.at(p.x, p.z).road > 0.42)
  const abutments = new Set<number>()
  if (wall && a.h >= 2.15)
    for (let i = 1; i < pts.length - 1; i++) {
      if (!roads[i] || roads[i - 1]) continue
      const start = i - 1
      while (roads[i]) i++
      if (i >= pts.length) break
      const left = pts[start],
        right = pts[i],
        span = Math.hypot(left.x - right.x, left.z - right.z)
      if (span < 1.04 || span > 6 || Math.abs(f.height(left) - f.height(right)) > 0.78) continue
      const mid = { x: (left.x + right.x) / 2, z: (left.z + right.z) / 2 }
      if (
        f
          .near(mid.x, mid.z, span)
          .some((o) => ['Cottage', 'Tower'].includes(o.kind) && inside(o, mid, span / 2))
      )
        continue
      const top = Math.max(f.height(left), f.height(right)) + a.h
      b.place(mid.x, top, mid.z, -Math.atan2(right.z - left.z, right.x - left.x))
      const rise = Math.min(0.85, span * 0.37, a.h - 0.19 - 1.38)
      vault(b, 0, -0.2, span / 2 - 0.22, rise, 0.48 * a.thickness, a.trim ?? '#c8b79a', 'portal' + i)
      b.box(0, -0.069, 0, span, 0.174, 0.51 * a.thickness, '#b7aa94')
      for (const sign of [-1, 1]) {
        const n = Math.ceil((a.h + 0.9) / 0.29)
        for (let j = 0; j < n; j++)
          b.box(
            (sign * span) / 2,
            -0.14 - 0.29 * j,
            0,
            0.464,
            0.283,
            0.67 * a.thickness,
            tone('#ccbda6', 0.85 + 0.1 * Math.cos(5 * j)),
          )
      }
      abutments.add(start)
      abutments.add(i)
      b.place()
    }
  // End the last span just inside the masonry. Dropping both ends of
  // a crossing span left a gap as wide as one sample at round towers.
  const buried = (p: { x: number; z: number }) =>
    f
      .near(p.x, p.z, 0.25)
      .some((o) => (o.kind === 'Cottage' || o.kind === 'Tower') && inside(o, p, wall ? -0.12 : 0.18))
  const hidden = pts.map(buried)
  const joint = (insidePoint: (typeof pts)[number], outsidePoint: (typeof pts)[number]) => {
    let lo = insidePoint,
      hi = outsidePoint
    for (let i = 0; i < 7; i++) {
      const mid = { x: (lo.x + hi.x) * 0.5, z: (lo.z + hi.z) * 0.5 }
      if (buried(mid)) lo = mid
      else hi = mid
    }
    return lo
  }
  for (const [index, point] of pts.entries()) {
    let p = point
    if (hidden[index]) {
      if (wall && hidden[index - 1] === false) p = joint(point, pts[index - 1])
      else if (wall && hidden[index + 1] === false) {
        prev = undefined
        p = joint(point, pts[index + 1])
      } else {
        prev = undefined
        continue
      }
    }
    const sample = f.at(p.x, p.z)
    if ((!a.closed && f.onSteps(p, 0.36)) || roads[index] || sample.water > sample.y) {
      prev = undefined
      continue
    }
    b.part('span' + index, wall ? 'stone' : 'timber', (0.16 * index) / pts.length)
    const v = new V(p.x, sample.y, p.z)
    if (!wall) {
      perches.push(new V(v.x, v.y + a.h * 1.047 + 0.164, v.z))
      b.box(
        v.x,
        v.y + a.h * 0.46,
        v.z,
        0.145 * a.thickness,
        a.h * 1.18,
        0.145 * a.thickness,
        a.timber ?? '#935c33',
        0.028,
      )
      b.box(v.x, v.y + a.h * 1.047, v.z, 0.16 * a.thickness, 0.062, 0.16 * a.thickness, '#c59255')
    }
    if (abutments.has(index)) b.box(v.x, v.y + a.h - 0.035, v.z, 0.55, 0.12, 0.73 * a.thickness, '#cdbfa5')
    if (prev) {
      if (wall) {
        const d = v.clone().sub(prev),
          mid = v.clone().lerp(prev, 0.5)
        const n = Math.ceil(a.h / 0.29)
        // A stepped toe retains ground on the low side of a bank.
        const low = Math.min(
          f.height({ x: mid.x + 0.32, z: mid.z }),
          f.height({ x: mid.x - 0.32, z: mid.z }),
          f.height({ x: mid.x, z: mid.z + 0.32 }),
          f.height({ x: mid.x, z: mid.z - 0.32 }),
        )
        if (low < mid.y - 0.09)
          b.box(
            mid.x,
            (low + mid.y) * 0.5 - 0.03,
            mid.z,
            d.length() + 0.08,
            mid.y - low + 0.28,
            0.58 * a.thickness,
            '#9f937f',
            0,
            0,
            -Math.atan2(d.z, d.x),
          )
        perches.push(new V(mid.x, mid.y + a.h * (1 - 0.17 / n) + 0.158, mid.z))
        const turn = -Math.atan2(d.z, d.x),
          slope = Math.atan2(d.y, Math.hypot(d.x, d.z))
        b.box(
          mid.x,
          mid.y + a.h * 0.49 - 0.06,
          mid.z,
          d.length() + 0.04,
          a.h - 0.01,
          0.35 * a.thickness,
          '#aca08a',
          slope,
          0,
          turn,
        )
        const variation = random(a.seed + index * 801)
        const joint = (j: number) =>
          ((j - 0.17 + (j > 0 && j < n ? 0.114 * Math.sin(j * 4.2 + a.seed) : 0)) * a.h) / n
        for (let j = 0; j < n; j++)
          b.stone(
            a.seed + index + j * 7,
            mid.x,
            mid.y + (joint(j) + joint(j + 1)) * 0.5,
            mid.z,
            d.length() + 0.013,
            joint(j + 1) - joint(j) - 0.005,
            (j === n - 1 ? 0.57 : 0.44 + variation() * 0.04) * a.thickness,
            tone(a.trim ?? '#c6b59b', 0.853 + variation() * 0.256),
            slope,
            turn,
          )
      } else
        for (const t of [0.34, 0.8]) {
          const off = new V(0, a.h * t, 0)
          b.beam(
            prev.clone().add(off),
            v.clone().add(off),
            0.094 * a.thickness,
            0.116 * a.thickness,
            a.timber ?? '#b17b45',
          )
        }
    }
    prev = hidden[index] && hidden[index - 1] === false ? undefined : v
  }
  const mesh = b.mesh(solid)
  mesh.userData.perches = perches
  return mesh
}
