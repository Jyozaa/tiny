import { Plane, Raycaster, Vector2, Vector3 as V, type PerspectiveCamera } from 'three'
import { angle, clamp, globalPoint, type Item } from './world'
import type { Grip } from './grips'

export function anchor(a: Item, key: Grip, base: number) {
  const edge = a.w / 2,
    front = a.d / 2
  const dims: Partial<Record<Grip, number[]>> = {
    w: [edge, a.h * 0.42, 0],
    left: [-edge, a.h * 0.42, 0],
    d: [0, a.h * 0.42, front],
    back: [0, a.h * 0.42, -front],
    h: [0, a.h, front],
    lift: [0, 0, 0],
    angle: [edge + 0.4, 0, front + 0.4],
    pitch: [a.profile === 'Offset' ? -edge * 0.31 : a.profile === 'Lean-to' ? -edge : 0, a.h + a.pitch, 0],
    eaves: [edge + a.eaves, a.h, 0],
    curve: [edge * 0.5, a.h + a.pitch * 0.5, front],
  }
  const [x, y, z] = dims[key] ?? [0, 0, 0],
    q = globalPoint(a, x, z)
  return new V(q.x, y + base, q.z)
}
export function constrain(a: Item, key: Grip, change: number) {
  const k = key === 'left' ? 'w' : key === 'back' ? 'd' : key
  if (k === 'angle') return { ...a, angle: (a.angle + change) % 360 }
  const ranges = {
    w: [1.8, 12],
    d: [1.8, 12],
    h: [a.flat ? 0.55 : 1.9, 10],
    lift: [0, 5],
    pitch: [0.45, 6],
    eaves: [0.08, 0.8],
    curve: [-0.32, 0.5],
    thickness: [0.55, 1.85],
  }
  const [lo, hi] = ranges[k],
    n = clamp(a[k] + change, lo, hi)
  const b = { ...a, [k]: n }
  if (k === 'lift' && n < 1.8) b.passage = false
  if (k === 'w' || k === 'd') {
    if (a.kind === 'Tower') b.d = b.w = n
    else {
      const half = (n - a[k]) * (key === k ? 0.5 : -0.5)
      Object.assign(b, globalPoint(a, k === 'w' ? half : 0, k === 'd' ? half : 0))
    }
  }
  return b
}

// Freeze the projection and solve against the plane containing the chosen
// axis that most directly faces the viewer. Measure from the real anchor,
// irrespective of any screen padding on the grip itself.
export function spatialDrag(
  a: Item,
  key: Grip,
  base: number,
  camera: PerspectiveCamera,
  width: number,
  height: number,
) {
  const cam = camera.clone(),
    origin = anchor(a, key, base),
    rot = angle(a)
  const axis = new V(0, 1, 0)
  if (key === 'w' || key === 'left' || key === 'eaves') axis.set(Math.cos(rot), 0, -Math.sin(rot))
  if (key === 'd' || key === 'back') axis.set(Math.sin(rot), 0, Math.cos(rot))
  if (key === 'left' || key === 'back') axis.negate()
  const sight = cam.position.clone().sub(origin).normalize()
  const normal = sight.clone().addScaledVector(axis, -sight.dot(axis))
  const turn = key === 'angle'
  const plane = new Plane().setFromNormalAndCoplanarPoint(turn ? axis : normal.normalize(), origin)
  const screen = origin.clone().project(cam),
    ray = new Raycaster()
  const facing = Math.sqrt(Math.max(0, 1 - sight.dot(axis) ** 2))
  const unit = (2 * cam.position.distanceTo(origin) * Math.tan((cam.fov * Math.PI) / 360)) / height
  return (dx: number, dy: number) => {
    ray.setFromCamera(new Vector2(screen.x + (2 * dx) / width, screen.y - (2 * dy) / height), cam)
    const pt = ray.ray.intersectPlane(plane, new V())
    if (turn) {
      const start = Math.atan2(origin.x - a.x, origin.z - a.z)
      const delta =
        pt && Math.abs(ray.ray.direction.y) > 0.09 ? Math.atan2(pt.x - a.x, pt.z - a.z) - start : dx * 0.011
      return constrain(a, key, (Math.atan2(Math.sin(delta), Math.cos(delta)) * 180) / Math.PI)
    }
    // At a vanishing point the projected axis has no reliable direction.
    const d =
      facing < 0.24 || !pt || Math.abs(ray.ray.direction.dot(plane.normal)) < 0.12
        ? (key === 'w' || key === 'left' || key === 'eaves' ? dx : -dy) * unit
        : pt.sub(origin).dot(axis)
    return constrain(a, key, key === 'curve' ? (-4 * d) / a.pitch : d)
  }
}
