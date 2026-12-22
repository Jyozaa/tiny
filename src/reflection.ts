import * as T from 'three'
import { V } from './mesh'

export const mirror = { value: null as T.Texture | null },
  project = { value: new T.Matrix4() },
  level = { value: -100 }
export const second = {
  mirror: { value: null as T.Texture | null },
  project: { value: new T.Matrix4() },
  level: { value: -100 },
}
export const first = { mirror, project, level }
// Each persistent slot owns one projection and texture. Its projection stays paired with
// the last texture, even when the camera moves between refreshes.
export class Reflection {
  target = new T.WebGLRenderTarget(448, 288)
  constructor(private slot = first) {}
  eye = new T.PerspectiveCamera()
  last = -1
  location = new V()
  rotation = new T.Quaternion()
  update(renderer: T.WebGLRenderer, scene: T.Scene, camera: T.PerspectiveCamera, y: number, low: boolean) {
    const { level, project, mirror } = this.slot
    if (y === -100 || low || camera.position.y <= y + 0.01) {
      if (level.value !== -100) {
        this.target.dispose()
        mirror.value = null
      }
      level.value = -100
      return
    }
    const now = performance.now()
    const moving =
      camera.position.distanceToSquared(this.location) > 0.002 ||
      1 - Math.abs(camera.quaternion.dot(this.rotation)) > 0.000002
    if (y === level.value && now - this.last < (moving ? 32 : 118)) return
    this.location.copy(camera.position)
    this.rotation.copy(camera.quaternion)
    this.last = now
    const eye = this.eye
    eye.copy(camera)
    eye.position.y = 2 * y - camera.position.y
    const forward = camera.getWorldDirection(new V())
    forward.y *= -1
    eye.up.set(0, -1, 0)
    eye.lookAt(forward.add(eye.position))
    eye.updateMatrixWorld()
    // Replace the near plane with the shoreline in reflected eye space.
    const plane = new T.Plane(new V(0, 1, 0), -y).applyMatrix4(eye.matrixWorldInverse)
    const clip = new T.Vector4(...plane.normal.toArray(), plane.constant)
    const q = new T.Vector4(Math.sign(clip.x), Math.sign(clip.y), 1, 1).applyMatrix4(
      eye.projectionMatrixInverse,
    )
    clip.multiplyScalar(2 / clip.dot(q))
    const m = eye.projectionMatrix.elements
    m[2] = clip.x
    m[6] = clip.y
    m[10] = clip.z + 1
    m[14] = clip.w
    project.value.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse)
    eye.layers.set(0)
    const shadows = renderer.shadowMap.autoUpdate
    renderer.shadowMap.autoUpdate = false
    renderer.setRenderTarget(this.target)
    renderer.render(scene, eye)
    renderer.setRenderTarget(null)
    renderer.shadowMap.autoUpdate = shadows
    level.value = y
    mirror.value = this.target.texture
  }
}
