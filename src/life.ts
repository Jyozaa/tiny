import { Skin } from './rig'
import { Wildlife } from './wildlife'
import { breeze } from './weather'
import * as T from 'three'
import { V } from './mesh'
import { random, tau, clamp, brush, building, samples, type Item } from './world'
import { night } from './light'
import type { Stage } from './scene'

const rng = random(307)
function smokeMaterial() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `attribute float fade;varying float v;
 void main(){vec4 pos=modelViewMatrix*vec4(position,1.);v=fade;
 gl_PointSize=(.23+fade*.96)*798./max(1.,-pos.z);gl_Position=projectionMatrix*pos;}`,
    fragmentShader: `varying float v;void main(){
 float d=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,.965,.89,(.097+.035*sin(24.*v))*(1.-v)*(1.-smoothstep(.015,.5,d)));}`,
  })
}
export class Life {
  dust = new T.InstancedMesh(new T.IcosahedronGeometry(0.036, 0), new T.MeshLambertMaterial(), 112)
  sparks = Array.from({ length: 112 }, () => ({ position: new V(), velocity: new V(), life: 0 }))
  transform = new T.Matrix4()
  cursor = 0
  burst(a: Item) {
    const pts = brush(a) ? samples(a) : [a],
      wet = a.kind === 'Pond',
      leaf = ['Tree', 'Blossom', 'Flowers', 'Rose'].includes(a.kind)
    const tint = new T.Color(wet ? '#99e6eb' : leaf ? '#c8d766' : building(a) ? '#efd7b7' : '#c4a071')
    for (let i = 0; i < Math.min(47, 12 + pts.length); i++) {
      const id = this.cursor++ % 112,
        s = this.sparks[id],
        p = pts[i % pts.length],
        t = rng() * tau
      const d = building(a) ? a.w * 0.59 : a.w * rng() * 0.65
      const x = p.x + d * Math.sin(t),
        z = p.z + d * Math.cos(t),
        f = this.stage.field.at(x, z)
      s.position.set(x, Math.max(f.y, f.water) + 0.07, z)
      s.velocity.set(Math.sin(t) * 0.52, rng() * (wet ? 2.4 : 1.5) + 0.62, Math.cos(t) * 0.52)
      s.life = 0.34 + rng() * 0.36
      this.dust.setColorAt(id, tint)
    }
    this.dust.instanceColor!.needsUpdate = true
  }
  private world = ''
  private drift = new T.Points(
    new T.BufferGeometry(),
    new T.PointsMaterial({ transparent: true, depthWrite: false }),
  )
  private fall = new T.BufferAttribute(new Float32Array(232 * 3), 3)
  glow = new T.BufferGeometry()
  lamps = new T.BufferAttribute(new Float32Array(2048 * 3), 3)
  smoke = new T.BufferGeometry()
  pos = new T.BufferAttribute(new Float32Array(720 * 3), 3)
  fade = new T.BufferAttribute(new Float32Array(720), 1)
  t = 0
  skins: Skin[] = []
  wildlife: Wildlife
  constructor(public stage: Stage) {
    this.dust.frustumCulled = false
    this.dust.visible = false
    stage.scene.add(this.dust, this.drift)
    this.drift.geometry.setAttribute('position', this.fall)
    this.drift.frustumCulled = false
    this.drift.visible = false
    this.reset()
    const glints = new T.Points(
      this.glow,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        uniforms: { night },
        vertexShader: `void main(){vec4 p=modelViewMatrix*vec4(position,1.);
 gl_PointSize=1080./max(2.,-p.z); gl_Position=projectionMatrix*p;}`,
        fragmentShader: `uniform float night;void main(){float glow=1.-smoothstep(.0,.5,length(gl_PointCoord-.5));
 gl_FragColor=vec4(1.,.48,.11,.102*night*night*glow*glow);}`,
      }),
    )
    this.glow.setAttribute('position', this.lamps)
    glints.frustumCulled = false
    stage.scene.add(glints)
    const puff = new T.Points(this.smoke, smokeMaterial())
    this.smoke.setAttribute('position', this.pos)
    this.smoke.setAttribute('fade', this.fade)
    puff.frustumCulled = false
    stage.scene.add(puff)
    const w = (this.wildlife = new Wildlife())
    for (const animal of w.birds) {
      const skin = new Skin(animal.g)
      this.skins.push(skin)
      stage.scene.add(skin.mesh)
    }
  }
  reset() {
    const { world } = this.stage
    if (this.wildlife) this.wildlife.field = undefined
    this.world = world.id
  }
  step(dt: number) {
    this.t += dt
    const env = this.stage.world.environment,
      winter = env === 'Snowy Forest'
    this.drift.visible = !this.stage.reduced && (winter || env === 'Autumn Grove')
    if (this.drift.visible) {
      const count = winter ? 232 : 37
      this.drift.geometry.setDrawRange(0, count)
      this.drift.material.color.set(winter ? '#f4fbff' : '#d89143')
      this.drift.material.size = winter ? 0.047 : 0.084
      this.drift.material.opacity = (winter ? 0.59 : 0.74) * (1 - night.value * 0.62)
      for (let i = 0; i < count; i++) {
        const t = this.t,
          z = 14 * Math.sin(58.32 * i) + 0.38 * Math.sin(t + i),
          x = 13 * Math.cos(23.51 * i)
        const y = 10 - ((i * 7.382 + t * (0.45 + 0.21 * Math.sin(i))) % 10)
        this.fall.setXYZ(i, x + breeze(x, z, t) * 1.53 + 0.34 * Math.sin(t + i), y, z)
      }
      this.fall.needsUpdate = true
    }
    let active = false
    this.sparks.forEach((s, i) => {
      s.life -= dt
      if (s.life > 0) {
        active = true
        s.velocity.y -= dt * 6
        s.position.addScaledVector(s.velocity, dt)
      }
      const size = clamp(s.life * 2.25)
      this.dust.setMatrixAt(i, this.transform.makeScale(size, size, size).setPosition(s.position))
    })
    this.dust.visible = active
    if (active) this.dust.instanceMatrix.needsUpdate = true
    const { field, objects } = this.stage
    if (this.stage.world.id !== this.world) this.reset()
    let n = 0,
      count = 0
    const bulb = new V()
    const pool = this.stage.light.lamps
    const distances = pool.map(() => Infinity)
    for (const { obj } of objects.values()) {
      if (obj.userData.lights) {
        obj.updateMatrixWorld()
        for (const local of obj.userData.lights) {
          if (count >= 2048) break
          bulb.copy(local).applyMatrix4(obj.matrixWorld)
          this.lamps.setXYZ(count++, bulb.x, bulb.y, bulb.z)
          const d = bulb.distanceToSquared(this.stage.aim) + bulb.y * 2
          const far = distances.indexOf(Math.max(...distances))
          if (d < distances[far]) {
            distances[far] = d
            pool[far].position.copy(bulb)
          }
        }
      }
      if (!obj.userData.smoke || n >= 720) continue
      const at = obj.localToWorld(obj.userData.smoke.clone())
      for (let i = 0; i < 24; i++) {
        const t = (this.t * 0.179 + i / 24 + at.x * 2 + 130) % 1
        this.pos.setXYZ(
          n,
          at.x +
            t * (0.41 + 1.54 * breeze(at.x, at.z, this.t - t * 3)) +
            t * 0.25 * Math.sin(t * 10 + this.t + at.z),
          at.y + t * (2.35 + 0.25 * Math.sin(this.t * 0.73 + at.z - t * 2)),
          at.z + t * 0.33 * Math.cos(t * 9 + at.x - this.t * 0.68),
        )
        this.fade.setX(n++, t)
      }
    }
    pool.forEach((l, i) => (l.distance = Number.isFinite(distances[i]) ? 2.64 : 0.001))
    this.lamps.needsUpdate = true
    this.glow.setDrawRange(0, count)
    this.pos.needsUpdate = this.fade.needsUpdate = true
    this.smoke.setDrawRange(0, n)
    this.wildlife.step(field, dt, this.t, night.value, () =>
      Array.from(objects.values()).flatMap((o) => o.obj.userData.perches ?? []),
    )
    for (const skin of this.skins) skin.update()
  }
}
