import { Batch, V, tone } from './mesh'
import { sweep } from './shape'
import { clay } from './roof'
import { tau, type Item } from './world'

export const towers = ['Spire', 'Battlement', 'Watchtower', 'Belfry'] as const
export type TowerStyle = (typeof towers)[number]
export function towerStyle(a: Item, style: TowerStyle) {
  if (style === 'Spire') return a
  const belfry = style === 'Belfry'
  const width = belfry ? 3.27 : style === 'Watchtower' ? 2.74 : 3.84
  return {
    ...a,
    w: width,
    d: width,
    h: belfry ? 4.05 : style === 'Watchtower' ? 4.51 : 3.86,
    flat: style === 'Battlement',
    pitch: belfry ? 3.23 : 3.66,
    crown: style === 'Battlement' ? undefined : style,
    wall: belfry ? '#efd6aa' : a.wall,
    roof: belfry ? '#668881' : '#a6583c',
    finish: belfry ? ('Lime' as const) : ('Masonry' as const),
    eaves: belfry ? 0.31 : 0.48,
  }
}

// An open octagonal gallery starts at the old coping datum. Divide the
// existing pitch budget between the gallery and cap so grips track the tip.
export function gallery(a: Item, b: Batch) {
  const bell = a.crown === 'Belfry'
  const oak = a.timber ?? '#855637',
    trim = a.trim ?? '#dfc8aa',
    tile = clay(a)
  const tall = a.pitch * (bell ? 0.48 : 0.38)
  const cap = a.h + tall,
    rise = a.pitch - tall
  const rad = Math.min(a.w, a.d) / 2
  const r = rad + (bell ? -0.09 : Math.min(a.eaves * 0.65, 0.34))
  const count = 8,
    span = 2 * r * Math.sin(Math.PI / count)
  const ring = (i: number, y: number, scale = 1) => {
    const t = (i * tau) / count
    return new V(scale * r * Math.sin(t), y, scale * r * Math.cos(t))
  }
  b.part('gallery', bell ? 'stone' : 'timber', 0.1)
  for (let i = 0; i < count; i++) {
    const base = ring(i, a.h),
      top = ring(i, cap)
    b.face(new V(0, a.h + 0.013, 0), ring(i, a.h + 0.013), ring(i + 1, a.h + 0.013), tone(oak, 0.78))
    b.beam(base, ring(i + 1, a.h), 0.16, 0.16, bell ? trim : oak)
    b.beam(top, ring(i + 1, cap), 0.15, 0.16, bell ? trim : oak)
    b.beam(base, top, bell ? 0.22 : 0.113, bell ? 0.22 : 0.113, bell ? trim : oak)
    if (bell) {
      b.stone(i, base.x, a.h + 0.09, base.z, 0.31, 0.18, 0.31, trim)
      b.stone(i, top.x, cap - tall * 0.26, top.z, 0.29, 0.105, 0.29, trim)
      for (let j = 0; j < 9; j++) {
        const arc = (k: number) =>
          ring(i, cap - 0.26 * tall)
            .lerp(ring(i + 1, cap - 0.26 * tall), k / 9)
            .setY(cap - 0.26 * tall + 0.218 * tall * Math.sin((k * Math.PI) / 9))
        const u = arc(j),
          v = arc(j + 1)
        b.face(u, v, v.clone().setY(cap), a.wall, u.clone().setY(cap))
        b.beam(u, v, 0.102, 0.17, tone(trim, j % 2 ? 0.95 : 1.06))
      }
    } else {
      b.beam(ring(i, a.h - 0.54, (rad - 0.035) / r), base, 0.15, 0.14, oak)
      const rail = ring(i, a.h + 0.4 * tall),
        next = ring(i + 1, rail.y)
      b.beam(rail, next, 0.087, 0.087, tone(oak, 1.24))
      for (let j = 1; j < Math.ceil(span / 0.24); j++) {
        const p = rail.clone().lerp(next, j / Math.ceil(span / 0.24))
        b.beam(p, p.clone().setY(a.h), 0.056, 0.064, oak)
      }
      for (const s of [-1, 1])
        b.beam(ring(i, cap - 0.26 * tall), top.clone().lerp(ring(i + s, cap), 0.31), 0.077, 0.098, oak)
    }
  }
  if (bell) {
    const size = Math.min(rad * 0.48, 0.38 * tall)
    b.part('bell', 'stone', 0.17)
    b.beam(new V(0, cap, 0), new V(0, cap - tall * 0.64, 0), 0.121, 0.12, '#51392e')
    sweep(
      b,
      [
        [0, 1],
        [0.11, 1.05],
        [0.21, 0.82],
        [0.92, 0.62],
        [1.12, 0.51],
        [1.22, 0.16],
      ].map(([h, w]) => [new V(0, cap - 0.75 * tall + h * size, 0), size * w]),
      '#ac763a',
      16,
    )
    b.blob(0, cap - 0.78 * tall, 0, size * 0.18, size * 0.24, size * 0.18, '#674a34')
  }
  b.part('gallery-cap', 'tile', 0.21)
  const courses = Math.max(5, Math.ceil(rise / 0.18))
  const at = (i: number, t: number, lip = 0) => {
    const profile = bell
      ? Math.sqrt(1 - t * t) * (1 - 0.42 * t ** 4 - (a.curve - 0.14) * t * (1 - t) * 1.9)
      : 1 - t - a.curve * t * (1 - t)
    return ring(i, cap + t * rise, ((rad + a.eaves + 0.091) * profile + lip) / r)
  }
  for (let i = 0; i < count; i++) {
    b.face(new V(0, cap, 0), at(i, 0), at(i + 1, 0), tone(oak, 0.68))
    b.beam(at(i, 0), at(i + 1, 0), 0.12, 0.16, oak)
    for (let j = 0; j < courses; j++) {
      const t = j / courses,
        u = (j + 1) / courses
      const sections = bell ? 3 : Math.max(1, Math.ceil(((1 - t) * span) / 0.28))
      for (let k = 0; k < sections; k++) {
        const v = (idx: number, h: number, lip = 0) => at(i, h, lip).lerp(at(i + 1, h, lip), idx / sections)
        const A = v(k, t, 0.041),
          B = v(k + 1, t, 0.041)
        b.face(A, B, v(k + 1, u), tone(tile, 1.07 + 0.165 * Math.sin(i * 71 + j * 13 + k * 89)), v(k, u))
        b.face(A, B, v(k + 1, t), tone(tile, 0.64), v(k, t))
      }
      b.beam(at(i, t, 0.038), at(i, u, 0.038), 0.074, 0.071, tone(tile, 1.42))
    }
  }
  const y = a.h + a.pitch
  b.beam(new V(0, y - 0.11, 0), new V(0, y + 0.51, 0), 0.078, 0.08, '#584335')
  b.blob(0, y + 0.29, 0, 0.126, 0.136, 0.126, '#e7b667')
}
