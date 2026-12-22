import { pitched, ridge } from '../src/roof'
import { roofSeat } from '../src/join'
import { wing } from '../src/design'
import { expect, it } from 'vitest'
import { Mesh, Raycaster, Vector3 } from 'three'
import { make, createWorld, schema, globalPoint } from '../src/world'
import { courseBlocks, skin } from '../src/facade'
import { positionFit, defaultFit, layout, entrance } from '../src/context'
import { Batch, dispose } from '../src/mesh'
import { solid } from '../src/light'
import { Field } from '../src/field'
import { architecture } from '../src/architecture'
import { facadeSlot } from '../src/grips'

it('retains joints through an extension and only cuts the blocks touching a reveal', () => {
  const cut = { x: 0.3, half: 0.425, bottom: 0.55, spring: 1.33, rise: 0 }
  const row = (w: number, holes: (typeof cut)[]) => courseBlocks(w, 423, 2, 0.6, 0.84, holes)
  const wall = row(5, [])
  const wide = row(7, [])
  for (const b of wall.slice(0, -1)) {
    expect(wide[b.key].left).toBeCloseTo(b.left - 1)
    expect(wide[b.key].right).toBeCloseTo(b.right - 1)
  }
  const split = row(5, [cut])
  expect(split.filter((b) => b.left < -0.4)).toContainEqual(wall[0])
  expect(split.every((b) => b.right <= cut.x - cut.half || b.left >= cut.x + cut.half)).toBe(true)
  expect(courseBlocks(5, 423, 2, 0.2, 0.4, [cut])).toEqual(wall)
})

it('leaves a true curved opening below the arch and intact spandrels above', () => {
  const b = new Batch()
  skin(b, [{ x: 0, half: 0.4, bottom: 0, spring: 1, rise: 0.4 }], 4, 0, 2, 0, '#ffffff', 0.2)
  const face = b.mesh(solid)
  const hits = (x: number, y: number) =>
    new Raycaster(new Vector3(x, y, 1), new Vector3(0, 0, -1)).intersectObject(face).length
  expect(hits(0, 1.29)).toBe(0)
  expect(hits(0.36, 1.29)).toBeGreaterThan(0)
  expect(hits(0.2, 0.1)).toBe(0)
  expect(hits(-0.52, 0.2)).toBeGreaterThan(0)
  dispose(face)
})

it('puts the actual pane behind the outer surface with no intervening stone or plaster', () => {
  for (const finish of ['Timber', 'Masonry', 'Lime'] as const) {
    const a = make('Cottage', 0, 0, {
      seed: 14,
      finish,
      w: 5,
      h: 2.62,
      bays: { 0: 'Window' },
      fittings: { 0: { ...defaultFit, along: -0.27, style: 'Cross' } },
    })
    const obj = architecture(a, new Field([a]))
    obj.updateMatrixWorld()
    const ray = new Raycaster(new Vector3(-1.24, obj.position.y + 1.31, 5), new Vector3(0, 0, -1))
    const hit = ray.intersectObject(obj)[0]
    expect((hit.object as Mesh).material).toHaveProperty('name', 'glass')
    expect(hit.point.z).toBeLessThan(a.d / 2 - 0.06)
    dispose(obj)
  }
})

it('resolves manual contacts and reserves a free fitting even if the owner bay disappears', () => {
  const a = make('Cottage', 0, 0, {
    seed: 4,
    w: 6,
    angle: 37,
    bays: { 30: 'Window', 10: 'Door' },
    fittings: { 10: { ...defaultFit, along: 0 } },
  })
  const fit = positionFit(a, 30, { ...defaultFit, along: 0.04 }, -1)
  expect(fit.along! * a.w).toBeGreaterThan(1.12)
  a.fittings![30] = fit
  const shrunk = { ...a, w: 3.9, fittings: { ...a.fittings, 30: { ...fit, along: 0.32 } } }
  const saved = schema.parse(JSON.parse(JSON.stringify({ ...createWorld(), items: [shrunk] }))).items[0]
  const row = layout(saved, 0, 0, -1)
  expect(row.find((o) => o.id === 30)?.kind).toBe('Window')
  const hit = globalPoint(saved, 0.32 * saved.w, saved.d / 2)
  expect(facadeSlot(saved, hit.x, 1, hit.z).id).toBe(30)
  expect(entrance(saved, new Field([saved]))).toBe(-1)
})

it('keeps legacy offsets and dormant bays until a player explicitly relocates them', () => {
  const a = make('Cottage', 0, 0, {
    w: 6,
    fittings: { 0: { ...defaultFit, x: 0.1 }, 30: { ...defaultFit, x: 0.12 } },
  })
  expect(layout(a, 0, 0, -1)[0].x).toBeCloseTo(-2.15)
  expect(layout({ ...a, w: 3 }, 0, 0, -1).some((o) => o.id === 30)).toBe(false)
  expect(layout(a, 0, 0, -1)[3].x).toBeCloseTo(2.37)
})

