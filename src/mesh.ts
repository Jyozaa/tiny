import * as T from 'three'
export const V = T.Vector3
export type Vec = T.Vector3
export type Tint = T.ColorRepresentation
const cube = new T.BoxGeometry(),
  ball = new T.IcosahedronGeometry(1, 1),
  pebble = new T.IcosahedronGeometry(1, 0)
const rods = new Map<number, T.CylinderGeometry>()
const up = new V(0, 1, 0),
  temp = new V(),
  mat = new T.Matrix4(),
  normal = new T.Matrix3(),
  q = new T.Quaternion(),
  unit = new T.Quaternion()
const palette = new Map<string | number, T.Color>()
export function color(c: Tint) {
  if (c instanceof T.Color) return c
  if (!palette.has(c)) palette.set(c, new T.Color(c))
  return palette.get(c)!
}
export function tone(c: Tint, n: number) {
  return color(c).clone().multiplyScalar(n)
}
export class Batch {
  xyz: number[] = []
  rgb: number[] = []
  norm: number[] = []
  index: number[] = []
  frame = new T.Matrix4()
  place(x = 0, y = 0, z = 0, rot = 0) {
    this.frame.makeRotationY(rot).setPosition(x, y, z)
    return this
  }
  add(g: T.BufferGeometry, p: Vec, s: Vec, c: Tint, rot = unit) {
    mat.compose(p, rot, s).premultiply(this.frame)
    normal.getNormalMatrix(mat)
    const start = this.xyz.length / 3,
      co = color(c),
      a = g.attributes
    for (let i = 0; i < a.position.count; i++) {
      temp.fromBufferAttribute(a.position, i).applyMatrix4(mat)
      this.xyz.push(temp.x, temp.y, temp.z)
      temp.fromBufferAttribute(a.normal, i).applyNormalMatrix(normal)
      this.norm.push(temp.x, temp.y, temp.z)
      this.rgb.push(co.r, co.g, co.b)
    }
    if (g.index) for (const i of g.index.array) this.index.push(start + i)
    else for (let i = 0; i < a.position.count; i++) this.index.push(start + i)
  }
  box(x: number, y: number, z: number, w: number, h: number, d: number, c: Tint, rz = 0, rx = 0, ry = 0) {
    this.add(cube, new V(x, y, z), new V(w, h, d), c, q.setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')))
  }
  blob(x: number, y: number, z: number, w: number, h: number, d: number, c: Tint, rough = false) {
    this.add(rough ? pebble : ball, new V(x, y, z), new V(w, h, d), c, q.setFromAxisAngle(up, x + y * 2))
  }
  beam(a: Vec, b: Vec, w: number, d: number, c: Tint, round = 0) {
    const v = b.clone().sub(a),
      l = v.length()
    if (l < 0.0001) return
    if (round && !rods.has(round)) rods.set(round, new T.CylinderGeometry(0.38, 0.5, 1, round))
    this.add(
      round ? rods.get(round)! : cube,
      a.clone().lerp(b, 0.5),
      new V(w, l, d),
      c,
      q.setFromUnitVectors(up, v.normalize()),
    )
  }
  face(a: Vec, b: Vec, c: Vec, t: Tint, d?: Vec, n?: Vec) {
    const start = this.xyz.length / 3,
      co = color(t)
    const dir = n ?? new V().subVectors(b, a).cross(temp.subVectors(c, a)).normalize()
    dir.transformDirection(this.frame)
    for (const p of d ? [a, b, c, d] : [a, b, c]) {
      temp.copy(p).applyMatrix4(this.frame)
      this.xyz.push(temp.x, temp.y, temp.z)
      this.norm.push(dir.x, dir.y, dir.z)
      this.rgb.push(co.r, co.g, co.b)
    }
    this.index.push(start, start + 1, start + 2)
    if (d) this.index.push(start, start + 2, start + 3)
  }
  mesh(material: T.Material, shadows = true) {
    const g = new T.BufferGeometry()
    for (const [name, v] of [
      ['position', this.xyz],
      ['color', this.rgb],
      ['normal', this.norm],
    ] as const)
      g.setAttribute(name, new T.Float32BufferAttribute(v, 3))
    g.setIndex(this.index)
    const obj = new T.Mesh(g, material)
    obj.castShadow = shadows
    obj.receiveShadow = true
    return obj
  }
}
export function dispose(group: T.Object3D) {
  group.removeFromParent()
  group.traverse((m) => {
    if (m instanceof T.Mesh || m instanceof T.Line || m instanceof T.Points) m.geometry.dispose()
  })
}
