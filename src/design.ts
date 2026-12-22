import { clamp, globalPoint, local, type Item, type Point } from './world'

// The same layout drives geometry, hit tests and the inspector. Keep version
// one's side/bay/floor numbering so dormant overrides reappear on expansion.
export function bays(a: Item, side: number) {
  const width = side % 2 ? a.d : a.w
  return a.kind === 'Tower' ? 1 : Math.max(!side && width >= 3.51 ? 3 : 1, Math.floor(width / 1.35))
}
export const floors = (a: Item) => Math.max(1, Math.floor(a.h / 1.8))
export function address(a: Item, side: number, bay: number, level: number) {
  return (a.kind === 'Tower' ? side * 10 : side * 100 + bay * 10) + level
}

export function footprint(a: Item, start: Point, end: Point) {
  const center = { ...a, ...start },
    p = local(center, end)
  let w = clamp(Math.abs(p.x), 1.8, 12),
    d = clamp(Math.abs(p.z), 1.8, 12)
  if (a.kind === 'Tower') w = d = Math.max(w, d)
  return {
    ...a,
    ...globalPoint(center, (Math.sign(p.x || 1) * w) / 2, (Math.sign(p.z || 1) * d) / 2),
    w,
    d,
    pitch: clamp(w * (a.kind === 'Tower' ? 0.85 : a.pitch / a.w), 1.12, 4.1),
  }
}

// The high edge of a lean-to is local -X. Place it just inside the
// supporting wall, even when the host is rotated or the cursor overshoots.
export function wing(host: Item, a: Item, p: Point) {
  const q = local(host, p),
    side = Math.abs(q.x / host.w) > Math.abs(q.z / host.d)
  const sign = Math.sign((side ? q.x : q.z) || 1)
  const normal = (side ? host.w : host.d) * 0.5
  const span = side ? host.d : host.w
  const w = clamp(Math.abs(side ? q.x : q.z) - normal + 0.24, 1.9, 6)
  const d = clamp(span * 0.77, 1.9, 4.6)
  const along = d > span ? 0 : clamp(side ? q.z : q.x, -(span - d) / 2, (span - d) / 2)
  const reach = sign * (normal + w / 2 - 0.24)
  const h = clamp(host.h * 0.57, 1.9, 3.2)
  return {
    ...a,
    ...globalPoint(host, side ? reach : along, side ? along : reach),
    w,
    d,
    h,
    angle: (host.angle + (side ? (sign === 1 ? 0 : 180) : -sign * 90)) % 360,
    pitch: clamp(host.h - h - 0.25, 0.52, 1.95),
    profile: 'Lean-to' as const,
    support: host.id,
    lift: host.lift,
    timber: host.timber,
    trim: host.trim,
    frames: host.frames,
    door: host.door,
    chimney: false,
    roof: host.roof,
    wall: host.wall,
    shutters: host.shutters,
    finish: host.finish,
  }
}
// A style just sets the initial parameters. Each part stays editable
// and a saved cottage never re-reads the palette on load.
export const cottages = [
  {
    name: 'Orchard cottage',
    w: 4.25,
    d: 3.46,
    roof: '#c67d55',
    wall: '#f1e0bf',
    shutters: '#77958a',
    finish: 'Timber',
    profile: 'Gable',
    h: 2.62,
    pitch: 2.56,
    eaves: 0.36,
    curve: 0.36,
  },
  {
    name: 'Rose house',
    w: 4.7,
    d: 4.15,
    roof: '#94604d',
    wall: '#e4ad92',
    shutters: '#68806b',
    finish: 'Lime',
    profile: 'Hip',
    h: 3.87,
    pitch: 2.13,
    eaves: 0.32,
    curve: 0.23,
  },
  {
    name: 'Slate lodge',
    w: 3.47,
    d: 3.92,
    roof: '#66788c',
    wall: '#d5c6ad',
    shutters: '#687476',
    finish: 'Masonry',
    profile: 'Gable',
    h: 4.2,
    pitch: 2.74,
    eaves: 0.24,
    curve: 0.29,
  },
  {
    name: 'Mill house',
    w: 5.48,
    d: 3.93,
    roof: '#a85f46',
    wall: '#efd197',
    shutters: '#617e90',
    finish: 'Timber',
    profile: 'Offset',
    h: 2.93,
    pitch: 2.54,
    eaves: 0.43,
    curve: 0.32,
  },
  {
    name: 'Hazel cottage',
    w: 4.77,
    d: 3.1,
    roof: '#88644b',
    wall: '#ded1b0',
    shutters: '#778e5c',
    finish: 'Timber',
    profile: 'Hip',
    h: 2.46,
    pitch: 1.64,
    eaves: 0.35,
    curve: 0.12,
  },
  {
    name: 'Clay cottage',
    w: 3.26,
    d: 3.22,
    roof: '#b8694d',
    wall: '#ebd9af',
    shutters: '#648376',
    finish: 'Lime',
    profile: 'Gable',
    h: 2.48,
    pitch: 2.21,
    eaves: 0.29,
    curve: 0.18,
  },
] as const