it('makes a small adjustment to an automatic door before changing the entrance bay', () => {
  const a = make('Cottage', 0, 0, {
    seed: 314159,
    w: 4.25,
    bays: { 0: 'Window' },
    fittings: { 0: { ...defaultFit, along: -0.266, width: 1.187 } },
  })
  const auto = entrance(a, new Field([a]))
  expect(auto).toBe(10)
  const row = layout(a, 0, 0, auto)
  expect(row[1].x).toBeGreaterThan(0)
  expect(row[1].x).toBeLessThan(0.2)
  expect(row.map((o) => o.kind)).toEqual(['Window', 'Door', 'Window'])
})

it('returns a flush wing verge to its rotated supporting wall, without clipping independent roofs', () => {
  for (const side of [0, 1, 2, 3]) {
    const a = make('Cottage', 0, 0, { angle: 37, w: 5, d: 4, h: 4.05 })
    const p = globalPoint(a, [2, 5, -2, -5][side], [5, 2, -5, -2][side])
    const b = wing(a, make('Cottage', 0, 0), p)
    const seat = roofSeat(b, a, 0, 0)!
    expect(seat.x).toBeCloseTo(-b.w / 2 + 0.24)
    expect(seat.end - seat.start).toBeGreaterThanOrEqual(b.d)
    expect(roofSeat({ ...b, support: undefined }, a, 0, 0)).toBeUndefined()
    expect(roofSeat({ ...b, pitch: 6 }, a, 0, 0)).toBeUndefined()
    const obj = architecture(b, new Field([a, b]))
    const roof = (obj.children[1] as Mesh).geometry
    expect(roof.userData.parts.some((p: { id: string }) => p.id === 'flashing')).toBe(true)
    let min = Infinity
    for (const k of roof.index!.array) min = Math.min(min, roof.attributes.position.getX(k))
    expect(min).toBeGreaterThanOrEqual(seat.x - 0.012)
    expect(min).toBeLessThan(seat.x + 0.03)
    dispose(obj)
  }
})

it('retains a flower box when a narrower bay can no longer carry shutters', () => {
  const cottage = make('Cottage', 0, 0, {
    seed: 11,
    finish: 'Timber',
    bays: { 0: 'Window', 10: 'Blank', 20: 'Blank' },
    fittings: { 0: { ...defaultFit, along: -1 / 3 } },
  })
  const hasBox = (w: number) => {
    const a = { ...cottage, w }
    const obj = architecture(a, new Field([a]))
    const parts = (obj.children[0] as Mesh).geometry.userData.parts
    const present = parts.some((part: { id: string }) => part.id === 'box:bay0Window')
    dispose(obj)
    return present
  }
  expect(hasBox(4.2)).toBe(true)
  expect(hasBox(3.66)).toBe(true)
})

it('stops widening a manual opening at its last available clearance', () => {
  const a = make('Cottage', 0, 0, {
    w: 2.65,
    bays: { 0: 'Window', 10: 'Door' },
    fittings: { 0: { ...defaultFit, along: -0.69 / 2.65 }, 10: { ...defaultFit, along: 0.5 / 2.65 } },
  })
  const fit = positionFit(a, 0, { ...a.fittings![0], width: 1.35 }, -1)
  expect(fit.width).toBeGreaterThan(1)
  expect(fit.width).toBeLessThan(1.1)
  a.fittings![0] = fit
  expect(layout(a, 0, 0, -1).map((slot) => slot.kind)).toEqual(['Window', 'Door'])
})

it('adds roof tiles at the eave and verge without redistributing finished courses', () => {
  const read = (w: number, d: number) => {
    const roof = new Batch()
    const a = make('Cottage', 0, 0, { w, d, seed: 32, pitch: 2, curve: 0, profile: 'Gable' })
    pitched(a, roof)
    const part = roof.parts.find((p) => p.id === 'tile1:3:5')!
    const u = roof.xyz[part.start] - ridge(a)
    return {
      colour: roof.rgb.slice(part.start, part.end),
      along: roof.xyz[part.start + 2] + d / 2 + a.eaves,
      run: (u * Math.hypot(w / 2 + a.eaves, a.pitch)) / (w / 2 + a.eaves),
      count: roof.parts.filter((p) => p.id.startsWith('tile')).length,
    }
  }
  const first = read(4.25, 3.46)
  for (const next of [read(4.25, 3.94), read(5.79, 3.46), read(7.6, 8.6)]) {
    expect(next.count).toBeGreaterThan(first.count)
    expect(next.along).toBeCloseTo(first.along, 6)
    expect(next.run).toBeCloseTo(first.run, 6)
    expect(next.colour).toEqual(first.colour)
  }
})

it('moves the sheltered border with its wall, respecting the door and terrain', () => {
  const a = make('Cottage', 0, 0, { angle: 29, w: 4.25, d: 3.46 })
  const f = new Field([a])
  const obj = architecture(a, f)
  f.reserve(obj.userData.treads)
  const at = globalPoint(a, 1.55, a.d / 2 + 0.45)
  expect(f.at(at.x, at.z).garden).toBeGreaterThan(0.85)
  expect(f.at(at.x, at.z).blocked).toBe(false)
  const door = globalPoint(a, 0, a.d / 2 + 0.45)
  expect(f.at(door.x, door.z).blocked).toBe(true)
  expect(new Field([{ ...a, x: 10 }]).at(at.x, at.z).garden).toBe(0)
  expect(new Field([{ ...a, passage: true }]).at(at.x, at.z).garden).toBe(0)
  dispose(obj)
})
