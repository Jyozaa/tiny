import { layout } from './context'
import { bays, floors, address } from './design'
import { anchor, constrain } from './spatial'
export type Region = 'Shape' | 'Roof' | 'Base'
import { type PerspectiveCamera } from 'three'
import { V } from './mesh'
import { angle, boundary, building, clamp, globalPoint, type Item } from './world'
import type { Field } from './field'

const names = {
  w: 'Width',
  left: 'Left edge',
  back: 'Back edge',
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
  if (key === 'left' || key === 'back') return constrain(a, key, scale * (key === 'left' ? -dx : -dy))
  const x = dx * scale,
    y = -dy * scale
  const ranges: Record<Grip, [number, number, number]> = {
    left: [-x, 1.8, 12],
    back: [y, 1.8, 12],
    w: [x * 1.6, building(a) ? 1.8 : 0.55, 12],
    d: [-dy * scale * 1.9, 1.8, 12],
    h: [y, boundary(a) ? 0.45 : a.flat ? 0.55 : 1.9, boundary(a) ? 4 : 10],
    lift: [y, 0, 5],
    pitch: [y, 0.45, 6],
    eaves: [x * 0.36, 0.08, 0.8],
    curve: [y * 0.17, -0.32, 0.5],
    thickness: [x * 0.22, 0.55, 1.85],
    angle: [dx * 0.68, -360, 360],
  }
  const [change, lo, hi] = ranges[key]
  const value = key === 'angle' ? (a.angle + change) % 360 : clamp(a[key] + change, lo, hi)
  return { ...a, [key]: value, ...(a.kind === 'Tower' && key === 'w' ? { d: value } : {}) }
}
export function gripHTML(a: Item, region: Region = 'Shape') {
  const list: Grip[] = building(a)
    ? region === 'Roof'
      ? a.flat
        ? ['h']
        : ['pitch', 'eaves', 'curve']
      : region === 'Base'
        ? ['lift', 'angle']
        : a.kind === 'Tower'
          ? ['w', 'h', 'angle']
          : ['w', 'left', 'd', 'back', 'h', 'angle']
    : boundary(a)
      ? ['h', 'thickness']
      : ['w']
  return list
    .map((key) => {
      const label = names[key]
      const paths: Record<Grip, string> = {
        left: 'M3 12H21M8 7l-5 5 5 5',
        back: 'M12 3V21M7 8l5-5 5 5',
        w: 'M3 12H21M8 7l-5 5 5 5m8-10 5 5-5 5',
        d: 'M12 3V21M7 8l5-5 5 5M7 16l5 5 5-5',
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
  const [x, y] = at(0, 0, 0)
  const panel = document.querySelector('.inspect.compact')?.getBoundingClientRect()
  const occupied: number[][] = []
  for (const node of nodes) {
    const key = node.dataset.grip as Grip
    let u = x + (key === 'thickness' ? 56 : key === 'w' ? 42 : 0),
      v = key === 'h' ? at(0, a.h, 0)[1] - 22 : y - 15
    if (building(a)) {
      const q = anchor(a, key, base),
        pr = q.clone().project(camera)
      u = ((pr.x + 1) * innerWidth) / 2
      v = ((1 - pr.y) * innerHeight) / 2
      if (['w', 'left', 'back', 'd', 'eaves'].includes(key)) {
        const center = at(0, q.y - base, 0)
        const t = Math.atan2(v - center[1], u - center[0])
        u += Math.cos(t) * 18
        v += Math.sin(t) * 18
        node.querySelector('svg')!.style.transform =
          'rotate(' + (t - (['d', 'back'].includes(key) ? Math.PI / 2 : 0)) + 'rad)'
        node.style.cursor = Math.abs(Math.cos(t)) > 0.71 ? 'ew-resize' : 'ns-resize'
      } else v += key === 'lift' ? 20 : key === 'angle' ? 10 : -18
    }
    const pad = innerWidth < 580 ? 23 : 32
    u = clamp(u, pad, innerWidth - pad)
    const maxY =
      panel && u > panel.left - 22 && u < panel.right + 22
        ? panel.top - 24
        : innerHeight - (innerWidth <= 850 ? 152 : 110)
    v = clamp(v, 78, maxY)
    const start = v
    for (let n = 0; n < 12 && occupied.some(([i, j]) => Math.hypot(i - u, j - v) < 36); n++) {
      const step = Math.ceil((n + 1) / 2) * 38
      const candidate = start + step * (n % 2 ? 1 : -1)
      if (candidate >= 74 && candidate <= maxY) v = candidate
    }
    occupied.push([u, v])
    node.style.left = u + 'px'
    node.style.top = v + 'px'
  }
}
export function facadeSlot(a: Item, x: number, y: number, z: number) {
  const t = angle(a),
    dx = x - a.x,
    dz = z - a.z,
    u = dx * Math.cos(t) - dz * Math.sin(t),
    v = dx * Math.sin(t) + dz * Math.cos(t)
  const side = Math.abs(u / a.w) > Math.abs(v / a.d) ? (u > 0 ? 1 : 3) : v > 0 ? 0 : 2
  const width = side % 2 ? a.d : a.w
  const offset = [u, -v, -u, v][side]
  const count = bays(a, side),
    levels = floors(a)
  const level = clamp(Math.floor((y / a.h) * levels), 0, levels - 1),
    bay = clamp(Math.floor((offset / width + 0.5) * count), 0, count - 1)
  const owner =
    a.kind !== 'Tower' && a.fittings
      ? layout(a, side, level, -1).find(
          (o) =>
            o.kind !== 'Blank' &&
            a.fittings?.[o.id]?.along !== undefined &&
            Math.abs(offset - o.x) < o.half + 0.08,
        )
      : undefined
  return {
    side,
    along: clamp(offset / width, -0.5, 0.5),
    bay,
    offset: offset - ((bay + 0.5 - count / 2) * width) / count,
    id: owner ? owner.id : address(a, side, bay, level),
    level,
    door: !side && !level && bay === Math.floor(count / 2),
  }
}

// Local coordinates of the generated opening, including the upper storey
// projection. Obstructed fittings have no anchors and cannot show grips.
export type OpeningAnchor = {
  center: InstanceType<typeof V>
  widthOrigin: InstanceType<typeof V>
  width: InstanceType<typeof V>
  height: InstanceType<typeof V>
}
export type SizeKey = 'width' | 'height'
export function fittingHTML() {
  return ['width', 'height']
    .map(
      (key) =>
        `<button class="grip fitting" data-size="${key}" aria-label="Drag opening ${key}" title="Opening ${key}" hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12H21M8 7l-5 5 5 5M16 7l5 5-5 5"/></svg></button>`,
    )
    .join('')
}

export function projectFitting(
  obj: import('three').Object3D | undefined,
  id: number,
  camera: PerspectiveCamera,
) {
  const nodes = document.querySelectorAll<HTMLButtonElement>('[data-size]')
  if (!nodes.length) return
  const anchor: OpeningAnchor | undefined = obj?.userData.openings?.get(id)
  const project = (v: InstanceType<typeof V>) => {
    const p = v.clone().applyMatrix4(obj!.matrixWorld).project(camera)
    return new V(((p.x + 1) * innerWidth) / 2, ((1 - p.y) * innerHeight) / 2, p.z)
  }
  const panel = document.querySelector('.surface.inspect')?.getBoundingClientRect()
  for (const node of nodes) {
    if (!anchor) {
      node.hidden = true
      continue
    }
    const key = node.dataset.size as SizeKey
    const center = project(key === 'width' ? anchor.widthOrigin : anchor.center),
      point = project(anchor[key])
    const dx = point.x - center.x,
      dy = point.y - center.y
    const length = Math.hypot(dx, dy)
    const angle = Math.atan2(dy, dx)
    const distance = Math.max(31, length + 19)
    const x = center.x + distance * Math.cos(angle),
      y = center.y + distance * Math.sin(angle)
    node.hidden =
      length < 2 ||
      Math.abs(point.z) > 1 ||
      x < 15 ||
      x > innerWidth - 15 ||
      y < 74 ||
      y > innerHeight - 100 ||
      !!(panel && x > panel.left - 16 && y > panel.top - 16 && y < panel.bottom + 16)
    if (node.hidden) continue
    node.style.left = x + 'px'
    node.style.top = y + 'px'
    node.querySelector('svg')!.style.transform = 'rotate(' + angle + 'rad)'
    node.dataset.axis = String(angle)
    node.dataset.radius = String(length)
  }
}
