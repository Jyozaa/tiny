import { vault, arcSegments } from './arch'
import { trim } from './join'
import { Batch, V, type Vec, tone, type Tint } from './mesh'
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
    cutBack: side >= 2,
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
  const depth = across ? a.w : a.d
  const mouth = a.cutDepth === undefined ? 0 : a.cutBack ? -1 : 1
  const reach = Math.min(a.cutDepth ?? depth, depth - 0.51)
  return { across, center, radius, crown, rise, depth, mouth, reach }
}
export type ArchCut = NonNullable<ReturnType<typeof archCut>>

export function carvedSide(cut: ArchCut, side: number) {
  return side % 2 === Number(cut.across) && (!cut.mouth || cut.mouth === (side < 2 ? 1 : -1))
}

export function inMouth(cut: ArchCut | undefined, side: number, x: number, pad: number) {
  return !!cut && carvedSide(cut, side) && Math.abs((side < 2 ? x : -x) - cut.center) < cut.radius + pad
}

// Subtract a convex barrel from every skin, beam and course. The soffit
// and outer voussoirs use the same arc segmentation as the cutting planes.
export function carve(
  b: Batch,
  l: Batch,
  cut: ArchCut,
  bottom: number,
  finish: Tint,
  projection: number,
  door: Tint = '#775741',
) {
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
  const { mouth, reach } = cut
  const stop = mouth * (depth / 2 - reach)
  if (mouth) planes.push(across ? [-mouth, 0, 0, stop * mouth] : [0, 0, -mouth, stop * mouth])
  for (const m of [b, l]) {
    m.part('cut:gate', 'stone')
    trim(m, planes)
  }
  const length = mouth ? reach + projection : depth + 2 * projection
  const mid = stop + (mouth * length) / 2
  for (const m of [b, l]) m.place(across ? mid : 0, 0, across ? 0 : mid, across ? Math.PI / 2 : 0)
  vault(b, center, crown, r, rise, length, finish, 'gate', false, mouth)
  if (mouth) {
    // Fit the inset gate inside the surviving return. Reversing the
    // entrance mirrors the cut and keeps the hardware on the outside.
    const z = -mouth * (length / 2 - 0.056)
    const count = 2 * Math.ceil(r / 0.172)
    b.part('recess:door', 'timber', 0.12)
    b.box(center, (crown - bottom) / 2, z - 0.042 * mouth, r * 2, crown + bottom, 0.07, '#483529')
    for (let i = 0; i < count; i++) {
      const x = ((i + 0.5) / count - 0.5) * 2 * r
      const top = spring + rise * Math.sqrt(Math.max(0, 1 - (x / r) ** 2))
      b.box(
        center + x,
        (top - bottom) / 2,
        z,
        (2 * r) / count - 0.011,
        top + bottom,
        0.065,
        tone(door, 0.91 + 0.13 * Math.cos(i * 81)),
      )
    }
    for (const side of [-1, 1]) {
      for (const height of [0.21, 0.81])
        b.box(
          center + side * r * 0.62,
          spring * height,
          z + mouth * 0.05,
          r * 0.75,
          0.063,
          0.045,
          '#433731',
        )
      b.blob(center + side * r * 0.21, spring * 0.54, z + mouth * 0.08, 0.061, 0.063, 0.06, '#dba955')
    }
  }
  for (const s of [-1, 1]) {
    const x = center + s * (r + 0.086)
    b.part('pier:gate' + s, 'stone')
    b.box(x, (spring - bottom) / 2, 0, 0.18, spring + bottom, length, tone(finish, 0.63))
    const n = Math.ceil((spring + bottom) / 0.28)
    for (const edge of [-1, 1]) {
      if (mouth && edge !== mouth) continue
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
  // A single shielded lantern at the mouth gives the arch a pool of
  // light at dusk. Leave the centre of the walking line unobstructed.
  let lamp: Vec | undefined
  if (r >= 0.69 && spring >= 0.91 && length >= 0.67) {
    const side = mouth || 1
    const x = center - side * (r - 0.113),
      y = Math.min(1.53, spring - 0.08),
      z = side * (length / 2 - 0.31)
    b.part('gate:lantern', 'timber', 0.18)
    l.part('gate:glass', 'glass', 0.18)
    l.box(x, y, z, 0.119, 0.204, 0.119, '#ffbc58')
    for (const end of [-1, 1]) {
      b.box(x, y + 0.109 * end, z, 0.177, 0.039, 0.177, '#624735')
      b.box(x + 0.062 * end, y, z + 0.061 * side, 0.016, 0.225, 0.017, '#4b3831')
    }
    b.box(x - 0.06 * side, y + 0.19, z, 0.164, 0.049, 0.039, '#594337')
    b.box(x, y + 0.155, z, 0.023, 0.06, 0.023, '#594337')
    lamp = new V(x + 0.17 * side, y, z + 0.07 * side).applyMatrix4(b.frame)
  }
  b.place()
  l.place()
  return lamp
}
