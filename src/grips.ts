import { type PerspectiveCamera } from 'three'
import { V } from './mesh'
import { angle, boundary, building, clamp, globalPoint, type Item } from './world'
import type { Field } from './field'

const names = {
  w: 'Width',
  d: 'Depth',
  h: 'Height',
  lift: 'Elevation',
  pitch: 'Roof rise',
  angle: 'Rotate',
  eaves: 'Overhang',
  curve: 'Roof bow',
  thickness: 'Thickness',
}
export type Grip = keyof typeof names
export function reshape(a: Item, key: Grip, dx: number, dy: number, scale: number): Item {
  const x = dx * scale,
    y = -dy * scale
  const ranges: Record<Grip, [number, number, number]> = {
    w: [x * 1.6, building(a) ? 1.9 : 0.55, 9],
    d: [-dy * scale * 1.9, 1.9, 9],
    h: [y, boundary(a) ? 0.45 : a.flat ? 0.55 : 1.9, boundary(a) ? 4 : 10],
    lift: [y, 0, 4],
    pitch: [y, 0.45, 5],
    eaves: [x * 0.36, 0.08, 0.8],
    curve: [y * 0.17, -0.32, 0.5],
    thickness: [x * 0.22, 0.55, 1.85],
    angle: [dx * 0.68, -360, 360],
  }
  const [change, lo, hi] = ranges[key]
  const value = key === 'angle' ? (a.angle + change) % 360 : clamp(a[key] + change, lo, hi)
  return { ...a, [key]: value, ...(a.kind === 'Tower' && key === 'w' ? { d: value } : {}) }
}
export function gripHTML(a: Item) {
  const list: Grip[] = building(a)
    ? [
        'w',
        ...(a.kind === 'Tower' ? [] : (['d'] as Grip[])),
        'h',
        'lift',
        'angle',
        ...(a.flat ? [] : (['pitch', 'eaves', 'curve'] as Grip[])),
      ]
    : boundary(a)
      ? ['h', 'thickness']
      : ['w']
  return list
    .map((key) => {
      const label = names[key]
      const paths: Record<Grip, string> = {
        w: 'M3 12H21M8 7l-5 5 5 5m8-10 5 5-5 5',
        d: 'M6 18 18 6M10 6h8v8M6 10v8h8',
        angle: 'M5 7a8 8 0 1 1-1 8M4 3v6h6',
        pitch: 'M4 14l8-9 8 9M12 6v14',
        lift: 'M4 20h16M12 16V4M6 10l6-6 6 6',
        h: 'M12 3v18M7 8l5-5 5 5M7 16l5 5 5-5',
        curve: 'M3 17Q6 5 21 6M3 17h18',
        eaves: 'M4 6h16M4 6v12M20 6v12m-4-4 4 4 4-4',
        thickness: 'M5 4v16M19 4v16M2 12h20',
      }
      return `<button class="grip" data-grip="${key}" aria-label="Drag ${label.toLowerCase()}" title="${label}" style="cursor:${['h', 'lift', 'pitch', 'curve', 'd'].includes(key) ? 'ns' : 'ew'}-resize"><svg viewBox="0 0 24 24" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke="currentColor"><path d="${paths[key]}"/></svg></button>`
    })
    .join('')
}
// Anchor at projected silhouette extrema. Keep controls in screen pixels at any zoom.
export function projectGrips(a: Item, camera: PerspectiveCamera, f: Field) {
  const nodes = document.querySelectorAll<HTMLElement>('[data-grip]')
  if (!nodes.length) return
  const p = a.points[Math.floor(a.points.length / 2)] ?? a
  const base = building(a) ? f.base(a).y : f.height(p)
  function at(x: number, y: number, z: number) {
    const q = globalPoint({ ...a, x: p.x, z: p.z }, x, z),
      v = new V(q.x, base + y, q.z).project(camera)
    return [((1 + v.x) * innerWidth) / 2, ((1 - v.y) * innerHeight) / 2]
  }
  const corners = [-1, 1].flatMap((i) => [-1, 1].map((j) => at(i * a.w * 0.5, 0, j * a.d * 0.5)))
  const [x, y] = at(0, 0, 0),
    top = at(0, a.h, 0)[1],
    apex = at(0, a.h + (a.flat ? 0 : a.pitch), 0)[1]
  const right = Math.max(x + 48, ...corners.map((v) => v[0])) + 14,
    left = Math.min(x - 48, ...corners.map((v) => v[0])) - 14
  const bottom = Math.max(y + 23, ...corners.map((v) => v[1])) + 9
  const positions: Record<Grip, number[]> = {
    w: [right, (y + top) * 0.5],
    d: [left, bottom],
    angle: [right, bottom],
    lift: [x, bottom],
    h: [left, top],
    pitch: [x, apex - 17],
    curve: [(x + right) * 0.5, apex - 3],
    eaves: [right, top - 18],
    thickness: [x + 56, y - 15],
  }
  if (boundary(a)) positions.h = [x, top - 22]
  if (!building(a)) positions.w = [x + 42, y]
  const occupied: number[][] = []
  for (const node of nodes) {
    let [u, v] = positions[node.dataset.grip as Grip]
    const pad = innerWidth < 580 ? 23 : 32
    u = clamp(u, pad, innerWidth - pad)
    v = clamp(v, 78, innerHeight - (innerWidth <= 850 ? 204 : 188))
    const start = v
    for (let n = 0; n < 12 && occupied.some(([i, j]) => Math.hypot(i - u, j - v) < 36); n++) {
      const step = Math.ceil((n + 1) / 2) * 38
      const candidate = start + step * (n % 2 ? 1 : -1)
      if (candidate >= 74 && candidate <= innerHeight - 178) v = candidate
    }
    occupied.push([u, v])
    node.style.left = u + 'px'
    node.style.top = v + 'px'
  }
}
export function facadeSlot(a: Item, x: number, y: number, z: number) {
  const tower = a.kind === 'Tower'
  const t = angle(a),
    dx = x - a.x,
    dz = z - a.z,
    u = dx * Math.cos(t) - dz * Math.sin(t),
    v = dx * Math.sin(t) + dz * Math.cos(t)
  const side = Math.abs(u / a.w) > Math.abs(v / a.d) ? (u > 0 ? 1 : 3) : v > 0 ? 0 : 2
  const width = side % 2 ? a.d : a.w
  const offset = [u, -v, -u, v][side]
  let count = tower ? 1 : Math.max(1, Math.floor(width / 1.35))
  if (!tower && !side && count === 2 && width >= 3.51) count = 3
  const levels = Math.max(1, Math.floor(a.h / 1.8))
  const level = clamp(Math.floor((y / a.h) * levels), 0, levels - 1),
    bay = clamp(Math.floor((offset / width + 0.5) * count), 0, count - 1)
  return {
    id: tower ? side * 10 + level : side * 100 + bay * 10 + level,
    level,
    door: !side && !level && bay === Math.floor(count / 2),
  }
}
