import { describe, it, expect } from 'vitest'
import * as T from 'three'
import { createWorld, globalPoint, inside, make, samples, schema, History, home } from '../src/world'
import { Field } from '../src/field'
import { architecture } from '../src/architecture'
import { terrain, fence } from '../src/garden'
import { plan, safe, Director } from '../src/director'
import { Library } from '../src/storage'
import { fresh, reset, reconcile, command, display, clockSchema } from '../src/clock'

describe('clock', () => {
  it('pauses, resumes, persists and reconciles at the deadline exactly once', () => {
    const c = fresh()
    command(c, 'toggle', 0)
    command(c, 'toggle', 2000)
    expect(display(c, 9500000)).toBe('24:58')
    command(c, 'toggle', 9500000)
    const saved = clockSchema.parse(JSON.parse(JSON.stringify(c)))
    expect(reconcile(saved, 10998000)).toBe(true)
    expect(reconcile(saved, 10998000)).toBe(false)
    expect(saved).toMatchObject({ done: 1, phase: 'Short', end: null })
  })
  it('counts completed focuses through sleep, with long breaks', () => {
    const c = fresh()
    c.auto = true
    command(c, 'toggle', 0)
    reconcile(c, 115 * 60000)
    expect(c).toMatchObject({ done: 4, phase: 'Long' })
    reconcile(c, 130 * 60000 * 20 + 1200)
    expect(c).toMatchObject({ phase: 'Focus', done: 80 })
    expect(display(c, 130 * 60000 * 20 + 1200)).toBe('24:59')
  })
  it('matches stepwise progression for custom sessions', () => {
    for (const every of [1, 2, 3, 7]) {
      const c = { ...fresh(), every, Focus: 8, Long: 9, Short: 1, auto: true }
      reset(c)
      command(c, 'toggle', 500)
      const d = { ...c }
      for (let t = 500; t <= 480000000; t += 60000) reconcile(d, t)
      reconcile(c, 480000000)
      expect(c).toEqual(d)
    }
  })
  it('skip and reset do not confer credit', () => {
    const c = fresh()
    command(c, 'skip')
    expect(c.phase).toBe('Short')
    command(c, 'skip')
    command(c, 'toggle', 109)
    command(c, 'reset', 500)
    expect(c).toEqual(fresh())
  })
})

