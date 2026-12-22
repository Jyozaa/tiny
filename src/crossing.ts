import { Batch, V, tone } from './mesh'
import { solid } from './light'
import { building, clamp, dist, inside, samples, type Item, type Point } from './world'
import type { Field } from './field'

// Deck elevations are the least majorant of the bank profile under
// a maximum riser constraint. Two passes propagate tall landings.
export function deck(a: Item, f: Field) {
  if (a.connection === 'Ground' || a.points.length < 2) return []
  const pts = samples(a, 0.294)
  const data = pts.map((p) => f.at(p.x, p.z))
  const wet = data.map((q) => q.water > q.y)
  const manual = a.connection === 'Stairs' || a.connection === 'Bridge'
  const steep = data.some((q, i) => i && Math.abs(q.y - data[i - 1].y) > 0.155)
  if (!manual && !wet.some(Boolean) && !steep) return []
  if (!manual && (wet[0] || wet.at(-1))) return []
  const end = pts.length - 1
  const landing = (p: Point) => {
    const home = f.near(p.x, p.z, 1).find((b) => building(b) && inside(b, p, 0.57) && !inside(b, p, -0.05))
    return home ? f.base(home).y + (home.form === 'Terrace' ? home.h : 0) : undefined
  }
  const left = landing(pts[0]),
    right = landing(pts[end])
  const heights = data.map(({ y, water }, i) => {
    const q = i / end
    const floor = Math.max(y + 0.057, water + 0.24)
    const arch = a.connection === 'Bridge' ? 0.32 * Math.sin(q * Math.PI) : 0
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
export function crossing(a: Item, f: Field) {
  const pts = deck(a, f)
  const b = new Batch(true),
    width = clamp(a.w, 0.82, 3.2)
  const wood = a.timber ?? '#976947'
  const stone = a.connection === 'Stairs' && a.kind === 'Stone'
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
      f.onSteps({ x, z }) ||
      f.near(x, z, width).some((o) => building(o) && inside(o, { x, z }, 0.04))
    ) {
      last = []
      continue
    }
    const t = -Math.atan2(q.z - p.z, q.x - p.x)
    b.part('tread' + i, stone ? 'stone' : 'timber', (0.12 * i) / pts.length)
    b.place(x, y, z, t)
    const thick = stone ? Math.max(0.22, y - Math.min(p.ground, q.ground) + 0.18) : 0.163
    b.box(
      0,
      -thick / 2,
      0,
      dist(p, q) + 0.015,
      thick,
      width,
      tone(stone ? (a.trim ?? '#c8b79a') : wood, 0.94 + 0.086 * Math.sin(i * 23)),
    )
    if (i === 1 || i === pts.length - 1 || i % 4 === 0 || !last.length || !pts[i + 1]?.active) {
      const rail = y - Math.min(p.ground, q.ground) > 0.33 || a.connection === 'Bridge'
      const next = [-1, 1].map((sign, j) => {
        const u = sign * (width / 2 - 0.07)
        const post = new V(x + u * Math.sin(t), y + 0.71, z + u * Math.cos(t))
        const base = Math.min(-0.25, f.height(post) - y - 0.12)
        if (!stone || rail)
          b.box(0, (base + (rail ? 0.72 : -0.04)) / 2, u, 0.126, (rail ? 0.72 : -0.04) - base, 0.126, wood)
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
