import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { Mesh, Scene, Vector3 } from 'three'
import { dist, make, schema, type Point, home } from '../src/world'
import { Field } from '../src/field'
import { freePasture, openWater, refuge, skyline } from '../src/habitat'
import { Sheep, states } from '../src/sheep'
import { Skin } from '../src/rig'
import { Wildlife } from '../src/wildlife'
import { wakes, breeze } from '../src/weather'
import { dispose } from '../src/mesh'
import { Director, safe, offset } from '../src/director'
import { fence, vegetation, terrain } from '../src/garden'
import { Lighting } from '../src/light'
import { periods } from '../src/daylight'
import { architecture } from '../src/architecture'

const saved = JSON.parse(readFileSync('docs/lighting/briar-glen.json', 'utf8'))
const starter = () => schema.parse(saved)
const origin = { x: 0, z: 0 }

describe('flock and footing', () => {
  it('visits every behaviour, folds before resting, and rises before walking', () => {
    const a = new Sheep(0, 0, 0),
      seen = new Set()
    for (let i = 0; i < 400; i++) {
      const from = a.state
      seen.add(from)
      a.advance(i % 2)
      if (from === 'sleeping') expect(a.state).toBe('rising')
      if (from === 'lying') expect(a.state).toBe('resting')
      if (from === 'rising') expect(a.state).toBe('standing')
      expect(a.timer).toBeGreaterThan(1)
    }
    expect(seen).toEqual(new Set(states))
  })
  it('keeps the planted hoof rings on sloping ground throughout a walk', () => {
    const f = new Field([]),
      s = new Sheep(3, 0, 0)
    s.pose(0, f)
    const pos = s.rig.limbs.geometry.attributes.position
    let reach = 0
    let lowest = Infinity,
      highest = 0
    for (let j = 0; j < 90; j++) {
      s.step(1 / 30, f, [s], 0)
      s.g.updateMatrixWorld()
      let contacts = 0
      for (const foot of s.rig.feet) {
        const center = new Vector3()
        for (let k = 0; k < 8; k++) center.add(new Vector3().fromBufferAttribute(pos, foot.start + 48 + k))
        center.divideScalar(8)
        reach = Math.max(reach, center.z - foot.z)
        center.applyMatrix4(s.g.matrixWorld)
        const gap = center.y - f.height(center)
        if (gap < 0.008) contacts++
        lowest = Math.min(lowest, gap)
        highest = Math.max(highest, gap)
      }
      expect(contacts).toBeGreaterThanOrEqual(2)
    }
    expect(reach).toBeGreaterThan(0.11)
    expect(lowest).toBeGreaterThan(-0.006)
    expect(highest).toBeLessThan(0.096)
    expect(highest).toBeGreaterThan(0.055)
    expect(dist(origin, s.g.position)).toBeGreaterThan(0.7)
  })
  it('does not walk through a fence or another sheep', () => {
    const fence = make('Fence', 0, 2, {
      points: [
        { x: -5, z: 2 },
        { x: 5, z: 2 },
      ],
    })
    const field = new Field([fence]),
      a = new Sheep(0, 0, 0),
      b = new Sheep(1, -1.8, 0.22)
    a.enter('walking')
    a.dir = a.g.rotation.y = 0
    const flock = [a, b]
    for (let j = 0; j < 600; j++) {
      for (const s of flock) s.step(0.05, field, flock, 0)
      expect(dist(a.g.position, b.g.position)).toBeGreaterThan(1.29)
      expect(a.g.position.z).toBeLessThan(1.5)
    }
  })
  it('walks clear when a cottage is placed over a sleeping sheep', () => {
    const a = new Sheep(5, 0, 0)
    const field = new Field([make('Cottage', 0, 0)])
    a.enter('sleeping')
    for (let i = 0; i < 260; i++) {
      const last = a.g.position.clone()
      a.step(0.05, field, [a], 0)
      expect(dist(last, a.g.position)).toBeLessThan(0.044)
    }
    expect(freePasture(field, a.g.position)).toBe(true)
  })
  it('rejects water, trees, rocks, steps, earthworks, walls and excessive slopes', () => {
    for (const kind of ['Pond', 'Tree', 'Blossom', 'Rose', 'Rock', 'Wall', 'Cottage', 'Tower'] as const) {
      const field = new Field([make(kind, 0, 0)])
      expect(freePasture(field, origin)).toBe(false)
      expect(freePasture(field, refuge(field, origin, [])!)).toBe(true)
    }
    const field = new Field([make('Raise', 0, 0, { w: 2 })])
    expect(freePasture(field, { x: 1, z: 0 })).toBe(false)
    field.reserve([{ x: 5, z: 0 }])
    expect(freePasture(field, { x: 5, z: 0 })).toBe(false)
  })
})
describe('local wildlife', () => {
  it('flies, lands and takes off along clear routes, and abandons removed perches', () => {
    const rail = make('Fence', 2, 0, {
      points: [
        { x: 2, z: -2 },
        { x: 2, z: 3 },
      ],
    })
    const f = new Field([rail, make('Tower', -2, 0), make('Tree', -8, 2)])
    const posts = fence(rail, f).userData.perches
    const life = new Wildlife(),
      b = life.birds[0]
    const seen = new Set()
    for (let i = 0; i < 1600; i++) {
      life.step(f, 0.05, i * 0.05, 0.82, () => posts)
      seen.add(b.state)
      for (const bird of life.birds) {
        const p = bird.g.position
        expect(p.y).toBeGreaterThan(skyline(f, p, true))
        if (bird.state === 'perched') expect(life.posts.some((q) => q.distanceTo(p) < 0.01)).toBe(true)
      }
    }
    expect(seen).toEqual(new Set(['landing', 'perched', 'takeoff', 'flight']))
    b.reset(f, posts)
    life.step(new Field([]), 0.02, 81, 0, () => [])
    expect(b.state).toBe('flight')
    expect(b.target).toBeUndefined()
  })
  it('uses the water plane, stays clear of the banks and releases wakes when the pond disappears', () => {
    const w = new Wildlife()
    const water = (level: number, width = 3) =>
      new Field([make('Pond', 0, 0, { level, w: width, points: [origin] })])
    w.step(water(0, 0.74), 0, 0, 0, () => [])
    expect(w.ducks.every((d) => !d.g.visible)).toBe(true)
    for (const level of [0, -0.27, 0.33]) {
      const f = water(level)
      for (let i = 0; i < 300; i++) {
        w.step(f, 0.05, i * 0.05, 0, () => [])
        for (const { g } of w.ducks) {
          expect(g.visible).toBe(true)
          expect(openWater(f, g.position)).toBe(true)
          expect(Math.abs(g.position.y - level + 0.2)).toBeLessThan(0.012)
        }
        expect(dist(w.ducks[0].g.position, w.ducks[1].g.position)).toBeGreaterThan(0.94)
      }
    }
    w.step(new Field([]), 0, 0, 0, () => [])
    expect(wakes.value.every((v) => v.w === 0)).toBe(true)
    expect(w.rabbit.g.visible).toBe(false)
    expect(w.flies.every((d) => !d.g.visible)).toBe(true)
  })
  it('populates the garden from version one without adding anything to the save', () => {
    const world = starter(),
      f = new Field(world.items),
      w = new Wildlife()
    w.step(f, 0, 0, 0, () => [])
    expect(w.rabbit.g.visible).toBe(true)
    expect(w.flies.some((d) => d.g.visible && d.g.scale.x > 0)).toBe(true)
    expect(w.ducks.filter((d) => d.g.visible)).toHaveLength(2)
    expect(world.items).toEqual(saved.items)
  })
})
describe('scene continuity', () => {
  it('preserves seeded canopy, terrain and joint coordinates across a save roundtrip', () => {
    const a = starter(),
      b = schema.parse(JSON.parse(JSON.stringify(a)))
    function build(world: typeof a) {
      const f = new Field(world.items)
      const objects = [
        architecture(
          f.items.find((v) => v.kind === 'Cottage')!,
          f,
        ),
        vegetation(
          f.items.find((v) => v.kind === 'Tree')!,
          f,
        ),
        terrain(f, -3, 1, 3),
      ]
      const data: Float32Array[] = []
      for (const obj of objects)
        obj.traverse((m) => {
          if (m instanceof Mesh) data.push(m.geometry.attributes.position.array)
        })
      return data
    }
    const first = build(a),
      second = build(b)
    expect(first.length).toBeGreaterThan(5)
    first.forEach((v, i) => expect(Buffer.from(v.buffer).equals(Buffer.from(second[i].buffer))).toBe(true))
    expect(breeze(5, 2, 3)).not.toEqual(breeze(3, 2, 3))
  })
  it('keeps the eye clear of a tower, terrain and woodland, then holds the grazing composition still', () => {
    const f = new Field([make('Tree', 0, 10), make('Tower', 0, -10), make('Raise', 2, 0)])
    const view = { ...home, distance: 10, tilt: 0.12, yaw: 0 }
    for (const yaw of [0, Math.PI]) {
      view.yaw = yaw
      const point = offset(view, view.distance * Math.cos(view.tilt))
      expect(f.height(view) + 2.12 + safe(view, f, 1.5, undefined, true)).toBeGreaterThan(skyline(f, point))
    }
    const animal: Point = { x: 4, z: 5 },
      d = new Director()
    d.flock = () => [animal]
    d.start(view, f)
    d.index = 4
    d.next(view, f)
    d.step(d.transit, view, f)
    expect(dist(view, animal)).toBeLessThan(0.001)
    expect(d.eyeHeight).toBeLessThan(1)
    const snapshot = { ...view }
    d.step(14, view, f)
    expect(view).toEqual(snapshot)
    d.still = true
    d.step(90, view, f)
    expect(view).toEqual(snapshot)
  })
  it('streams the same rig buffers through seven light states and releases the GPU geometry once', () => {
    const f = new Field([]),
      a = new Sheep(1, 0, 0),
      skin = new Skin(a.g)
    const scene = new Scene(),
      light = new Lighting(scene)
    scene.add(skin.mesh)
    const geo = skin.mesh.geometry,
      pos = geo.attributes.position
    let released = 0
    geo.addEventListener('dispose', () => released++)
    for (const [, hour] of periods) {
      light.update(hour, 1, new Vector3())
      a.step(0.05, f, [a], light.state.lamps)
      skin.update()
      expect(skin.mesh.geometry.attributes.position).toBe(pos)
      expect(pos.array.every(Number.isFinite)).toBe(true)
      expect(skin.mesh.receiveShadow).toBe(true)
    }
    dispose(skin.mesh)
    expect(released).toBe(1)
    expect(scene.children).not.toContain(skin.mesh)
  })
})
