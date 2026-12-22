import { it, expect } from 'vitest'
import { make, globalPoint, schema, createWorld, dist, History } from '../src/world'
import { entrance, defaultFit, boundFit } from '../src/context'
import { duplicate, alter, transform, erase } from '../src/actions'
import { wing, revise } from '../src/design'
import { Field, relief } from '../src/field'
import { deck, crossing } from '../src/crossing'
import { architecture } from '../src/architecture'
import { Mesh } from 'three'
import { blank } from '../src/landscape'
import { landscapes, building, home } from '../src/world'
import { score } from '../src/director'
import { createHash } from 'node:crypto'
import { readFileSync, globSync } from 'node:fs'

const points = [
  { x: -5, z: 0 },
  { x: 0, z: 0 },
  { x: 5, z: 0 },
]
it('chooses one aligned entrance and respects removal and manual doors', () => {
  const a = make('Cottage', 1, 2, { angle: 61, d: 4.2 })
  const road = make('Dirt', 0, 0, { points: [globalPoint(a, 2.23, 0), globalPoint(a, 5, 0)] })
  expect(entrance(a, new Field([a]))).toBe(10)
  expect(entrance(a, new Field([a, road]))).toBe(110)
  const wall = make('Cottage', 0, 0, { ...globalPoint(a, 4, 0) })
  expect(entrance(a, new Field([a, road, wall]))).toBe(10)
  a.bays[200] = 'Door'
  expect(entrance(a, new Field([a, road]))).toBe(-1)
})
it('keeps door thresholds fixed and dormant fitting overrides on reload', () => {
  const fit = { ...defaultFit, x: 0.52, y: -0.31, width: 1.3, height: 1.2 }
  expect(boundFit(fit, 1.25, 1.9, true)).toMatchObject({ x: 0, y: 0 })
  const a = make('Cottage', 0, 0, { fittings: { 10: fit } })
  expect(schema.parse({ ...createWorld(), items: [a] }).items[0].fittings).toEqual(a.fittings)
  for (const form of ['House', 'Porch', 'Ruin', 'Terrace'] as const) {
    const item = { ...a, form, flat: form === 'Terrace' || form === 'Ruin' }
    architecture(item, new Field([item])).traverse((m) => {
      if (m instanceof Mesh) expect(m.geometry.attributes.position.array.every(Number.isFinite)).toBe(true)
    })
  }
})
it('copies a nested wing graph once and preserves group spacing and history', () => {
  const home = make('Cottage', 0, 0)
  const annex = wing(home, make('Cottage', 0, 0), { x: 4, z: 0 })
  const child = wing(annex, make('Cottage', 0, 0), { x: 6, z: 0 })
  const items = [home, annex, child]
  expect(revise(items, { ...home, lift: 2 }).map((v) => v.lift)).toEqual([2, 2, 2])
  const copies = duplicate(items, new Set([home.id, child.id]))
  const next = transform(copies, copies[0], { ...copies[0], angle: 90, x: 12 })
  expect(next[1].support).toBe(next[0].id)
  expect(next[2].support).toBe(next[1].id)
  expect(dist(next[2], next[0])).toBeCloseTo(dist(home, child))
  const history = new History()
  history.push(items, next)
  expect(history.step(next)).toEqual(items)
  expect(history.step(items, true)).toEqual(next)
})
it('cuts and reconnects only the requested stroke', () => {
  const a = make('Wall', 0, 0, { points }),
    b = make('Dirt', 0, 0, { points })
  const cut = erase([a, b], make('Erase', 0, 0, { w: 0.7 }), 'Boundaries')
  expect(cut).toHaveLength(3)
  expect(cut[2]).toBe(b)
  expect(alter(cut, cut[0], cut[0].points.length - 1, 'Join')).toHaveLength(2)
  expect(alter([a], a, 1, 'Split')).toHaveLength(2)
  expect(alter([a], a, 0, 'Insert')[0].points).toHaveLength(4)
  expect(alter([a], a, 0, 'Extend')[0].points[0].x).toBeLessThan(-5)
})
it('restores the original surface and allows planting over a cleared site', () => {
  const items = [make('Raise', 0, 0), make('Erase', 0, 0)]
  expect(new Field([...items, make('Flowers', 0, 0)]).at(0, 0)).toMatchObject({
    flowers: true,
    erase: false,
  })
  const f = new Field([...items, make('Restore', 0, 0)])
  expect(f.at(0, 0)).toMatchObject({ y: relief(0, 0), erase: false })
})
it('uses supported rises across submerged sections and retires the deck with the pond', () => {
  const a = make('Dirt', 0, 0, { points }),
    f = new Field([a, make('Pond', 0, 0)])
  const heights = deck(a, f)
  expect(heights.length).toBeGreaterThan(15)
  expect(
    heights.every((p, i) => p.y > f.at(p.x, p.z).water && (!i || Math.abs(p.y - heights[i - 1].y) < 0.172)),
  ).toBe(true)
  expect(crossing(a, f).geometry.attributes.position.array.every(Number.isFinite)).toBe(true)
  expect(deck(a, new Field([a]))).toEqual([])
})
it('starts each seeded landscape with a free central site and stable saved terrain', () => {
  const fingerprints = new Set<string>()
  for (const env of landscapes) {
    const world = blank(env)
    expect(world.items.some(building)).toBe(false)
    expect(world.items).toEqual(blank(env).items)
    const saved = schema.parse(JSON.parse(JSON.stringify(world)))
    const f = new Field(saved.items, saved.environment)
    expect(f.at(0, 0).blocked).toBe(false)
    expect(f.at(0, 0).water).toBeLessThan(f.height({ x: 0, z: 0 }))
    expect(saved).toEqual(world)
    fingerprints.add(JSON.stringify(saved.items))
  }
  expect(fingerprints.size).toBe(landscapes.length)
  expect(schema.parse(createWorld()).environment).toBeUndefined()
})
it('preserves the rounded tree generator from the reviewed commit', () => {
  const src = readFileSync('src/trees.ts')
  expect(
    createHash('sha1')
      .update('blob ' + src.length + '\0')
      .update(src)
      .digest('hex'),
  ).toBe('118fa1e8beaf81f49f25aa8232b12031db273df0')
})
it('penalises an occluding roof even with a clear camera endpoint', () => {
  const v = { ...home, tilt: 0.17, distance: 16, yaw: 0 }
  const f = new Field([make('Tower', 0, 7)])
  expect(score(v, f, 1.5)).toBeGreaterThan(score({ ...v, yaw: Math.PI / 2 }, f, 1.5))
})
it('keeps a seated wing quiet until a path reaches it, then restores the wall', () => {
  const host = make('Cottage', 0, 0)
  const a = wing(host, make('Cottage', 0, 0), { x: 5, z: 0 })
  const items = [host, a]
  expect(entrance(a, new Field(items))).toBe(-1)
  const path = make('Dirt', a.x, 0, {
    points: [globalPoint(a, 0.6, a.d / 2), globalPoint(a, 0.6, a.d / 2 + 3)],
  })
  expect(entrance(a, new Field([...items, path]))).toBeGreaterThanOrEqual(0)
  expect(entrance(a, new Field(items))).toBe(-1)
  host.bays[70] = 'Door'
  expect(entrance(host, new Field([host]))).toBe(10)
})

