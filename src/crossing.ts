import { Batch, V, tone } from './mesh'
import { solid } from './light'
import { building, clamp, dist, globalPoint, local, inside, samples, type Item, type Point } from './world'
import type { Field } from './field'

// Use a common attachment point for the landing, railing cut and deck.
export function landing(f: Field, p: Point) {
  for (const home of f.near(p.x, p.z, 1)) {
    if (!building(home) || !inside(home, p, 0.57) || inside(home, p, -0.17)) continue
    const height = f.base(home).y + (home.form === 'Terrace' ? home.h + 0.067 : 0)
    if (home.kind === 'Tower') return { home, height, point: p, side: -1, offset: 0 }
    const q = local(home, p)
    const side = Math.abs(q.x / home.w) > Math.abs(q.z / home.d) ? (q.x > 0 ? 1 : 3) : q.z > 0 ? 0 : 2
    const limit = (side % 2 ? home.d : home.w) / 2 - 0.28
    const offset = clamp([q.x, -q.z, -q.x, q.z][side], -limit, limit)
    const d = (side % 2 ? home.w : home.d) * 0.5
    return {
      home,
      height,
      side,
      offset,
      point: globalPoint(home, [offset, d, -offset, -d][side], [d, -offset, -d, offset][side]),
    }
  }
}

