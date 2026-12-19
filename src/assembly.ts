import { Mesh, Object3D, BufferAttribute } from 'three'
import type { Part } from './mesh'
import { clamp } from './world'

type Track = { attr: BufferAttribute; goal: Float32Array; delta: Float32Array; parts: Part[]; age: number }
const duration = { stone: 0.225, timber: 0.32, tile: 0.26, leaf: 0.56, glass: 0.27 }
function meshes(o: Object3D) {
  const result: Mesh[] = []
  o.traverse((m) => {
    if (m instanceof Mesh && m.geometry.userData.parts) result.push(m)
  })
  return result
}
// A track owns just the moving position buffer. Component addresses refer to
// ranges in one draw, so an assembly never adds a draw call per brick or tile.
export class Assembly {
  tracks = new Map<Object3D, Track[]>()
  bind(next: Object3D, previous?: Object3D) {
    const old = previous ? meshes(previous) : []
    if (previous) this.tracks.delete(previous)
    const tracks: Track[] = []
    meshes(next).forEach((m, i) => {
      const geo = m.geometry,
        attr = geo.attributes.position as BufferAttribute
      const prior = old[i]?.geometry
      const source = prior?.attributes.position.array
      const ids = new Map<string, Part>((prior?.userData.parts ?? []).map((p: Part) => [p.id, p]))
      const goal = new Float32Array(attr.array),
        delta = new Float32Array(goal.length),
        parts: Part[] = []
      for (const p of geo.userData.parts as Part[]) {
        const { start, end, id, family } = p
        if (end <= start || id.startsWith('cut:')) continue
        const before = ids.get(id)
        if (before && source && before.end - before.start === end - start) {
          let max = 0
          for (let j = start; j < end; j++) {
            delta[j] = source[j - start + before.start] - goal[j]
            max = Math.max(max, Math.abs(delta[j]))
          }
          if (max < 0.00001) continue
          // Do not interpolate across a topology change (e.g. reindexed roof courses).
          if (max > 0.67) continue
          parts.push({ ...p, delay: -1 })
          continue
        }
        const amount = previous ? 0.35 : 1
        for (let j = start; j < end; j += 3) {
          const x = goal[j],
            y = goal[j + 1],
            z = goal[j + 2]
          if (family === 'leaf') {
            delta[j] = amount * (-0.34 * x + 0.08 * Math.sin(y * 2))
            delta[j + 1] = -0.74 * y * amount
            delta[j + 2] = -0.34 * z * amount
          } else if (family === 'tile') {
            delta[j] = 0.024 * Math.sign(x) * amount
            delta[j + 1] = 0.19 * amount
          } else if (family === 'stone') delta[j + 1] = amount * (id === 'envelope' ? -0.045 : 0.089)
          else if (family === 'glass') delta[j + 1] = -0.105 * amount
          else {
            delta[j + 1] = -0.103 * amount
            if (!id.startsWith('span')) delta[j] = -0.027 * x * amount
          }
        }
        parts.push({ ...p, delay: previous ? 0 : p.delay })
      }
      if (parts.length) tracks.push({ attr, goal, delta, parts, age: 0 })
    })
    if (tracks.length) this.tracks.set(next, tracks)
  }
  step(dt: number) {
    for (const [obj, tracks] of this.tracks) {
      let finished = true
      for (const track of tracks) {
        const { attr, goal, delta, parts } = track
        const age = (track.age += dt)
        for (const { family, delay, start, end } of parts) {
          const t = delay < 0 ? clamp(age / 0.107) : clamp((age - delay) / duration[family])
          if (t < 1) finished = false
          let f = (1 - t) ** 3
          if (delay >= 0) {
            if (family === 'stone')
              f = t < 0.68 ? 1 - (t / 0.68) ** 2 : -0.093 * Math.sin(((1 - t) * Math.PI) / 0.32)
            else if (family === 'timber' || family === 'leaf') f = (1 - t) ** 2 * Math.cos(t * 4.3)
            else if (family === 'tile') f = (1 - t) ** 2 * (1 + 2 * t)
          }
          for (let j = start; j < end; j++) attr.array[j] = goal[j] + delta[j] * f
        }
        attr.needsUpdate = true
      }
      if (finished) this.tracks.delete(obj)
    }
  }
}
