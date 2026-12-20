import { Batch, V, type Tint } from './mesh'
import { tau } from './world'
export function blossom(b: Batch, x: number, y: number, z: number, s: number, c: Tint) {
  const phase = 2.4 * Math.sin(x * 11 + z * 24),
    lean = 0.46 * Math.sin(3 * z + x * 8)
  for (let k = 0; k < 5; k++) {
    const a = (k * tau) / 5 + phase,
      dx = Math.cos(a) * s,
      dz = Math.sin(a) * s
    const point = (u: number, v: number, h: number) =>
      new V(x + dx * u - dz * v, y + s * h + dx * u * lean, z + dz * u + dx * v)
    const n = new V(-lean, 1, 0.24).normalize()
    const left = point(0.67, 0.397, 0.23),
      right = point(0.67, -0.397, 0.26)
    b.face(point(0.08, 0.08, 0.014), left, right, c, point(0.08, -0.08, 0.014), n)
    b.face(left, point(0.99, 0.21, 0.47), point(0.98, -0.22, 0.44), c, right, n)
  }
  const apex = new V(x, y + s * 0.36, z)
  const ring = Array.from(
    { length: 5 },
    (_, k) =>
      new V(x + Math.cos((k * tau) / 5) * s * 0.38, y + 0.13 * s, z + Math.sin((k * tau) / 5) * s * 0.38),
  )
  for (let j = 0; j < 5; j++) b.face(apex, ring[(j + 1) % 5], ring[j], '#f3af3a')
}
