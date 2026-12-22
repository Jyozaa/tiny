import {
  boundary,
  building,
  dist,
  line,
  path,
  samples,
  globalPoint,
  local,
  type Item,
  type Point,
} from './world'

export function family(items: Item[], ids: Set<string>) {
  const result = new Set(ids)
  for (const id of result) for (const child of items) if (child.support === id) result.add(child.id)
  return items.filter((a) => result.has(a.id))
}
export function duplicate(items: Item[], ids: Set<string>) {
  const source = family(items, ids)
  const map = new Map(source.map((a) => [a.id, crypto.randomUUID()]))
  return source.map((a) => ({
    ...a,
    id: map.get(a.id)!,
    support: a.support ? map.get(a.support) : undefined,
  }))
}
export function transform(source: Item[], from: Item, to: Item) {
  const members = new Set(source.map((a) => a.id))
  const move = (p: Point) => {
    const q = local(from, p)
    return globalPoint(to, q.x, q.z)
  }
  return source.map((a) => ({
    ...a,
    ...move(a),
    points: a.points.map(move),
    angle: (a.angle + to.angle - from.angle) % 360,
    support: a.support && members.has(a.support) ? a.support : undefined,
  }))
}

export type Eraser = 'Plants' | 'Flowers' | 'Paths' | 'Boundaries' | 'Grass'
export function erase(items: Item[], brush: Item, target: Eraser) {
  const trail = samples(brush, 0.21)
  const hit = (p: Point, pad = 0) => trail.some((q) => dist(p, q) < brush.w + pad)
  if (target === 'Grass') return [...items, brush]
  return items.flatMap((a) => {
    if (building(a)) return [a]
    if (target === 'Plants' && !a.points.length && ['Rock', 'Tree', 'Blossom', 'Rose'].includes(a.kind))
      return hit(a) ? [] : [a]
    if (!(target === 'Paths' ? path(a) : target === 'Boundaries' ? boundary(a) : a.kind === 'Flowers'))
      return [a]
    const pts = samples(a, 0.18)
    const margin = path(a) ? a.w * 0.46 : line(a) ? 0 : a.w * 0.61
    if (!pts.some((p) => hit(p, margin))) return [a]
    const pieces: Item[] = []
    let run: Point[] = []
    const finish = () => {
      if (run.length > (line(a) ? 1 : 0)) {
        const step = Math.max(2, Math.ceil(run.length / 590))
        const points = run.filter((_, i) => !(i % step) || i === run.length - 1)
        pieces.push({ ...a, ...points[0], points, id: pieces.length ? crypto.randomUUID() : a.id })
      }
      run = []
    }
    for (const p of pts)
      if (hit(p, margin)) finish()
      else run.push(p)
    finish()
    return pieces
  })
}

export type LineAction = 'Insert' | 'Remove' | 'Split' | 'Join' | 'Extend' | 'Shorten'
export function alter(items: Item[], a: Item, index: number, op: LineAction) {
  const pts = a.points.slice(),
    n = pts.length
  if (!line(a) || n < 2) return items
  const i = Math.max(0, Math.min(n - 1, index))
  const extra: Item[] = []
  let remove = ''
  if (op === 'Insert') {
    const k = Math.min(i, n - 2),
      p = pts[k],
      q = pts[k + 1]
    pts.splice(k + 1, 0, { x: (p.x + q.x) / 2, z: (p.z + q.z) / 2 })
  } else if (op === 'Split') {
    if (i === 0 || i === n - 1) return items
    extra.push({ ...a, ...pts[i], points: pts.slice(i), id: crypto.randomUUID() })
    pts.splice(i + 1)
  } else if (op === 'Join') {
    if (i === 0) pts.reverse()
    const end = pts.at(-1)!
    const near = items
      .filter((b) => b.kind === a.kind && b !== a)
      .flatMap((b) =>
        [b.points, b.points.slice().reverse()].map((points) => ({ b, points, gap: dist(end, points[0]) })),
      )
      .filter((c) => c.gap <= 2 && c.points.length + n <= 600)
      .sort((a, b) => a.gap - b.gap)[0]
    if (!near) return items
    remove = near.b.id
    pts.push(...near.points.slice(near.gap < 0.04 ? 1 : 0))
  } else if (op === 'Extend') {
    if (!i) pts.reverse()
    const p = pts[n - 1],
      q = pts[n - 2],
      d = Math.max(0.001, dist(p, q))
    pts.push({ x: p.x + (p.x - q.x) / d, z: p.z + (p.z - q.z) / d })
    if (!i) pts.reverse()
  } else if (n > 2) pts.splice(op === 'Remove' ? i : i === 0 ? 0 : n - 1, 1)
  else if (op === 'Shorten') {
    const j = i ? 1 : 0
    pts[j] = { x: (pts[0].x + pts[1].x) / 2, z: (pts[0].z + pts[1].z) / 2 }
  } else return items
  return [
    ...items.filter((o) => o.id !== remove).map((o) => (o === a ? { ...a, ...pts[0], points: pts } : o)),
    ...extra,
  ]
}
