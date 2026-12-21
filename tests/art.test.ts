import { it, expect } from 'vitest'
import { Mesh } from 'three'
import { readFileSync } from 'node:fs'
import { make, createWorld, globalPoint, schema, local, History, dist, type Item } from '../src/world'
import { Field } from '../src/field'
import { architecture } from '../src/architecture'
import { revise, wing, without } from '../src/design'
import { dispose, type Part } from '../src/mesh'
import { Sheep } from '../src/sheep'
import { freePasture } from '../src/habitat'
import { Assembly } from '../src/assembly'
import { bow } from '../src/roof'
import { plan, safe } from '../src/director'

const home = () => make('Cottage', 0, 0, { seed: 314159, w: 5.2, d: 4.2, h: 4.12 })
const build = (a: Item, others: Item[] = []) => architecture(a, new Field([a, ...others]))
it('follows all four walls on resize, rotation and translation, including nested wings', () => {
  for (const [x, z] of [
    [5, 0],
    [-5, 0],
    [0, 5],
    [0, -5],
  ]) {
    const a = home(),
      b = wing(a, home(), { x, z }),
      c = wing(b, home(), globalPoint(b, 6, 0))
    const independent = home()
    const original = [a, b, c, independent]
    const next = revise(original, { ...a, angle: 125, w: 7, d: 6, x: 1, z: 2 })
    const seam = local(next[0], globalPoint(next[1], -b.w / 2, 0))
    expect(Math.max(Math.abs(seam.x) - 3.5, Math.abs(seam.z) - 3)).toBeCloseTo(-0.24)
    expect(dist(next[1], next[2])).toBeCloseTo(dist(b, c))
    expect(next[3]).toBe(independent)
    const history = new History()
    history.push(original, next)
    expect(history.step(next)).toEqual(original)
    expect(history.step(original, true)).toEqual(next)
    const resized = revise(next, { ...next[1], w: b.w + 1 })
    expect(
      dist(globalPoint(resized[1], -resized[1].w / 2, 0), globalPoint(next[1], -b.w / 2, 0)),
    ).toBeLessThan(1e-7)
    expect(revise(next, { ...next[1], x: 5 })[1].support).toBeUndefined()
    const orphan = without(next, a.id)
    expect(orphan[0].support).toBeUndefined()
    expect(orphan[1].support).toBe(b.id)
  }
})
it('reads old saves without guessing relationships and round trips explicit links', () => {
  const saved = JSON.parse(readFileSync('docs/art/worlds/benchmark.json', 'utf8'))
  expect(schema.parse(saved)).toEqual(saved)
  const a = home(),
    b = wing(a, home(), { x: 6, z: 0 })
  const w = { ...createWorld('Test', false), items: [b, a] }
  expect(schema.parse(JSON.parse(JSON.stringify(w))).items).toEqual(w.items)
  expect(schema.safeParse({ ...w, items: [b] }).success).toBe(false)
  expect(schema.safeParse({ ...w, items: [b, { ...a, support: b.id }] }).success).toBe(false)
})
it('keeps finishes and geometry stable after save, and removes unsupported planting', () => {
  const a = home(),
    g = build(a),
    h = build(JSON.parse(JSON.stringify(a)))
  const parts = (m: Mesh) => m.geometry.userData.parts as Part[]
  for (const [i, m] of g.children.entries()) {
    const attr = (m as Mesh).geometry.attributes
    for (const key of Object.keys(attr)) {
      expect(attr[key].array.every(Number.isFinite)).toBe(true)
      expect(Buffer.from(attr[key].array.buffer)).toEqual(
        Buffer.from((h.children[i] as Mesh).geometry.attributes[key].array.buffer),
      )
    }
  }
  expect(parts(g.children[0] as Mesh).some((p) => p.id === 'vine0')).toBe(true)
  const elevated = build({ ...a, lift: 2.5 })
  expect(parts(elevated.children[0] as Mesh).some((p) => p.id.startsWith('vine'))).toBe(false)
  const blocked = build(a, [make('Rock', 0, 2.46, { w: 1.2 })])
  expect(blocked.userData.treads).toHaveLength(0)
  for (const obj of [g, h, elevated, blocked]) dispose(obj)
})
it('keeps cut mesh positions finite across steep, wide, narrow and reversing edits', () => {
  const assembly = new Assembly()
  const host = home()
  let prior = build(host)
  for (const profile of ['Gable', 'Hip', 'Offset', 'Lean-to'] as const)
    for (const w of [1.9, 9, 2.1]) {
      const a = { ...host, w, h: w === 9 ? 9.9 : 1.9, pitch: 4.9, curve: w === 9 ? 0.5 : -0.32, profile }
      const g = build(a, [make('Cottage', 2, 1, { angle: 33 })])
      assembly.bind(g, prior)
      dispose(prior)
      assembly.step(0.033)
      for (const m of g.children as Mesh[]) {
        expect(m.geometry.attributes.position.array.every(Number.isFinite)).toBe(true)
        expect(m.geometry.index!.array.every((i) => i < m.geometry.attributes.position.count)).toBe(true)
      }
      prior = g
    }
  assembly.remove(host.id, prior)
  assembly.step(0.4)
  expect(assembly.tracks.size + assembly.retiring.size).toBe(0)
})
it('keeps the ridge perch on the bowed cap and retires it under taller roofs', () => {
  const a = { ...home(), chimney: false }
  const f = new Field([a])
  const [p] = architecture(a, f).userData.perches
  expect(p.y).toBeCloseTo(f.base(a).y + a.h + a.pitch + 0.327 - bow(a, 0))
  expect(build(a, [make('Tower', 0, 0, { h: 9 })]).userData.perches).toBeUndefined()
})
it('relocates an overtaken sleeper once, keeping advance warnings walkable', () => {
  const a = home(),
    s = new Sheep(5, 0, 0),
    other = new Sheep(1, 0, 3)
  const f = new Field([a])
  s.rehome(f, [s, other], false)
  const p = s.g.position.clone()
  expect(freePasture(f, p)).toBe(true)
  expect(dist(other.g.position, p)).toBeGreaterThan(1.49)
  s.rehome(f, [s, other], false)
  expect(s.g.position.distanceTo(p)).toBeLessThan(0.00001)
})
it('keeps the lens clear of an edited gatehouse and tower', () => {
  const a = { ...home(), passage: true, lift: 2.55 }
  const f = new Field([a, make('Tower', 5, 0, { h: 8 })])
  const v = plan(f, 2, 0.3, undefined, 1.6, undefined, 3, 2, a.id)
  expect(v.x).toBe(a.x)
  expect(safe(v, f, 1.6, f.height(v) + 3, true)).toBeLessThanOrEqual(v.distance * Math.sin(v.tilt) + 0.01)
})
