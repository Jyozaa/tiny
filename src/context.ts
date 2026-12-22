import { address, bays } from './design'
import type { Field } from './field'
import { building, clamp, globalPoint, inside, path, type Item } from './world'

export type Fitting = NonNullable<Item['fittings']>[string]
export const defaultFit: Fitting = { x: 0, y: 0, width: 1, height: 1, style: 'Auto' }
// Score a short corridor normal to the facade. A road grazing a corner
// shouldn't win against an approach aligned with a clear entrance.
export function entrance(a: Item, f: Field) {
  if (a.passage || (a.form && a.form !== 'House')) return -1
  // Dormant manual overrides survive a resize but cannot suppress an
  // entrance while their bay is outside the current facade.
  for (let i = 0; i < 4; i++)
    for (let k = 0; k < bays(a, i); k++) if (a.bays[address(a, i, k, 0)] === 'Door') return -1
  const seat = globalPoint(a, -a.w / 2, 0)
  const attached =
    a.profile === 'Lean-to' &&
    f.near(seat.x, seat.z, 0.3).some((b) => b.id !== a.id && building(b) && inside(b, seat, 0.13))

  let best = -1,
    score = -Infinity
  const roads = f.near(a.x, a.z, Math.max(a.w, a.d) / 2 + 2).some(path)
  const base = f.base(a).y
  for (let i = 0; i < 4; i++) {
    const n = bays(a, i),
      width = i % 2 ? a.d : a.w,
      depth = i % 2 ? a.w : a.d
    for (let k = 0; k < n; k++) {
      const id = address(a, i, k, 0)
      if (a.bays[id]) continue
      const x = ((k + 0.5) / n - 0.5) * width
      let rank = (!attached && !i && k === Math.floor(n / 2) ? 3 : 0) - 0.27 * Math.abs(x) - 0.03 * i
      const point = (s: number, u = 0) =>
        globalPoint(
          a,
          [x + u, depth / 2 + s, -x - u, -depth / 2 - s][i],
          [depth / 2 + s, -x - u, -depth / 2 - s, x + u][i],
        )
      let approaches = 0,
        lastHeight = base - a.lift
      for (const s of roads ? [0.28, 0.79, 1.28] : [0.45, 0.92]) {
        const p = point(s),
          q = f.at(p.x, p.z)
        if (
          q.water > q.y ||
          Math.abs(base - q.y) > 5.4 ||
          (f.wallAt(p, q.y + 0.2) && q.road < 0.4) ||
          f
            .near(p.x, p.z, 0.66)
            .some(
              (b) =>
                b.id !== a.id &&
                (building(b)
                  ? inside(b, p, 0.49)
                  : ['Tree', 'Blossom', 'Rock', 'Rose'].includes(b.kind) &&
                    Math.hypot(b.x - p.x, b.z - p.z) <
                      0.62 + b.w * (b.kind === 'Rock' || b.kind === 'Rose' ? 0.43 : 0.102)),
            )
        ) {
          rank = -Infinity
          break
        }
        rank -= Math.min(1.2, Math.abs(lastHeight - q.y) * 2.2)
        lastHeight = q.y
        if (roads && q.road > 0.16) {
          approaches += q.road * (2.7 + s * 1.4)
          for (const side of [-0.39, 0.39]) {
            const edge = point(s, side)
            approaches += f.at(edge.x, edge.z).road * 0.5
          }
        }
      }
      if (!Number.isFinite(rank) || (approaches < 2 && rank < 1)) continue
      // Quantize small differences to keep the same winner on almost equal approaches.
      approaches = Math.round(approaches * 3) / 3
      if (rank + approaches > score) {
        score = rank + approaches
        best = id
      }
    }
  }
  return best
}
export function boundFit(fit: Fitting, span: number, floor: number, door: boolean) {
  const half = door ? 0.68 : 0.56
  const width = Math.min(fit.width, Math.max(0.7, (span - 0.12) / (2 * half)))
  const free = Math.max(0, span / 2 - half * width - 0.07)
  const height = Math.min(fit.height, (floor - 0.14) / (door ? 1.62 : 1.58))
  return {
    ...fit,
    width,
    height,
    x: door ? 0 : clamp(fit.x, -free, free),
    y: door ? 0 : clamp(fit.y, -0.19, Math.max(0, floor - 0.21 - 1.034 - height * 0.57)),
  }
}

// Keep version-one addresses as stable owners. A dragged fitting can occupy
// any horizontal position across its wall. Manual openings reserve space
// before the automatic infill is generated.
export function layout(a: Item, side: number, level: number, auto: number) {
  const width = side % 2 ? a.d : a.w,
    n = bays(a, side),
    span = width / n
  const row = Array.from({ length: n }, (_, k) => {
    const id = address(a, side, k, level)
    const fit = a.fittings?.[id]
    const kind = a.bays[id] ?? (auto === id ? 'Door' : 'Window')
    const anchor = (k + 0.5 - n / 2) * span
    const half = (kind === 'Door' ? 0.64 : kind === 'Lantern' ? 0.18 : 0.43) * (fit?.width ?? 1)
    const free = Math.max(0, width * 0.5 - half - 0.14)
    const x = fit?.along === undefined ? anchor : clamp(fit.along * width, -free, free)
    return {
      id,
      kind,
      anchor,
      half,
      x,
      span,
      priority:
        kind === 'Blank'
          ? 0
          : kind === 'Door'
            ? 5
            : fit?.along !== undefined
              ? 4
              : a.bays[id] || fit
                ? 3
                : auto === id
                  ? 2
                  : 1,
    }
  })
  const kept: typeof row = []
  for (const slot of [...row].sort((a, b) => b.priority - a.priority)) {
    if (!slot.priority) continue
    if (kept.some((o) => Math.abs(o.x - slot.x) < o.half + slot.half + 0.025)) {
      slot.kind = 'Blank'
      continue
    }
    kept.push(slot)
  }
  for (const o of kept) {
    let margin = width / 2 - Math.abs(o.x)
    for (const q of kept)
      if (q !== o) margin = Math.min(margin, (Math.abs(q.x - o.x) + o.half - q.half) / 2)
    o.span = Math.min(span, 2 * margin)
  }
  return row
}
