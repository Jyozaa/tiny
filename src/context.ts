import { archCut, carvedSide, inMouth } from './carve'
import { address, bays, floors } from './design'
import type { Field } from './field'
import { building, clamp, globalPoint, inside, path, type Item } from './world'

export type Fitting = NonNullable<Item['fittings']>[string]
export const defaultFit: Fitting = { x: 0, y: 0, width: 1, height: 1, style: 'Auto' }
// Score a short corridor normal to the facade. A road grazing a corner
// shouldn't win against an approach aligned with a clear entrance.
export function entrance(a: Item, f: Field) {
  const cut = archCut(a)
  if (a.passage || (a.form && a.form !== 'House')) return -1
  // Dormant manual overrides survive a resize but cannot suppress an
  // entrance while their bay is outside the current facade.
  for (let i = 0; i < 4; i++)
    for (let k = 0; k < bays(a, i); k++) if (a.bays[address(a, i, k, 0)] === 'Door') return -1
  if (
    a.kind === 'Cottage' &&
    Object.entries(a.fittings ?? {}).some(
      ([id, fit]) => fit.along !== undefined && +id < 400 && +id % 10 === 0 && a.bays[id] === 'Door',
    )
  )
    return -1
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
    const front = !i && !attached
    const centre = address(a, i, Math.floor(n / 2), 0)
    const displaced =
      front && a.fittings && !a.bays[centre] && layout(a, i, 0, centre)[Math.floor(n / 2)].kind === 'Blank'
    for (let k = 0; k < n; k++) {
      const id = address(a, i, k, 0)
      if (a.bays[id]) continue
      const candidate = a.fittings && a.kind === 'Cottage' ? layout(a, i, 0, id)[k] : undefined
      if (candidate && candidate.kind !== 'Door') continue
      const x = candidate?.x ?? ((k + 0.5) / n - 0.5) * width
      if (inMouth(cut, i, x, 0.94)) continue
      let rank =
        (front && k === Math.floor(n / 2) ? 3 : displaced ? 2.25 : 0) - 0.27 * Math.abs(x) - 0.03 * i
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
  const center = 1.034 + sillLift(floor)
  const height = Math.max(
    0.65,
    Math.min(fit.height, door ? (floor - 0.14) / 1.67 : (floor - 0.17 - center) / 0.63),
  )
  return {
    ...fit,
    width,
    height,
    x: door ? 0 : clamp(fit.x, -free, free),
    y: door ? 0 : clamp(fit.y, 0.456 + height * 0.556 - center, floor - 0.165 - center - height * 0.63),
  }
}

export const sillLift = (floor: number) => Math.max(0, floor - 2.12) * 0.37

// Keep version-one addresses as stable owners. A dragged fitting can occupy
// any horizontal position across its wall. Manual openings reserve space
// before the automatic infill is generated.
export function layout(a: Item, side: number, level: number, auto: number) {
  const width = side % 2 ? a.d : a.w,
    n = bays(a, side),
    span = width / n
  // A free opening may outlive its original automatic bay after a resize.
  // A legacy bay-only override still sleeps until its bay returns.
  const keys = Array.from({ length: n }, (_, k) => k)
  if (a.kind === 'Cottage' && a.fittings)
    for (const [key, fit] of Object.entries(a.fittings)) {
      const k = Math.floor((+key % 100) / 10)
      if (fit.along !== undefined && +key === address(a, side, k, level) && k >= n) keys.push(k)
    }
  const row = keys.map((k) => {
    const id = address(a, side, k, level)
    const fit = a.fittings?.[id]
    const kind = a.bays[id] ?? (auto === id ? 'Door' : 'Window')
    const anchor = (k + 0.5 - n / 2) * span
    const manual = !!(a.bays[id] || fit)
    const legacy =
      fit && fit.along === undefined ? boundFit(fit, span, a.h / floors(a), kind === 'Door') : undefined
    const half =
      (kind === 'Door' ? 0.642 : kind === 'Lantern' ? 0.18 : 0.48) * (legacy?.width ?? fit?.width ?? 1)
    const free = Math.max(0, width * 0.5 - half - 0.14)
    const x = fit?.along === undefined ? anchor + (legacy?.x ?? 0) : clamp(fit.along * width, -free, free)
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
          : manual
            ? kind === 'Door'
              ? 5
              : fit?.along !== undefined
                ? 4
                : 3
            : auto === id
              ? 2
              : 1,
    }
  })
  const cut = archCut(a)
  if (cut && carvedSide(cut, side) && (level * a.h) / floors(a) < cut.crown + 0.18) {
    const middle = (side < 2 ? 1 : -1) * cut.center
    for (const o of row) {
      if (o.kind !== 'Window' || o.priority > 1 || !inMouth(cut, side, o.x, o.half + 0.29)) continue
      // On a small house, trade shutters for a narrow light in the
      // remaining pier. Leave pinned openings alone and never cross the cut.
      const dir = Math.sign(o.x - middle)
      const gap = width / 2 - dir * middle - cut.radius
      if (dir && gap >= 1.065 && Math.abs(o.x - middle) > cut.radius * 0.7) {
        o.half = Math.min(o.half, (gap - 0.46) / 2)
        o.x = dir * (width / 2 - 0.15 - o.half)
        o.span = Math.min(o.span, 2 * o.half)
      } else o.kind = 'Blank'
    }
  }
  const kept: typeof row = []
  for (const slot of [...row].sort((a, b) => b.priority - a.priority)) {
    if (!slot.priority) continue
    if (kept.some((o) => Math.abs(o.x - slot.x) < o.half + slot.half + 0.025)) {
      // Let automatic infill move a short distance within its own bay
      // before abandoning it. Keep an entrance near the scored approach.
      const shifted = slot.priority < 3 ? nearestSpace(width, slot.half, slot.x, kept) : undefined
      if (shifted === undefined || Math.abs(shifted - slot.x) > span * 0.44) {
        slot.kind = 'Blank'
        continue
      }
      slot.x = shifted
    }
    kept.push(slot)
  }
  for (const o of kept) {
    let margin = width / 2 - Math.abs(o.x)
    for (const q of kept)
      if (q !== o) margin = Math.min(margin, (Math.abs(q.x - o.x) + o.half - q.half) / 2)
    o.span = Math.min(o.span, (2 * margin) / (a.fittings?.[o.id]?.width ?? 1))
  }
  return row
}

