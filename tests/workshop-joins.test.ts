import { it, expect } from 'vitest'
import { Raycaster, Vector3, Mesh } from 'three'
import { dock, roofEnds } from '../src/docking'
import { architecture } from '../src/architecture'
import { archCut } from '../src/carve'
import { Field } from '../src/field'
import { globalPoint, make, local, schema } from '../src/world'
import { blank } from '../src/landscape'
import { hex, hsv } from '../src/paint'
import { dispose } from '../src/mesh'
import { pitched } from '../src/roof'
import { Batch } from '../src/mesh'

it('joins both rotated gable ends at the same seam and restores the original verge when separated', () => {
  const a = make('Cottage', 2, -3, { angle: 30 })
  const p = globalPoint(a, 0.09, a.d + 0.25)
  const b = dock(make('Cottage', p.x, p.z, { angle: 30 }), [a])
  expect(local(a, b).x).toBeCloseTo(0)
  const ab = roofEnds(a, 0, [{ v: b, base: 0 }])
  const ba = roofEnds(b, 0, [{ v: a, base: 0 }])
  expect(local(a, b).z + ba.start!.edge).toBeCloseTo(ab.end!.edge)
  const roof = new Batch()
  pitched(a, roof, undefined, ab)
  expect(roof.parts.filter((p) => p.id.startsWith('finial'))).toHaveLength(1)
  expect(roofEnds(a, 0, [{ v: { ...b, ...globalPoint(a, 0, a.d + 1) }, base: 0 }])).toEqual({})
  const free = make('Cottage', 2, -3, { angle: 30 })
  expect(dock(free, [a])).toBe(free)
})

it('only grows an incoming gable over a supporting slope', () => {
  const host = make('Cottage', 0, 0, { angle: 90, d: 7, h: 3.41 })
  const a = dock(make('Cottage', 0, 3.9), [host])
  const ends = roofEnds(a, 0, [{ v: host, base: 0 }])
  expect(ends.start?.cross).toBe(true)
  const model = architecture(a, new Field([host, a]))
  const roof = (model.children[1] as Mesh).geometry
  expect(roof.userData.parts.some((p: { id: string }) => p.id.startsWith('valley:'))).toBe(true)
  expect(roof.attributes.position.array.every(Number.isFinite)).toBe(true)
  expect(roofEnds({ ...a, h: 8 }, 0, [{ v: host, base: 0 }])).toEqual({})
  dispose(model)
})
it('keeps side-by-side roof edges clear for one shared gutter', () => {
  const a = make('Cottage', 0, 0, { id: 'a' })
  const b = dock(make('Cottage', 4.31, 0, { id: 'b' }), [a])
  const parts = [a, b].flatMap((o) => {
    const m = architecture(o, new Field([a, b]))
    const ids = (m.children[1] as Mesh).geometry.userData.parts.map((p: { id: string }) => p.id)
    dispose(m)
    return ids
  })
  expect(parts.filter((p) => p.startsWith('gutter:'))).toEqual(['gutter:b'])
})

for (const side of ['Front', 'Side'] as const)
  it('cuts the complete arched passage through ' + side + ' including the core', () => {
    const a = make('Cottage', 0, 0, {
      w: 6,
      d: 5,
      h: 4.2,
      carve: side,
      cutWidth: 2,
      cutHeight: 2.6,
      cutOffset: 0.3,
    })
    const cut = archCut(a)!
    const model = architecture(a, new Field([a]))
    model.updateMatrixWorld()
    function hit(y: number, offset = 0) {
      const x = cut.center + offset
      const p = side === 'Front' ? new Vector3(x, y, 9) : new Vector3(9, y, -x)
      const dir = side === 'Front' ? new Vector3(0, 0, -1) : new Vector3(-1, 0, 0)
      return new Raycaster(p.add(model.position), dir).intersectObject(model, true).length
    }
    expect(hit(0.6)).toBe(0)
    expect(hit(2.44)).toBe(0)
    expect(hit(2.5, 0.9)).toBeGreaterThan(0)
    expect(hit(1, 1.4)).toBeGreaterThan(0)
    expect(schema.parse({ ...blank('Open Meadow'), items: [a] }).items[0]).toEqual(a)
    dispose(model)
  })
it('round trips the wheel centre, hue sectors and near black values', () => {
  for (const c of ['#ffffff', '#a82565', '#007aff', '#000000', '#ff0000', '#45a929', '#102009', '#dd9922'])
    expect(hex(hsv(c))).toBe(c)
})

it('returns projecting corners when two ordinary Orchard gables form a T', () => {
  const a = make('Cottage', 0, 0, { pitch: 2.56, eaves: 0.36, curve: 0.36 })
  const other = dock({ ...a, id: 'cross', angle: -86, z: 3.93 }, [a])
  expect(other.angle).toBe(-90)
  const ends = roofEnds(a, 0, [{ v: other, base: 0 }])
  expect(ends.end?.cross).toBe(true)
  const m = architecture(a, new Field([a, other]))
  const ids = (m.children[1] as Mesh).geometry.userData.parts.map((p: { id: string }) => p.id)
  expect(ids.filter((s: string) => s.startsWith('shoulder:'))).toHaveLength(2)
  dispose(m)
})

it('keeps the open gallery and bell inside the edited tower height budget', () => {
  for (const crown of ['Watchtower', 'Belfry'] as const) {
    const a = make('Tower', 0, 0, { crown, wear: 0.93, h: 4.2, pitch: 3 })
    const model = architecture(a, new Field([a]))
    const geometry = (model.children[1] as Mesh).geometry
    geometry.computeBoundingBox()
    expect(geometry.boundingBox!.max.y).toBeCloseTo(7.71, 1)
    expect(geometry.attributes.normal.array.every(Number.isFinite)).toBe(true)
    expect(schema.parse({ ...blank('Sand Hills'), items: [a] }).items[0]).toEqual(a)
    dispose(model)
  }
})

it('does not leave a strip of plaster across the widest vault', () => {
  const a = make('Cottage', 0, 0, { w: 9, d: 4, h: 5, carve: 'Front', cutWidth: 6, cutHeight: 3 })
  const m = architecture(a, new Field([a]))
  m.updateMatrixWorld()
  for (const x of [-2.8, -2, 0, 2, 2.8]) {
    const origin = new Vector3(x, 1.2, 7).add(m.position)
    expect(new Raycaster(origin, new Vector3(0, 0, -1)).intersectObject(m, true)).toHaveLength(0)
  }
  dispose(m)
})
