import * as T from 'three'
import { plumage } from './light'

// Keep articulation in a separate transform hierarchy. Each animal submits a
// single indexed skin, with immutable colours and topology, to all three passes.
export class Skin {
  private parts: T.Mesh[] = []
  private normal = new T.Matrix3()
  private point = new T.Vector3()
  private positions: T.BufferAttribute
  private normals: T.BufferAttribute
  mesh: T.Mesh
  constructor(private root: T.Object3D) {
    const geometry = new T.BufferGeometry()
    const indices: number[] = [],
      colors: number[] = []
    let count = 0
    root.traverse((node) => {
      if (!(node instanceof T.Mesh)) return
      this.parts.push(node)
      const g = node.geometry
      for (const index of g.index.array) indices.push(index + count)
      for (const value of g.attributes.color.array) colors.push(value)
      count += g.attributes.position.count
    })
    const stream = () => new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage)
    geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geometry.setAttribute('position', (this.positions = stream()))
    geometry.setAttribute('normal', (this.normals = stream()))
    geometry.setIndex(indices)
    this.mesh = new T.Mesh(geometry, plumage)
    this.mesh.castShadow = this.mesh.receiveShadow = true
    geometry.boundingSphere = new T.Sphere(new T.Vector3(), 1.6)
  }
  update() {
    this.mesh.visible = this.root.visible && this.root.scale.x > 0
    if (!this.mesh.visible) return
    this.root.updateMatrixWorld()
    let offset = 0
    const v = this.point
    for (const part of this.parts) {
      this.normal.getNormalMatrix(part.matrixWorld)
      const { position, normal } = part.geometry.attributes
      for (let i = 0; i < position.count; i++, offset++) {
        v.fromBufferAttribute(position, i).applyMatrix4(part.matrixWorld)
        this.positions.setXYZ(offset, v.x, v.y, v.z)
        v.fromBufferAttribute(normal, i).applyNormalMatrix(this.normal)
        this.normals.setXYZ(offset, v.x, v.y, v.z)
      }
    }
    this.positions.needsUpdate = this.normals.needsUpdate = true
    this.mesh.geometry.boundingSphere!.center.copy(this.root.position)
  }
}
