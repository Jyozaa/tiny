import { Batch, V, color, type Tint, type Vec } from './mesh'
import { tau } from './world'

// Sweep elliptical sections along a spine. Parallel transport keeps the
// cross section from flipping as a branch turns past vertical.
export type Ring = [Vec, number, number?]
export function sweep(b: Batch, path: Ring[], paint: Tint, n = 7, rough = 0) {
  const start = b.xyz.length / 3
  let u = new V(1, 0, 0)
  const c = color(paint)
  for (let j = 0; j < path.length; j++) {
    const [center, w, h = w] = path[j]
    const tangent = path[Math.min(path.length - 1, j + 1)][0]
      .clone()
      .sub(path[Math.max(0, j - 1)][0])
      .normalize()
    if (Math.abs(tangent.dot(u)) > 0.99) u = Math.abs(tangent.y) < 0.9 ? new V(0, 1, 0) : new V(0, 0, 1)
    const v = new V().crossVectors(tangent, u).normalize()
    u = new V().crossVectors(v, tangent)
    for (let k = 0; k < n; k++) {
      const t = (tau * k) / n,
        a = Math.cos(t),
        d = Math.sin(t)
      const f = 1 + rough * (0.65 * Math.sin(t * 3 + j * 0.31) + 0.35 * Math.cos(t * 5 - j * 0.27))
      const p = center
        .clone()
        .addScaledVector(u, a * w * f)
        .addScaledVector(v, d * h * f)
      const normal = u
        .clone()
        .multiplyScalar(a * h)
        .addScaledVector(v, d * w)
        .normalize()
      const slope =
        (path[Math.max(0, j - 1)][1] - path[Math.min(path.length - 1, j + 1)][1]) /
        Math.max(0.001, path[Math.min(path.length - 1, j + 1)][0].distanceTo(path[Math.max(0, j - 1)][0]))
      normal.addScaledVector(tangent, slope).normalize()
      b.xyz.push(p.x, p.y, p.z)
      b.norm.push(normal.x, normal.y, normal.z)
      const shade = 1 + rough * Math.sin(k * 4.1 + j * 0.16)
      b.rgb.push(c.r * shade, c.g * shade, c.b * shade)
      if (j) {
        const i = start + (j - 1) * n + k,
          l = start + (j - 1) * n + ((k + 1) % n)
        b.index.push(i, l, l + n, i, l + n, i + n)
      }
    }
  }
  const end = start + n * (path.length - 1)
  for (let i = 1; i < n - 1; i++) b.index.push(start, start + i + 1, start + i, end, end + i, end + i + 1)
}
