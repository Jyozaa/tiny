import { Batch, V, tone, type Tint } from './mesh'

// Keep two free bits for the jambs in the clipping mask.
export const arcSegments = (r: number) => Math.min(29, Math.max(13, Math.ceil(r * 10) * 2 + 1))

// Local X spans the opening. Each strip has two spandrels, a soffit and
// a pair of radial voussoirs. Nothing spans the clear part of the bore.
export function vault(
  b: Batch,
  center: number,
  crown: number,
  r: number,
  rise: number,
  depth: number,
  stone: Tint,
  id: string,
  spandrel = true,
  mouth = 0,
) {
  const n = arcSegments(r)
  const arc = (i: number, side: number, outer = 0, front = 0) => {
    const t = (Math.PI * i) / n
    return new V(
      center + (r + outer) * Math.cos(t),
      crown - rise + (rise + outer) * Math.sin(t),
      side * (depth * 0.5 + front),
    )
  }
  for (let i = 0; i < n; i++) {
    b.part(id + ':' + i, 'stone', 0.04 + 0.075 * Math.sin((Math.PI * i) / n))
    const c = tone(stone, 0.88 + 0.12 * Math.sin(i * 7.91))
    b.face(arc(i, 1), arc(i + 1, 1), arc(i + 1, -1), tone(c, 0.67), arc(i, -1))
    for (const side of [-1, 1]) {
      if (mouth && side !== mouth) continue
      const a = arc(i, side),
        d = arc(i + 1, side)
      if (spandrel)
        b.face(a, d, d.clone().setY(crown + 0.19), tone(stone, 0.82), a.clone().setY(crown + 0.19))
      const k = i === (n - 1) / 2 ? 0.233 : 0.157 + 0.014 * Math.cos(i * 5.71)
      const u = arc(i + 0.016, side, 0, 0.106),
        v = arc(i + 0.984, side, 0, 0.106)
      const m = arc(i + 0.016, side, k, 0.106),
        l = arc(i + 0.984, side, k, 0.106)
      b.face(u, m, l, c, v)
      b.face(a, u, v, tone(c, 0.73), d)
      b.face(m, l, arc(i + 0.984, side, k), c, arc(i + 0.016, side, k))
      b.face(a, u, m, c, arc(i + 0.016, side, k))
      b.face(d, v, l, c, arc(i + 0.984, side, k))
    }
  }
}
export function arcade(b: Batch, width: number, depth: number, bottom: number, color: Tint) {
  const count = width >= 7.9 ? 3 : 1,
    span = (width - 0.44) / count,
    r = (span - 0.46) / 2
  for (let j = 0; j <= count; j++) {
    const x = span * (j - count / 2)
    b.part('pier' + j, 'stone')
    b.box(x, -bottom / 2, 0, 0.462, bottom + 0.16, depth, tone(color, 0.8))
    const rows = Math.ceil(bottom / 0.29)
    for (const side of [-1, 1]) {
      for (let k = 0; k < rows; k++)
        b.stone(
          k + 17 * j,
          x,
          (-bottom * (k + 0.5)) / rows,
          (side * depth) / 2,
          0.49,
          bottom / rows - 0.009,
          0.24,
          tone(color, 0.87 + 0.13 * Math.sin(k * 7 + j)),
        )
      b.box(x, -0.19 - Math.min(0.81, r), (side * depth) / 2, 0.56, 0.12, 0.34, color)
    }
    if (j < count) vault(b, x + span / 2, -0.18, r, Math.min(0.81, r), depth, color, 'arch' + j)
  }
}
