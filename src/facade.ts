import { Batch, V, tone, type Tint } from './mesh'
import { random, type Item } from './world'
import type { Fitting } from './context'

export type Reveal = {
  x: number
  half: number
  bottom: number
  spring: number
  rise: number
}

export function dimensions(a: Item, door: boolean, span: number, seed: number, style?: Fitting['style']) {
  const stone = a.finish === 'Masonry' || a.kind === 'Tower'
  const wide = a.seed % 3 === 1
  const r = random(seed)
  const half = door
    ? Math.min(0.412, span * 0.29)
    : Math.min(stone ? 0.265 : wide ? 0.34 : 0.318, span * 0.225)
  const height = door ? 1.025 + r() * 0.074 : (stone ? 0.836 : wide ? 0.725 : 0.803) + 0.04 * r()
  const shallow = style === 'Segmental' || ((!style || style === 'Auto') && a.seed % 3 === 0)
  return { half, height, rise: door ? half * (shallow ? 0.66 : 1) : 0 }
}

// The exterior skin is partitioned at the actual jambs, after obstruction
// tests. Cut the same arch that the boards and voussoirs follow.
export function skin(
  b: Batch,
  openings: Reveal[],
  width: number,
  base: number,
  top: number,
  z: number,
  colour: Tint,
  inset: number,
) {
  const panel = (left: number, right: number, low: number, high: number, lowRight = low) => {
    if (right <= left || high <= Math.min(low, lowRight)) return
    b.face(
      new V(left, low, z),
      new V(right, lowRight, z),
      new V(right, high, z),
      colour,
      new V(left, high, z),
    )
  }
  let edge = -width / 2
  for (const o of openings.sort((a, b) => a.x - b.x)) {
    const left = o.x - o.half,
      right = o.x + o.half
    panel(edge, left, base, top)
    panel(left, right, base, o.bottom)
    edge = right
    const back = z - inset
    const jamb = tone(colour, 0.56)
    for (const side of [-1, 1]) {
      const x = o.x + side * o.half
      b.face(
        new V(x, o.bottom, z),
        new V(x, o.bottom, back),
        new V(x, o.spring, back),
        jamb,
        new V(x, o.spring, z),
      )
    }
    b.face(
      new V(left, o.bottom, z),
      new V(right, o.bottom, z),
      new V(right, o.bottom, back),
      tone(colour, 0.86),
      new V(left, o.bottom, back),
    )
    const n = o.rise ? 12 : 1
    let x = left,
      y = o.spring
    for (let j = 1; j <= n; j++) {
      const t = (j * Math.PI) / n,
        u = o.x - o.half * Math.cos(t),
        v = o.spring + o.rise * Math.sin(t)
      panel(x, u, y, top, v)
      b.face(new V(x, y, z), new V(u, v, z), new V(u, v, back), tone(colour, 0.43), new V(x, y, back))
      x = u
      y = v
    }
  }
  panel(edge, width / 2, base, top)
}

// Fixed bed joints measured from the left corner. A longer wall exposes
// additional stones at its end. Splitting one stone never reseeds the next.
export function courseBlocks(
  width: number,
  seed: number,
  row: number,
  low: number,
  high: number,
  cuts: Reveal[],
) {
  const intervals: { left: number; right: number; key: number }[] = []
  const pitch = 0.54 + 0.081 * Math.sin(seed + row * 2.23)
  const end = width / 2
  let left = -end
  for (let k = 0; left < end; k++) {
    const seam =
      -end +
      pitch * (k + 1 - Math.abs(row % 2) * 0.45 + 0.21 * Math.sin((k + 1) * 243.73 + row * 4.8 + seed))
    const right = seam > end - 0.149 ? end : seam
    let start = left
    for (const o of cuts) {
      if (high <= o.bottom || low >= o.spring + o.rise) continue
      const t = low <= o.spring ? 0 : (low - o.spring) / o.rise
      const half = o.half * Math.sqrt(Math.max(0, 1 - t * t)) + 0.037
      if (o.x + half <= start || o.x - half >= right) continue
      if (o.x - half > start + 0.065) intervals.push({ left: start, right: o.x - half, key: k })
      start = o.x + half
    }
    if (right > start + 0.065) intervals.push({ left: start, right, key: k })
    left = right
  }
  return intervals
}