export function style(a: Item, choice?: number) {
  const i = a.seed === 314159 ? 5 : Math.abs((a.seed ^ (a.seed >>> 11)) % 6)
  if (a.kind === 'Tower') {
    a.wall = ['#cfc2ac', '#b2ac9c', '#d6bf9f'][i % 3]
    a.roof = ['#637689', '#556573', '#785249'][i % 3]
  } else if (a.kind === 'Cottage') {
    const index = choice ?? (i === 5 ? 0 : i === 0 ? 5 : i)
    const { roof, wall, shutters, finish, profile, h, pitch, eaves, curve, w, d } = cottages[index]
    Object.assign(a, { roof, wall, shutters, finish, profile, h, pitch, eaves, curve })
    // A chosen type gets its own footprint and detail seed. Mix keeps
    // the tool's usual dimensions and sequence for repeated placements.
    if (choice !== undefined) {
      a.w = w
      a.d = d
      a.seed = (a.seed ^ Math.imul(index, 71297)) >>> 0
    }
  }
  return a
}

// Solve the whole edit from the last committed transforms, including previews.
// Only explicit Wing links participate. Ordinary overlaps carry no constraint.
export function revise(items: Item[], edit: Item) {
  const old = items.find((a) => a.id === edit.id)
  if (!old) return [...items, edit]
  if (edit.support) {
    // Direct translation or rotation frees the wing. Stretching keeps its
    // high edge seated, including changes from the centred width slider.
    if (
      old.angle !== edit.angle ||
      (old.w === edit.w && old.d === edit.d && (old.x !== edit.x || old.z !== edit.z))
    )
      edit = { ...edit, support: undefined }
    else if (old.w !== edit.w) edit = { ...edit, ...globalPoint(old, (edit.w - old.w) * 0.5, 0) }
  }
  const changes = new Map([[edit.id, edit]])
  const queue = [old]
  for (const prior of queue) {
    const next = changes.get(prior.id)!
    if (
      prior.x === next.x &&
      prior.z === next.z &&
      prior.w === next.w &&
      prior.d === next.d &&
      prior.lift === next.lift &&
      prior.angle === next.angle
    )
      continue
    for (const child of items) {
      if (child.support !== prior.id || changes.has(child.id)) continue
      const p = local(prior, child)
      const rotation = child.angle - prior.angle
      const side = Math.abs(Math.cos((rotation * Math.PI) / 180)) > 0.5
      if (side) p.x += (Math.sign(p.x) * (next.w - prior.w)) / 2
      else p.z += (Math.sign(p.z) * (next.d - prior.d)) / 2
      // Keep the seat within the new facade after shortening the host.
      const along = side ? 'z' : 'x',
        span = side ? next.d : next.w
      const limit = Math.max(0, (span - child.d) * 0.5)
      if (span < (side ? prior.d : prior.w)) p[along] = clamp(p[along], -limit, limit)
      changes.set(child.id, {
        ...child,
        lift: clamp(child.lift + next.lift - prior.lift, 0, 5),
        ...globalPoint(next, p.x, p.z),
        angle: (rotation + next.angle) % 360,
      })
      queue.push(child)
    }
  }
  return items.map((a) => changes.get(a.id) ?? a)
}

export function without(items: Item[], id: string) {
  return items.filter((a) => a.id !== id).map((a) => (a.support === id ? { ...a, support: undefined } : a))
}
