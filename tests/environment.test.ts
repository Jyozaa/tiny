import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { Mesh, Scene, Vector3 } from 'three'
import { dist, make, schema, home } from '../src/world'
import { Field } from '../src/field'
import { skyline } from '../src/habitat'
import { Skin } from '../src/rig'
import { Wildlife } from '../src/wildlife'
import { breeze } from '../src/weather'
import { dispose } from '../src/mesh'
import { Director, safe, offset } from '../src/director'
import { fence, vegetation, terrain } from '../src/garden'
import { Lighting } from '../src/light'
import { periods } from '../src/daylight'
import { architecture } from '../src/architecture'

const saved = JSON.parse(readFileSync('docs/lighting/briar-glen.json', 'utf8'))
const starter = () => schema.parse(saved)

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
  it('populates the garden from version one without adding anything to the save', () => {
    const world = starter(),
      f = new Field(world.items),
      w = new Wildlife()
    w.step(f, 0, 0, 0, () => [])
    expect(w.birds).toHaveLength(4)
    expect(Object.keys(w).sort()).toEqual(['birds', 'field', 'posts'])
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
  it('keeps the eye clear of a tower, terrain and woodland, then holds the garden composition still', () => {
    const f = new Field([make('Tree', 0, 10), make('Tower', 0, -10), make('Raise', 2, 0)])
    const view = { ...home, distance: 10, tilt: 0.12, yaw: 0 }
    for (const yaw of [0, Math.PI]) {
      view.yaw = yaw
      const point = offset(view, view.distance * Math.cos(view.tilt))
      expect(f.height(view) + 2.12 + safe(view, f, 1.5, undefined, true)).toBeGreaterThan(skyline(f, point))
    }
    const garden = make('Flowers', 4, 5),
      d = new Director()
    f.items.push(garden)
    d.start(view, f)
    d.index = 4
    d.next(view, f)
    d.step(d.transit, view, f)
    expect(dist(view, garden)).toBeLessThan(0.001)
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
      a = new Wildlife().birds[0],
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
      a.step(0.05, f, [], [a], 0, light.state.lamps, false)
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