// Clamp against other manual openings only. Infill can yield. A key stays
// attached to the same opening even when its centre crosses another bay.
export function positionFit(a: Item, id: number, fit: Fitting, auto: number) {
  if (a.kind !== 'Cottage' || fit.along === undefined) return fit
  const side = Math.floor(id / 100),
    level = id % 10,
    width = side % 2 ? a.d : a.w
  const row = layout({ ...a, fittings: { ...a.fittings, [id]: fit } }, side, level, auto)
  const self = row.find((o) => o.id === id)
  if (!self) return fit
  const reserved = row.filter((o) => o.id !== id && o.priority >= 3)
  const cut = archCut(a)
  const obstacles: { x: number; half: number }[] = [...reserved]
  if (cut && carvedSide(cut, side) && (level * a.h) / floors(a) < cut.crown + 0.18)
    obstacles.push({ x: (side < 2 ? 1 : -1) * cut.center, half: cut.radius + 0.28 })
  const target = fit.along * width
  const original = a.fittings?.[id]?.width ?? 1
  let scale = fit.width
  const unit = self.half / scale
  if (scale > original && obstacles.length) {
    // Grow in the current gap. Searching all gaps for the requested
    // width first could jump over a pinned door or suppress a window.
    let room = width / 2 - 0.14 - Math.abs(target)
    for (const other of obstacles) room = Math.min(room, Math.abs(target - other.x) - other.half - 0.026)
    scale = Math.min(scale, Math.max(original, room / unit))
  }
  const x = nearestSpace(width, unit * scale, target, obstacles)
  return { ...fit, width: scale, x: 0, along: (x ?? self.x) / width }
}

function nearestSpace(
  width: number,
  half: number,
  target: number,
  reserved: { x: number; half: number }[],
) {
  const limit = Math.max(0, width / 2 - half - 0.14)
  let valid = [[-limit, limit]]
  for (const other of reserved) {
    const gap = other.half + half + 0.026
    valid = valid
      .flatMap(([lo, hi]) => [
        [lo, Math.min(hi, other.x - gap)],
        [Math.max(lo, other.x + gap), hi],
      ])
      .filter(([lo, hi]) => hi >= lo)
  }
  return valid
    .map(([lo, hi]) => clamp(target, lo, hi))
    .sort((a, b) => Math.abs(a - target) - Math.abs(b - target))[0]
}
