import { it, expect } from 'vitest'
import { Group, Mesh, PerspectiveCamera, Vector3 } from 'three'
import { make, createWorld, globalPoint, schema, local, History, home } from '../src/world'
import { Field } from '../src/field'
import { architecture } from '../src/architecture'
import { anchor, constrain, spatialDrag } from '../src/spatial'
import { address, bays, footprint, wing, style } from '../src/design'
import { topAt, ridge } from '../src/roof'
import { hull } from '../src/join'
import { Assembly } from '../src/assembly'
import type { Part } from '../src/mesh'
import { fence } from '../src/garden'
import { Stage } from '../src/scene'
import { Sheep } from '../src/sheep'
import { Director } from '../src/director'
import { freePasture } from '../src/habitat'

const parts = (m: Mesh) => m.geometry.userData.parts as Part[]
const cottage = () => make('Cottage', 1, 2, { angle: 52, seed: 93 })
it('draws a footprint between corners in local space and anchors opposite faces', () => {
  const a = cottage()
  const b = footprint(a, a, globalPoint(a, -5, 3))
  expect(b.w).toBeCloseTo(5)
  expect(b.d).toBeCloseTo(3)
  expect(globalPoint(b, b.w / 2, -b.d / 2).x).toBeCloseTo(a.x)
  const c = constrain(b, 'back', 0.74)
  expect(globalPoint(c, 0, c.d / 2).z).toBeCloseTo(globalPoint(b, 0, b.d / 2).z)
  expect(constrain(make('Tower', 0, 0), 'w', 2).d).toBeCloseTo(4.86)
})
it('solves projected face drags across rotated cameras, elevation and zoom', () => {
  const a = cottage()
  for (const pos of [
    [-11, 13, 14],
    [5, 19, 9],
    [25, 22, -4],
  ]) {
    const cam = new PerspectiveCamera(29, 1.6, 0.08, 170)
    cam.position.fromArray(pos)
    cam.lookAt(1, 3, 2)
    cam.updateMatrixWorld()
    for (const key of ['w', 'd', 'h', 'left', 'back', 'lift', 'angle'] as const) {
      const expected = constrain(a, key, key === 'angle' ? 21 : 0.65)
      const start = anchor(a, key, 2).project(cam)
      const end = anchor(expected, key, key === 'lift' ? 2.65 : 2).project(cam)
      const change = spatialDrag(
        a,
        key,
        2,
        cam,
        1280,
        800,
      )((end.x - start.x) * 640, (start.y - end.y) * 400)
      expect(change.w).toBeCloseTo(expected.w)
      expect(change.d).toBeCloseTo(expected.d)
      expect(change.h).toBeCloseTo(expected.h)
      expect(change.lift).toBeCloseTo(expected.lift)
      expect(change.angle).toBeCloseTo(expected.angle)
    }
  }
})
it('attaches the high edge to each rotated host face and clips buried roof vertices', () => {
  const a = { ...cottage(), h: 5 }
  for (const point of [
    [5, 0],
    [-5, 0],
    [0, -4],
    [0, 4],
  ]) {
    const b = wing(a, cottage(), globalPoint(a, point[0], point[1]))
    const join = local(a, globalPoint(b, -b.w / 2, 0))
    expect(Math.max(Math.abs(join.x) - a.w / 2, Math.abs(join.z) - a.d / 2)).toBeCloseTo(-0.24)
    expect(topAt(b, ridge(b), 0)).toBeCloseTo(b.h + b.pitch)
    const f = new Field([a, b])
    const planes = hull(b, f.base(b).y, a, f.base(a).y)
    const roof = (architecture(b, f).children[1] as Mesh).geometry
    const v = new Vector3()
    expect(roof.index!.count).toBeGreaterThan(0)
    for (const index of new Set(roof.index!.array)) {
      v.fromBufferAttribute(roof.attributes.position, index)
      if (!planes.some(([x, y, z, c]) => x * v.x + y * v.y + z * v.z + c >= -0.00001))
        throw Error('tile inside host')
    }
  }
})
it('keeps overrides dormant across narrowing, height changes, history and version one import', () => {
  const a = style(cottage())
  a.bays[address(a, 0, 2, 1)] = 'Lantern'
  const b = { ...a, w: 2.1, h: 2.14 }
  const history = new History()
  history.push([a], [b])
  expect(bays(b, 0)).toBe(1)
  const [restored] = history.step([b])
  const saved = schema.parse(
    JSON.parse(
      JSON.stringify({
        ...createWorld(),
        items: [{ ...restored, h: 4.2, profile: 'Hip', passage: true, lift: 2.55 }],
      }),
    ),
  ).items[0]
  const object = architecture(saved, new Field([saved]))
  expect(parts(object.children[0] as Mesh).some((p) => p.id === 'bay21Lantern' && p.end > p.start)).toBe(
    true,
  )
  expect(parts(object.children[0] as Mesh).some((p) => p.id.startsWith('arch0:'))).toBe(true)
  expect(object.userData.treads).toEqual([])
  expect(topAt(saved, 0, saved.d / 2 + saved.eaves)).toBeCloseTo(saved.h)
  expect(history.step([a], true)[0]).toEqual(b)
})
it('reserves sloped approaches and inserts masonry around a path crossing', () => {
  const a = make('Cottage', 0, 0, { lift: 0.64 }),
    hill = make('Raise', 0, -1.6, { w: 2.2 })
  const f = new Field([a, hill])
  const g = architecture(a, f)
  expect(g.userData.treads.length).toBeGreaterThan(4)
  expect(g.position.y).toBeCloseTo(f.base(a).y)
  const wall = make('Wall', -4, 0, {
    h: 2.7,
    points: [
      { x: -4, z: 0 },
      { x: 4, z: 0 },
    ],
  })
  const path = make('Stone', 0, -4, {
    points: [
      { x: 0, z: -4 },
      { x: 0, z: 4 },
    ],
  })
  const m = fence(wall, new Field([wall, path]))
  expect(parts(m).filter((p) => p.id.startsWith('portal')).length).toBeGreaterThan(10)
  const v = m.geometry.attributes.position
  for (const i of m.geometry.index!.array)
    if (Math.abs(v.getX(i)) < 0.45 && v.getY(i) < 1.5) throw Error('blocked path')
})
it('retargets cut vertices on reversal without tearing or overshooting the final cut', () => {
  const a = cottage(),
    b = make('Tower', 3, 3)
  const makeGroup = (w: number) => architecture({ ...a, w }, new Field([{ ...a, w }, b]))
  const motion = new Assembly()
  let group = makeGroup(4)
  for (const w of [4.16, 4.1, 4.19]) {
    const next = makeGroup(w)
    motion.bind(next, group)
    motion.step(0.022)
    const geometry = (next.children[0] as Mesh).geometry
    const links = geometry.userData.cuts
    expect(links.length).toBeGreaterThan(0)
    const position = geometry.attributes.position
    const [k, u, v, t] = links
    expect(position.getY(k)).toBeCloseTo(position.getY(u) * (1 - t) + position.getY(v) * t, 5)
    group = next
  }
  motion.step(1)
  expect(motion.tracks.size).toBe(0)
})
it('releases removed fittings and cancels a complete retirement when history restores it', () => {
  const a = cottage(),
    tree = make('Tree', 6.1, 1)
  const world = { ...createWorld(), items: [a, tree] }
  const stage = Object.assign(Object.create(Stage.prototype) as Stage, {
    world,
    objects: new Map(),
    scene: new Group(),
    assembly: new Assembly(),
  })
  stage.sync()
  const old = stage.object(a)!,
    plant = stage.object(tree)
  let freed = 0
  old.traverse((o) => {
    if (o instanceof Mesh) o.geometry.addEventListener('dispose', () => freed++)
  })
  stage.sync([{ ...a, chimney: false }, tree])
  expect(stage.assembly.retiring.size).toBe(1)
  expect(stage.object(tree)).toBe(plant)
  stage.assembly.step(0.24)
  expect(freed).toBe(old.children.length)
  stage.sync([tree])
  expect(stage.object(a)).toBeUndefined()
  expect(stage.assembly.retiring.size).toBe(1)
  stage.sync([a, tree])
  expect(stage.assembly.retiring.size).toBe(0)
  expect(stage.scene.children.filter((o) => o.userData.id === a.id)).toHaveLength(1)
})
it('moves sheep away before contact with an active footprint', () => {
  const a = make('Cottage', 0, 0),
    field = new Field([a])
  const sheep = new Sheep(0, a.w / 2 + 1.08, 0)
  expect(freePasture(field, sheep.g.position)).toBe(true)
  field.worksite = a
  sheep.steer(field, [sheep])
  expect(sheep.state).toBe('walking')
  expect(sheep.escape!.x).toBeGreaterThan(sheep.g.position.x)
})
it('opens the first scenic shot on the last building', () => {
  const a = cottage(),
    b = make('Tower', 8, -5)
  const d = new Director()
  d.subject = b.id
  d.start(home, new Field([b, a, make('Cottage', -4, -3)]))
  expect(d.to.x).toBe(b.x)
  expect(d.to.z).toBe(b.z)
})