// Deck elevations are the least majorant of the bank profile under
// a maximum riser constraint. Two passes propagate tall landings.
export function deck(a: Item, f: Field) {
  if (a.connection === 'Ground' || a.points.length < 2) return []
  const manual = a.connection === 'Stairs' || a.connection === 'Bridge'
  const first = manual ? landing(f, a.points[0]) : undefined
  const lastBank = manual ? landing(f, a.points.at(-1)!) : undefined
  const points = a.points.slice()
  if (first) points[0] = first.point
  if (lastBank) points[points.length - 1] = lastBank.point
  const pts = samples({ ...a, points }, 0.294)
  const data = pts.map((p) => f.at(p.x, p.z))
  const wet = data.map((q) => q.water > q.y)
  const steep = data.some((q, i) => i && Math.abs(q.y - data[i - 1].y) > 0.155)
  if (!manual && !wet.some(Boolean) && !steep) return []
  if (!manual && (wet[0] || wet.at(-1))) return []
  const end = pts.length - 1
  const left = first?.height,
    right = lastBank?.height
  const heights = data.map(({ y, water }, i) => {
    const q = i / end
    const floor = Math.max(y + 0.057, water + 0.24)
    const arch = a.connection === 'Bridge' ? (a.arch ?? 0.32) * Math.sin(q * Math.PI) : 0
    if (!manual) return floor
    const start = left ?? data[0].y + 0.06
    const last = right ?? data[end].y + 0.06 + a.lift
    return Math.max(floor, start * (1 - q) + last * q + arch)
  })
  for (const dir of [1, -1]) {
    for (let i = dir === 1 ? 1 : end - 1; i >= 0 && i <= end; i += dir)
      heights[i] = Math.max(
        heights[i],
        heights[i - dir] - Math.min(0.171, dist(pts[i], pts[i - dir]) * 0.64),
      )
  }
  return pts.map((p, i) => ({
    ...p,
    y: heights[i],
    ground: data[i].y,
    active: manual || heights[i] - data[i].y > 0.085 || wet[i] || wet[i - 1] || wet[i + 1] || steep,
  }))
}
// Use the same section for both planks at each joint. Reject bends where
// the inner edge would reverse direction or a building cuts through the deck.
type Deck = ReturnType<typeof deck>
function sections(pts: Deck, width: number) {
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)],
      b = pts[Math.min(pts.length - 1, i + 1)]
    const k = (width * 0.5) / Math.max(0.001, dist(a, b))
    return [-1, 1].map((sign) => new V(p.x - sign * (b.z - a.z) * k, p.y, p.z + sign * (b.x - a.x) * k))
  })
}
export function conflict(a: Item, f: Field, pts = deck(a, f)) {
  if (!pts.length) return ''
  const edges = sections(pts, clamp(a.w, 0.82, 3.2))
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i],
      q = pts[i - 1]
    if (!p.active && !q.active) continue
    if (
      edges[i].some(
        (v, j) => (v.x - edges[i - 1][j].x) * (p.x - q.x) + (v.z - edges[i - 1][j].z) * (p.z - q.z) <= 0,
      )
    )
      return 'Widen the bend or narrow the crossing.'
    if (
      i > 1 &&
      i < pts.length - 2 &&
      f
        .near(p.x, p.z, 2)
        .some((b) => building(b) && !b.passage && [p, ...edges[i]].some((v) => inside(b, v, -0.09)))
    )
      return 'Move the crossing clear of the building.'
  }
  if (a.connection === 'Stairs' || a.connection === 'Bridge') {
    for (const p of [pts[0], pts[pts.length - 1]]) {
      const target = landing(f, p)?.height ?? p.ground + (p === pts[0] ? 0 : a.lift)
      if (p.y - target > 0.27) return 'Allow more room for the approach.'
    }
  }
  return ''
}
export function crossing(a: Item, f: Field) {
  const pts = deck(a, f)
  const b = new Batch(true),
    width = clamp(a.w, 0.82, 3.2)
  const wood = a.timber ?? '#976947'
  const stone = a.kind === 'Stone' && (a.connection === 'Stairs' || a.connection === 'Bridge')
  const edges = sections(pts, width)
  const warning = conflict(a, f, pts)
  if (warning) {
    const mesh = b.mesh(solid)
    mesh.userData.warning = warning
    return mesh
  }
  let last: InstanceType<typeof V>[] = []
  let hadRail = false
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i - 1],
      q = pts[i]
    const x = (p.x + q.x) / 2,
      z = (p.z + q.z) / 2,
      y = (p.y + q.y) / 2
    if (
      (!q.active && !p.active) ||
      (a.connection !== 'Stairs' && a.connection !== 'Bridge' && f.onSteps({ x, z })) ||
      f.near(x, z, width).some((o) => building(o) && inside(o, { x, z }, 0.04))
    ) {
      last = []
      continue
    }
    const t = -Math.atan2(q.z - p.z, q.x - p.x)
    b.part('tread' + i, stone ? 'stone' : 'timber', (0.12 * i) / pts.length)
    const thick = stone
      ? a.connection === 'Bridge'
        ? 0.32
        : Math.max(0.22, y - Math.min(p.ground, q.ground) + 0.18)
      : 0.163
    const col = tone(stone ? (a.trim ?? '#c8b79a') : wood, 0.94 + 0.086 * Math.sin(i * 23))
    b.place()
    const plank = [edges[i - 1][0], edges[i - 1][1], edges[i][1], edges[i][0]].map((v) => v.clone().setY(y))
    const under = plank.map((v) => v.clone().setY(y - thick))
    b.face(plank[0], plank[1], plank[2], col, plank[3])
    b.face(under[3], under[2], under[1], tone(col, 0.56), under[0])
    for (let j = 0; j < 4; j++) {
      const k = (j + 1) % 4
      b.face(plank[k], plank[j], under[j], tone(col, j % 2 ? 0.84 : 0.66), under[k])
    }
    b.place(x, y, z, t)
    if (a.connection === 'Bridge' && (i === 1 || i === pts.length - 1 || (stone && i % 9 === 0))) {
      const support = Math.max(0.31, y - Math.min(p.ground, q.ground) + 0.17)
      b.box(0, -support * 0.5 - 0.036, 0, 0.37, support, width + 0.082, a.trim ?? '#ad9c84')
    }
    if (i === 1 || i === pts.length - 1 || i % 4 === 0 || !last.length || !pts[i + 1]?.active) {
      const rail = y - Math.min(p.ground, q.ground) > 0.33 || a.connection === 'Bridge'
      const next = [-1, 1].map((sign, j) => {
        const u = sign * (width / 2 - 0.07)
        const post = new V(x + u * Math.sin(t), y + 0.71, z + u * Math.cos(t))
        const base = Math.min(-0.25, f.height(post) - y - 0.12)
        if ((!stone || rail) && !(stone && a.connection === 'Bridge'))
          b.box(0, (base + (rail ? 0.72 : -0.04)) / 2, u, 0.126, (rail ? 0.72 : -0.04) - base, 0.126, wood)
        if (stone && a.connection === 'Bridge') b.box(0, 0.339, u, 0.136, 0.75, 0.139, a.trim ?? '#cfbea3')
        b.place()
        if (last[j] && dist(last[j], post) < 1.6) {
          if (rail && hadRail) b.beam(last[j], post, 0.049, 0.049, wood, 5)
          if (!stone)
            b.beam(
              last[j].clone().sub(new V(0, 0.89, 0)),
              post.clone().sub(new V(0, 0.89, 0)),
              0.1,
              0.1,
              wood,
              5,
            )
        }
        b.place(x, y, z, t)
        return post
      })
      last = next
      hadRail = rail
    }
  }
  return b.mesh(solid)
}
