import { Mesh, Object3D, BufferAttribute } from 'three'
import { dispose, type Part } from './mesh'
import { clamp } from './world'

type Track = {
  cuts?: Float64Array
  attr: BufferAttribute
  goal: Float32Array
  delta: Float32Array
  parts: Part[]
  age: number
}
const duration = { lime: 0.208, stone: 0.183, timber: 0.245, tile: 0.208, leaf: 0.56, glass: 0.27 }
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
  retiring = new Map<string, { obj: Object3D; age: number; tracks: Track[] }>()
  release(id: string) {
    const r = this.retiring.get(id)
    if (r) {
      dispose(r.obj)
      this.retiring.delete(id)
    }
  }
  // Reuse the outgoing geometry. For an individual removal compact the
  // index in place, leaving only the deleted faces eligible for rendering.
  remove(id: string, obj: Object3D, only?: Set<string>) {
    this.release(id)
    this.tracks.delete(obj)
    const tracks: Track[] = []
    obj.traverse((m) => {
      if (!(m instanceof Mesh)) return
      const geo = m.geometry,
        attr = geo.attributes.position as BufferAttribute
      const parts = ((geo.userData.parts as Part[]) ?? []).filter(
        (p) => p.end > p.start && !p.id.startsWith('cut:') && (!only || only.has(p.id)),
      )
      if (!parts.length) {
        m.visible = false
        return
      }
      const cuts = geo.userData.cuts as Float64Array | undefined
      if (only) {
        const active = new Uint8Array(attr.count)
        for (const p of parts) active.fill(1, p.start / 3, p.end / 3)
        if (cuts) for (let i = 0; i < cuts.length; i += 4) active[cuts[i]] = active[cuts[i + 1]]
        const index = geo.index
        let out = 0
        for (let i = 0; i < index.count; i++) {
          const v = index.array[i]
          if (active[v]) index.array[out++] = v
        }
        index.needsUpdate = true
        geo.setDrawRange(0, out)
      }
      const goal = new Float32Array(attr.array),
        delta = new Float32Array(goal.length)
      for (const p of parts) {
        let x = 0,
          y = 0,
          z = 0
        for (let j = p.start; j < p.end; j += 3) {
          x += goal[j]
          y += goal[j + 1]
          z += goal[j + 2]
        }
        const k = 3 / (p.end - p.start)
        // Withdraw individual fittings into their reveals. Keep the roof
        // seated on its walls throughout a full dismantling.
        const scale = only ? 0.88 : 0
        for (let j = p.start; j < p.end; j += 3) {
          delta[j] = (x * k - goal[j]) * scale
          delta[j + 1] = only ? (y * k - goal[j + 1]) * 0.94 : -Math.max(0, goal[j + 1]) - 0.27
          delta[j + 2] = (z * k - goal[j + 2]) * scale
        }
      }
      tracks.push({ parts, attr, delta, goal, cuts, age: 0 })
    })
    if (tracks.length) this.retiring.set(id, { obj, age: 0, tracks })
    else dispose(obj)
  }
  private seams(track: Track) {
    const { cuts, attr, goal } = track
    if (!cuts) return
    for (let i = 0; i < cuts.length; i += 4)
      for (let axis = 0; axis < 3; axis++) {
        const k = cuts[i] * 3 + axis,
          a = cuts[i + 1] * 3 + axis,
          b = cuts[i + 2] * 3 + axis,
          t = cuts[i + 3]
        attr.array[k] = goal[k] + (attr.array[a] - goal[a]) * (1 - t) + (attr.array[b] - goal[b]) * t
      }
  }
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
          if (max <= (family === 'tile' ? 0.67 : 1.5)) {
            parts.push({ ...p, delay: -1 })
            continue
          }
          delta.fill(0, start, end)
        }
        if (id === 'soil') {
          delta.fill(0, start, end)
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
            delta[j + 1] = 0.094 * amount
          } else if (family === 'stone' || family === 'lime')
            delta[j + 1] = amount * (id === 'envelope' ? -0.045 : 0.052)
          else if (family === 'glass') delta[j + 1] = -0.056 * amount
          else {
            delta[j + 1] = -0.065 * amount
            if (!id.startsWith('span') && !id.startsWith('tread')) delta[j] = -0.012 * x * amount
          }
        }
        parts.push({ ...p, delay: previous ? 0 : p.delay })
      }
      if (parts.length) tracks.push({ attr, goal, delta, parts, age: 0, cuts: geo.userData.cuts })
    })
    if (tracks.length) {
      this.tracks.set(next, tracks)
      this.update(next, tracks, 0)
    }
  }
  step(dt: number) {
    for (const [id, r] of this.retiring) {
      r.age += dt
      if (r.age >= 0.19) {
        this.release(id)
        continue
      }
      for (const track of r.tracks) {
        const { attr, parts, goal, delta } = track
        for (const p of parts) {
          const t = clamp(r.age / 0.19)
          const u = t * t * (3 - 2 * t)
          for (let j = p.start; j < p.end; j++) attr.array[j] = goal[j] + u * delta[j]
        }
        this.seams(track)
        attr.needsUpdate = true
      }
    }
    for (const [obj, tracks] of this.tracks) this.update(obj, tracks, dt)
  }
  private update(obj: Object3D, tracks: Track[], dt: number) {
    let finished = true
    for (const track of tracks) {
      const { attr, goal, delta, parts } = track
      const age = (track.age += dt)
      for (const { family, delay, start, end } of parts) {
        const t =
          delay < 0
            ? clamp(age / (family === 'tile' ? 0.055 : family === 'glass' ? 0.068 : 0.048))
            : clamp((age - delay) / duration[family])
        if (t < 1) finished = false
        let f = (1 - t) ** 3
        if (delay >= 0) {
          if (family === 'stone' || family === 'lime')
            f = t < 0.68 ? 1 - (t / 0.68) ** 2 : -0.033 * Math.sin(((1 - t) * Math.PI) / 0.32)
          else if (family === 'timber' || family === 'leaf')
            f = (1 - t) ** 2 * Math.cos(t * (family === 'leaf' ? 4.3 : 3.25))
          else if (family === 'tile') f = (1 - t) ** 2 * (1 + 2 * t)
        }
        for (let j = start; j < end; j++) attr.array[j] = goal[j] + delta[j] * f
      }
      this.seams(track)
      attr.needsUpdate = true
    }
    if (finished) this.tracks.delete(obj)
  }
}
