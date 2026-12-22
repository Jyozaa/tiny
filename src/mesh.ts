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
export type Family = 'lime' | 'stone' | 'timber' | 'tile' | 'leaf' | 'glass'
export interface Part {
  id: string
  family: Family
  start: number
  end: number
  delay: number
}
// A chamfered block needs only 24 shared vertices. Normals lean slightly
// across each arris, preserving the broad, flat faces of dressed stone.
function chamfer() {
  const g = new T.BufferGeometry(),
    positions: number[] = [],
    normals: number[] = [],
    ix: number[] = []
  for (let i = 0; i < 8; i++) {
    const sign = [i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1]
    for (let j = 0; j < 3; j++)
      for (let k = 0; k < 3; k++) {
        positions.push(sign[k] * (k === j ? 0.5 : 0.433))
        normals.push(sign[k] * (k === j ? 0.989 : 0.104))
      }
  }
  function face(...ids: number[]) {
    const points = ids.map((i) => new V().fromArray(positions, i * 3))
    if (points[1].clone().sub(points[0]).cross(points[2].clone().sub(points[0])).dot(points[0]) < 0)
      ids.reverse()
    for (let j = 2; j < ids.length; j++) ix.push(ids[0], ids[j - 1], ids[j])
  }
  for (let i = 0; i < 8; i++) {
    face(i * 3, i * 3 + 1, i * 3 + 2)
    for (let k = 0; k < 3; k++) {
      const m = 1 << k,
        j = (k + 1) % 3,
        l = (k + 2) % 3
      if (!(i & m)) face(i * 3 + j, i * 3 + l, (i + m) * 3 + l, (i + m) * 3 + j)
      if (!(i & ~m))
        face(i * 3 + k, (i + (1 << j)) * 3 + k, (i + (1 << j) + (1 << l)) * 3 + k, (i + (1 << l)) * 3 + k)
    }
  }
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  g.setIndex(ix)
  return g
}
const dressed = chamfer()
// Small library of hand-split faces. Offset all three vertices of a
// chamfered corner together so the bevel stays closed.
const rubble = Array.from({ length: 12 }, (_, i) => {
  const block = dressed.clone()
  const p = block.attributes.position
  for (let j = 0; j < 8; j++) {
    const phase = i * 19.17 + j * 23.41
    for (let k = j * 3; k < j * 3 + 3; k++) {
      p.setXYZ(
        k,
        p.getX(k) + 0.016 * Math.sin(phase),
        p.getY(k) + 0.032 * Math.cos(phase * 1.61),
        p.getZ(k) + 0.036 * Math.sin(phase * 2.3),
      )
    }
  }
  return block
})
export class Batch {
  parts: Part[] = []
  cuts: number[] = []
  constructor(public detailed = false) {}
  part(id: string, family: Family, delay = 0) {
    const previous = this.parts.at(-1)
    if (previous) previous.end = this.xyz.length
    this.parts.push({ id, family, delay, start: this.xyz.length, end: 0 })
  }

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
  stone(
    key: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: Tint,
    rz = 0,
    ry = 0,
  ) {
    this.add(
      rubble[Math.abs(key % rubble.length)],
      new V(x, y, z),
      new V(w, h, d),
      c,
      q.setFromEuler(new T.Euler(0, ry, rz, 'YXZ')),
    )
  }
  box(x: number, y: number, z: number, w: number, h: number, d: number, c: Tint, rz = 0, rx = 0, ry = 0) {
    this.add(
      this.detailed && Math.min(w, h, d) > 0.061 && Math.max(w, h, d) < 2.2 ? dressed : cube,
      new V(x, y, z),
      new V(w, h, d),
      c,
      q.setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')),
    )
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
      round ? rods.get(round)! : this.detailed && Math.min(w, d) > 0.061 ? dressed : cube,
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
  mesh(material: T.Material, shadows = true, building?: { h: number; wear?: number }) {
    const g = new T.BufferGeometry()
    for (const [name, v] of [
      ['position', this.xyz],
      ['color', this.rgb],
      ['normal', this.norm],
    ] as const)
      g.setAttribute(name, new T.Float32BufferAttribute(v, 3))
    g.setIndex(this.index)
    if (this.parts.length) {
      this.parts.at(-1)!.end = this.xyz.length
      g.userData.parts = this.parts
      if (this.cuts.length) g.userData.cuts = new Float64Array(this.cuts)
    }
    // Keep one draw for the assembly, including mixed masonry, joinery and tiles.
    if (material.name === 'solid') {
      const finish = new Uint8Array(this.xyz.length / 3)
      for (const p of this.parts)
        finish.fill(
          p.family === 'tile' ? 2 : p.family === 'timber' ? 1 : p.family === 'lime' ? 3 : 0,
          p.start / 3,
          p.end / 3,
        )
      // A cut can itself be clipped again. Resolve parent vertices in order.
      for (let i = 0; i < this.cuts.length; i += 4) finish[this.cuts[i]] = finish[this.cuts[i + 1]]
      const shelter = new Uint8Array(finish.length * 2)
      if (building) {
        for (let i = 0; i < finish.length; i++) {
          shelter[2 * i] = Math.round((building.wear ?? 0.52) * 255)
          shelter[2 * i + 1] = Math.round(building.h * 20)
        }
      }
      g.setAttribute('shelter', new T.BufferAttribute(shelter, 2))
      g.setAttribute('finish', new T.BufferAttribute(finish, 1))
    }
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