it('accepts every packaged save and preserves all original identities and transforms', () => {
  const files = globSync('docs/**/*.json')
  expect(files.length).toBeGreaterThanOrEqual(11)
  for (const file of files) {
    const saved = JSON.parse(readFileSync(file, 'utf8'))
    const parsed = schema.parse(saved)
    expect(parsed, file).toMatchObject(saved)
    expect(schema.parse(JSON.parse(JSON.stringify(parsed))), file).toEqual(parsed)
  }
})
it('partially clears a long planting without modifying its neighbours or leaving a mask', () => {
  const flowers = make('Flowers', -5, 0, { points, w: 0.8 }),
    path = make('Stone', -5, 0, { points })
  const parts = erase([flowers, path], make('Erase', 0, 0, { w: 0.85 }), 'Flowers')
  expect(parts).toHaveLength(3)
  expect(parts[2]).toBe(path)
  expect(parts[0].id).toEqual(flowers.id)
  expect(parts[1].id).not.toEqual(flowers.id)
  const f = new Field(parts)
  expect(f.at(0, 0)).toMatchObject({ erase: false, flowers: false })
  expect(f.at(4.5, 0).flowers).toBe(true)
  expect(f.at(-4, 0).flowers).toBe(true)
})
it('turns control points with the group and never binds copies to an external host', () => {
  const house = make('Cottage', 0, 0)
  const a = wing(house, make('Cottage', 0, 0), { x: 4, z: 0 })
  const path = make('Stone', -5, 0, { points })
  const copies = duplicate([house, a, path], new Set([a.id, path.id]))
  expect(copies[0].support).toBeUndefined()
  const moved = transform(copies, house, { ...house, angle: 90, x: 1 })
  expect(moved[1].points[0].x).toBeCloseTo(1)
  expect(moved[1].points[0].z).toBeCloseTo(5)
  expect(path.points).toEqual(points)
})
