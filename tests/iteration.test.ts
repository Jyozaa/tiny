import { it, expect } from 'vitest'
import { Mesh, Group } from 'three'
import { Field } from '../src/field'
import { architecture } from '../src/architecture'
import { Assembly } from '../src/assembly'
import { dispose, type Part } from '../src/mesh'
import { make, createWorld, home, schema, globalPoint } from '../src/world'
import { reshape, facadeSlot } from '../src/grips'
import { profile } from '../src/roof'
import { hull } from '../src/join'
import { between, route, safe } from '../src/director'
import { Stage } from '../src/scene'

it('loads saved version 1 dimensions and infers missing profile fields', () => {
  const a = make('Cottage', 2, 4, { w: 5, roof: '#fed012' })
  const old = JSON.parse(JSON.stringify(a))
  delete old.curve
  delete old.thickness
  expect(schema.parse({ ...createWorld(), items: [old] }).items[0]).toEqual(a)
})
it('keeps roof endpoints attached and facade addresses stable on rotated buildings', () => {
  const a = make('Cottage', -3, 1, { angle: 54 })
  const b = reshape(a, 'curve', 0, -50, 0.02)
  expect(profile(b, 0.5)).toBeLessThan(profile(a, 0.5))
  expect(profile(b, 0)).toBe(a.h + a.pitch)
  expect(profile(b, 1)).toBeCloseTo(a.h)
  const p = globalPoint(a, 0, a.d / 2)
  expect(facadeSlot(a, p.x, 1, p.z)).toMatchObject({ id: 10, door: true })
  const tower = reshape(make('Tower', 0, 0), 'w', 60, 0, 0.02)
  expect(tower.w).toBe(tower.d)
})
function mesh(g: Group, i = 0) {
  return g.children[i] as Mesh
}
function parts(g: Group, i = 0) {
  return mesh(g, i).geometry.userData.parts as Part[]
}
it('trims indexed roof faces against a rotated adjoining volume and suppresses buried doors', () => {
  const a = make('Cottage', 0, 0),
    b = make('Cottage', 0, 2.5, { angle: 28, h: 6 })
  const f = new Field([a, b]),
    joined = architecture(a, f),
    planes = hull(a, f.base(a).y, b, f.base(b).y)
  expect(parts(joined).some((p) => p.id === 'bay10Door')).toBe(false)
  const roof = mesh(joined, 1).geometry
  expect(roof.index!.count).toBeGreaterThan(200)
  const v = roof.attributes.position
  for (const i of new Set(roof.index!.array)) {
    const outside = planes.some(
      ([x, y, z, k]) => v.getX(i) * x + v.getY(i) * y + v.getZ(i) * z + k >= -0.00001,
    )
    if (!outside) throw Error('Buried tile vertex ' + i)
  }
})
it('retargets from displayed components on interruption and finishes on exact new geometry', () => {
  const a = make('Cottage', 0, 0, { seed: 33 }),
    b = { ...a, w: a.w + 0.015 }
  const first = architecture(a, new Field([a])),
    second = architecture(b, new Field([b]))
  const ids = (g: Group) => parts(g).map((t) => t.id)
  expect(ids(first)).toEqual(ids(second))
  const positions = (g: Group) => mesh(g).geometry.attributes.position.array
  const motion = new Assembly(),
    goal = positions(second).slice()
  motion.bind(first)
  motion.step(0.085)
  motion.bind(second, first)
  motion.step(0)
  expect(positions(second)[1]).toBeCloseTo(positions(first)[1], 5)
  expect(motion.tracks.has(first)).toBe(false)
  for (let i = 0; i < 60; i++) motion.step(1 / 60)
  expect(motion.tracks.size).toBe(0)
  expect(positions(second).every((x, i) => x === goal[i])).toBe(true)
  expect(second.scale.y).toBe(1)
})
it('replaces live geometry on a slope, restores it on cancel and disposes only stale batches', () => {
  const a = make('Cottage', 0, 0),
    hill = make('Raise', 9, 0, { w: 3 }),
    far = make('Tower', -17, 0)
  const stage = Object.assign(Object.create(Stage.prototype) as Stage, {
    objects: new Map(),
    scene: new Group(),
    assembly: new Assembly(),
  })
  const items = [a, hill, far]
  stage.sync(items, a)
  const old = stage.object(a)!,
    untouched = stage.object(far)
  let freed = 0
  old.traverse((o) => {
    if (o instanceof Mesh) o.geometry.addEventListener('dispose', () => freed++)
  })
  const moved = { ...a, x: 9 }
  stage.sync([moved, hill, far], moved)
  expect(freed).toBe(old.children.length)
  expect(stage.object(a)!.position.y).toBeGreaterThan(old.position.y + 1)
  stage.sync(items, a)
  expect(stage.object(a)!.position.y).toBe(old.position.y)
  expect(stage.object(far)).toBe(untouched)
  stage.sync([hill], a)
  expect(stage.assembly.tracks.size).toBe(0)
  expect(stage.scene.children.length).toBe(0)
  dispose(old)
})
it('clears a spire across the middle of a camera route with safe endpoints', () => {
  const f = new Field([make('Tower', 0, 12, { h: 9, pitch: 4 })])
  const a = { ...home, distance: 12, tilt: 0.21, yaw: -0.9 },
    b = { ...a, yaw: 0.9 }
  const lifts = route(a, b, f, 1.5)
  expect(lifts[0]).toBeCloseTo(0)
  expect(lifts.at(-1)).toBeCloseTo(0)
  expect(Math.max(...lifts)).toBeGreaterThan(8)
  lifts.forEach((value, i) => {
    const v = between(a, b, i / (lifts.length - 1))
    expect(v.distance * Math.sin(v.tilt) + value + 0.00001).toBeGreaterThanOrEqual(
      safe(v, f, 1.5, undefined, true),
    )
  })
})
it('preserves masonry beneath an elevated bridge', () => {
  const a = make('Tower', 0, 0),
    bridge = make('Cottage', 0, 0, { flat: true, h: 0.9, lift: 2.3 })
  const planes = hull(a, 0, bridge, bridge.lift)
  const inside = (y: number) => planes.every(([, normal, , d]) => normal * y + d < 0)
  expect(inside(1)).toBe(false)
  expect(inside(2.6)).toBe(true)
})
