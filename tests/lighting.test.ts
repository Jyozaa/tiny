import { describe, it, expect } from 'vitest'
import { Scene, Vector3 } from 'three'
import { mixLight, periods, sampleLight } from '../src/daylight'
import { Lighting, solid } from '../src/light'
import { Batch } from '../src/mesh'
import { trim } from '../src/join'

describe('sky and surface lighting', () => {
  it('wraps through midnight and keeps a normalized light above the surface', () => {
    expect(sampleLight(24)).toEqual(sampleLight(0))
    expect(sampleLight(-1)).toEqual(sampleLight(23))
    let prev = sampleLight(0)
    for (let minute = 1; minute <= 1440; minute++) {
      const state = sampleLight(minute / 60)
      expect(state.direction.length()).toBeCloseTo(1, 7)
      expect(state.direction.y).toBeGreaterThan(0.1)
      expect(state.direction.distanceTo(prev.direction)).toBeLessThan(0.04)
      for (const channel of ['sky', 'earth', 'horizon', 'beam'] as const) {
        const a = state[channel].toArray(),
          b = prev[channel].toArray()
        expect(a.every((n, i) => Math.abs(n - b[i]) < 0.04)).toBe(true)
      }
      for (const k of ['energy', 'fill', 'lamps', 'exposure', 'mist'] as const) {
        expect(Math.abs(state[k] - prev[k])).toBeLessThan(0.1)
      }
      prev = state
    }
  })
  it('distinguishes all seven illumination states and preserves the warm and cool anchors', () => {
    expect(new Set(periods.map(([, h]) => sampleLight(h).horizon.getHex())).size).toBe(7)
    const day = sampleLight(12),
      evening = sampleLight(17),
      night = sampleLight(23)
    expect(sampleLight(7).mist).toBeGreaterThan(day.mist)
    expect(day.direction.y).toBeGreaterThan(evening.direction.y)
    expect(day.sky.b).toBeGreaterThan(day.sky.r)
    expect(evening.beam.b).toBeLessThan(day.beam.b)
    expect(night.beam.b).toBeGreaterThan(night.beam.r)
    expect(night.lamps).toBe(1)
    expect(day.lamps).toBe(0)
  })
  it('eases manual jumps in linear light and keeps the sampled palette immutable', () => {
    const a = sampleLight(23),
      b = sampleLight(1)
    const half = mixLight(a, a, b, 0.5)
    expect(half.hour).toBe(0)
    expect(half.direction.length()).toBeCloseTo(1)
    expect(half.sky.r).toBeCloseTo((sampleLight(23).sky.r + b.sky.r) * 0.5)
    const s = new Lighting(new Scene())
    const target = new Vector3()
    s.update(23, 0.016, target)
    expect(s.lamps[0].intensity).toBeGreaterThan(0)
    expect(s.lamps[0].intensity).toBeLessThan(0.3)
    for (let i = 0; i < 120; i++) s.update(23, 1 / 60, target)
    expect(s.sun.intensity).toBeCloseTo(sampleLight(23).energy, 3)
    expect(s.sky.color.b).toBeCloseTo(sampleLight(23).sky.b, 3)
  })
  it('opens a saved night scene without a daylight flash', () => {
    const rig = new Lighting(new Scene(), 23)
    rig.update(23, 0, new Vector3())
    expect(rig.sun.color).toEqual(sampleLight(23).beam)
    expect(rig.lamps[0].intensity).toBeGreaterThan(1)
  })
  it('preserves the tile finish on new vertices cut by neighbouring buildings', () => {
    const batch = new Batch()
    batch.part('beam', 'timber')
    batch.box(2, 0, 0, 1, 1, 1, 0xffffff)
    batch.part('course', 'tile')
    batch.box(0, 0, 0, 1, 1, 1, 0xffffff)
    const before = batch.xyz.length / 3
    batch.part('cut:test', 'stone')
    trim(batch, [[1, 0, 0, 0]])
    const mesh = batch.mesh(solid),
      finish = mesh.geometry.attributes.finish
    expect(finish.count).toBeGreaterThan(before)
    expect(finish.getX(0)).toBe(1)
    for (let i = before; i < finish.count; i++) expect(finish.getX(i)).toBe(2)
    mesh.geometry.dispose()
  })
})