describe('intent and relationships', () => {
  it('round trips the starting world, giving imports a fresh identity', () => {
    const w = createWorld(),
      lib = new Library(),
      other = lib.import(JSON.stringify(w))
    expect(other.items).toEqual(w.items)
    expect(other.id).not.toBe(w.id)
  })
  it('rejects bad versions, dimensions, duplicate ids and empty splines', () => {
    const w = createWorld(),
      a = make('Tower', 0, 0)
    for (const invalid of [
      { version: 2 },
      { items: [{ ...a, h: -3 }] },
      { items: [a, a] },
      { items: [make('Wall', 0, 0)] },
    ])
      expect(schema.safeParse({ ...w, ...invalid }).success).toBe(false)
  })
  it('resolves rotated footprints after moving and resizing', () => {
    const a = make('Cottage', 4, 2, { w: 6, d: 3, angle: 90 })
    expect(inside(a, { x: 4, z: 4.5 })).toBe(true)
    expect(inside(a, { x: 6, z: 2 })).toBe(false)
    a.angle = 34
    a.w = 7
    a.x = -5
    expect(inside(a, globalPoint(a, 3, 1))).toBe(true)
  })
  it('adapts to uneven land and masks plants under architecture', () => {
    const a = make('Tower', 0, 0),
      r = make('Raise', 1, 0, { w: 3 }),
      f = new Field([r, a])
    expect(f.base(a).depth).toBeGreaterThan(1)
    expect(f.base(a).y).toBeGreaterThan(f.height(a))
    expect(f.visible(make('Tree', 1, 0))).toBe(false)
    expect(f.at(0, 0).blocked).toBe(true)
    expect(new Field([r, make('Level', 0, 0, { level: 2 })]).height({ x: 0, z: 0 })).toBe(2)
  })
  it('bends paths, clears vegetation, changes paving and recomputes heights', () => {
    const a = make('Dirt', 0, 0, {
      points: [
        { x: 0, z: 0 },
        { x: 2, z: 2 },
        { x: 0, z: 4 },
      ],
    })
    expect(samples(a).length).toBeGreaterThan(12)
    const f = new Field([a])
    expect(f.at(2, 2)).toMatchObject({ blocked: true, stone: false })
    a.points[1].x = 4
    a.kind = 'Stone'
    expect(new Field([a]).at(4, 2)).toMatchObject({ stone: true, road: 1 })
    expect(new Field([make('Pond', 1, 1)]).at(1, 1).y).toBeLessThan(-0.2)
  })
  it('undoes creation, repeated edits and removal with branching', () => {
    const history = new History(),
      a = make('Tree', 0, 0)
    let list = [a]
    history.push([], list)
    for (let i = 1; i <= 50; i++) {
      const next = [{ ...a, x: i }]
      history.push(list, next)
      list = next
    }
    history.push(list, [])
    list = history.step([])
    expect(list[0].x).toBe(50)
    expect(history.step(list, true)).toEqual([])
    history.step([])
    history.push(list, [a])
    expect(history.future).toEqual([])
  })
})
function audit(group: T.Object3D) {
  let count = 0
  group.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    const g = o.geometry as T.BufferGeometry
    for (const k of Object.values(g.attributes)) expect(k.array.every(Number.isFinite)).toBe(true)
    expect(g.index?.array.every((v) => v < g.attributes.position.count)).toBe(true)
    count += g.attributes.position.count
  })
  return count
}
describe('procedural meshes', () => {
  it('checks buffers for terrain, connected homes, spires, flat tops and boundaries', () => {
    const f = new Field(createWorld().items)
    for (const a of f.items.filter((a) => ['Tower', 'Cottage'].includes(a.kind))) {
      expect(audit(architecture(a, f))).toBeGreaterThan(1000)
      a.flat = true
      expect(audit(architecture(a, new Field([a])))).toBeGreaterThan(500)
    }
    expect(audit(terrain(f, 0, 0))).toBeGreaterThan(3000)
    const a = f.items.find((v) => v.kind === 'Fence')!
    expect(audit(fence(a, f))).toBeGreaterThan(40)
    expect(audit(fence({ ...a, kind: 'Wall' }, f))).toBeGreaterThan(40)
  })
  it('changes roof rise and colours deterministically and suppresses buried details', () => {
    const a = make('Cottage', 0, 0)
    function build() {
      return architecture(a, new Field([a]))
    }
    const x = build(),
      b = new T.Box3().setFromObject(x)
    expect(new T.Box3().setFromObject(build())).toEqual(b)
    a.pitch += 1.4
    a.roof = '#225577'
    a.finish = 'Masonry'
    expect(new T.Box3().setFromObject(build()).max.y).toBeCloseTo(b.max.y + 1.4, 1)
    expect(audit(architecture(a, new Field([a, make('Tower', 0, 0, { w: 8, d: 8, h: 9 })])))).toBeLessThan(
      audit(build()),
    )
  })
  it('plans finite views for sparse and built landscapes, freezes on demand', () => {
    for (const f of [new Field([]), new Field(createWorld().items)]) {
      const v = { ...home },
        d = new Director()
      d.start(v, f)
      for (let i = 0; i < 10; i++) {
        const target = plan(f, i, v.yaw)
        expect(Number.isFinite(safe(target, f, 1.5))).toBe(true)
        d.step(1, v, f)
      }
      expect(v).not.toEqual(home)
      const last = { ...v }
      d.still = true
      d.step(4, v, f)
      expect(v).toEqual(last)
    }
  })
})
it('reserves the approach to a raised entrance when generating boundaries and grass', () => {
  const a = make('Cottage', 0, 0, { lift: 2, w: 4, d: 4 })
  const f = new Field([a])
  const g = architecture(a, f)
  f.reserve(g.userData.treads)
  expect(f.at(0, 3.3).blocked).toBe(true)
  expect(f.visible(make('Rose', 0, 3.3))).toBe(false)
  const wall = make('Wall', -3, 3.3, {
    points: [
      { x: -3, z: 3.3 },
      { x: 3, z: 3.3 },
    ],
  })
  const positions = fence(wall, f).geometry.attributes.position
  for (let i = 0; i < positions.count; i++) expect(Math.abs(positions.getX(i))).toBeGreaterThan(0.64)
})
