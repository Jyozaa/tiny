import { vault, arcSegments } from './arch'
import { trim } from './join'
import { Batch, tone, type Tint } from './mesh'
import { clamp, type Item } from './world'

export function canCarve(a: Item) {
  return (
    a.kind === 'Cottage' && !a.passage && a.lift < 1.8 && (!a.form || a.form === 'House') && a.h >= 1.75
  )
}

// Keep the first point at the centre. Drag away from it for width,
// up or down for rise. Clamp to the available return on both sides.
export function drawCut(a: Item, side: number, x: number, dx: number, dy: number): Item {
  const across = !!(side % 2)
  const span = across ? a.d : a.w
  const cutWidth = clamp(
    Math.abs(dx) > 0.09 ? Math.abs(dx) * 2 : (a.cutWidth ?? 1.86),
    0.75,
    Math.min(span - 0.65, 6),
  )
  const limit = (span - cutWidth) / 2 - 0.31
  return {
    ...a,
    carve: across ? 'Side' : 'Front',
    cutWidth,
    cutOffset: clamp((side < 2 ? x : -x) / limit, -1, 1),
    cutHeight: clamp((a.cutHeight ?? 2.14) + dy, 1.15, Math.min(6, a.h - 0.31)),
  }
}

export function archCut(a: Item) {
  if (!a.carve || !canCarve(a)) return
  const across = a.carve === 'Side'
  const span = across ? a.d : a.w
  const radius = Math.min((span - 0.65) / 2, (a.cutWidth ?? 1.86) / 2)
  const center = (a.cutOffset ?? 0) * (span / 2 - radius - 0.31)
  const crown = Math.min(a.h - 0.31, a.cutHeight ?? 2.14)
  const rise = Math.min(crown * 0.45, radius * 0.86)
  return { across, center, radius, crown, rise, depth: across ? a.w : a.d }
}
export type ArchCut = NonNullable<ReturnType<typeof archCut>>

export function inMouth(cut: ArchCut | undefined, side: number, x: number, pad: number) {
  return (
    !!cut &&
    side % 2 === Number(cut.across) &&
    Math.abs((side < 2 ? x : -x) - cut.center) < cut.radius + pad
  )
}

// Subtract a convex barrel from every skin, beam and course. The soffit
// and outer voussoirs use the same arc segmentation as the cutting planes.
export function carve(b: Batch, l: Batch, cut: ArchCut, bottom: number, finish: Tint, projection: number) {
  const { across, center, radius: r, crown, rise, depth } = cut
  const spring = crown - rise
  const planes: Parameters<typeof trim>[1] = []
  function plane(x: number, y: number, k: number) {
    planes.push(across ? [0, y, -x, k - x * center] : [x, y, 0, k - x * center])
  }
  plane(1, 0, -r)
  plane(-1, 0, -r)
  const count = arcSegments(r)
  for (let i = 0; i < count; i++) {
    const t = ((i + 0.5) * Math.PI) / count
    const y = Math.sin(t) / rise
    plane(Math.cos(t) / r, y, -Math.cos(Math.PI / (2 * count)) - y * spring)
  }
  for (const m of [b, l]) {
    m.part('cut:gate', 'stone')
    trim(m, planes)
  }
  b.place(0, 0, 0, across ? Math.PI / 2 : 0)
  const length = depth + 2 * projection
  vault(b, center, crown, r, rise, length, finish, 'gate', false)
  for (const s of [-1, 1]) {
    const x = center + s * (r + 0.086)
    b.part('pier:gate' + s, 'stone')
    b.box(x, (spring - bottom) / 2, 0, 0.18, spring + bottom, length, tone(finish, 0.63))
    const n = Math.ceil((spring + bottom) / 0.28)
    for (const edge of [-1, 1]) {
      for (let i = 0; i < n; i++) {
        const h = (spring + bottom) / n
        b.stone(
          i + s,
          x,
          spring - h * (i + 0.5),
          (edge * length) / 2,
          0.21 + (i % 2) * 0.047,
          h - 0.008,
          0.22,
          tone(finish, 0.88 + 0.125 * Math.sin(i * 9 + s)),
        )
      }
      b.box(x, spring - 0.037, (edge * length) / 2, 0.31, 0.105, 0.29, finish)
    }
  }
  b.place()
}
