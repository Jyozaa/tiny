import * as T from 'three'
import { Batch, V } from './mesh'
import { random, tau, clamp, brush, building, samples, type Item } from './world'
import { solid, night } from './light'
import type { Stage } from './scene'

const rng = random(307)
function sheep() {
  const g = new T.Group(),
    head = new T.Group(),
    body = new Batch(),
    face = new Batch()
  const wool = '#fff2d4',
    dark = '#644a39'
  body.blob(0, 0.4, 0, 0.32, 0.29, 0.49, wool)
  for (let i = 0; i < 23; i++) {
    const t = i * 2.4,
      u = Math.sin(i * 17)
    body.blob(Math.cos(t) * 0.18, 0.44 + u * 0.128, Math.sin(t) * 0.3, 0.17, 0.18, 0.167, wool)
  }
  for (const j of [-1, 1]) {
    for (const k of [-1, 1])
      body.beam(new V(j * 0.16, 0.02, k * 0.26), new V(j * 0.15, 0.4, k * 0.26), 0.077, 0.078, dark, 7)
    face.blob(j * 0.175, 0.07, 0.018, 0.104, 0.046, 0.061, dark)
    face.blob(j * 0.11, 0.013, 0.139, 0.024, 0.03, 0.032, '#241d19')
  }
  face.blob(0, 0, 0.024, 0.15, 0.174, 0.19, dark)
  face.blob(0, 0.126, 0, 0.166, 0.092, 0.151, wool)
  head.position.set(0, 0.42, 0.42)
  head.add(face.mesh(solid))
  g.add(body.mesh(solid), head)
  return { g, head, dir: rng() * tau, wait: 1 + rng() * 2, walk: false, age: 0 }
}
function smokeMaterial() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `attribute float fade;varying float v;
 void main(){vec4 pos=modelViewMatrix*vec4(position,1.);v=fade;
 gl_PointSize=(1.-fade)*750./max(1.,-pos.z);gl_Position=projectionMatrix*pos;}`,
    fragmentShader: `varying float v;void main(){
 float d=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,.965,.89,v*.48*(1.-smoothstep(.06,.5,d)));}`,
  })
}
export class Life {
  dust = new T.InstancedMesh(new T.IcosahedronGeometry(0.052, 0), new T.MeshLambertMaterial(), 112)
  sparks = Array.from({ length: 112 }, () => ({ position: new V(), velocity: new V(), life: 0 }))
  transform = new T.Matrix4()
  cursor = 0
  burst(a: Item) {
    const pts = brush(a) ? samples(a) : [a],
      wet = a.kind === 'Pond',
      leaf = ['Tree', 'Blossom', 'Flowers', 'Rose'].includes(a.kind)
    const tint = new T.Color(wet ? '#99e6eb' : leaf ? '#c8d766' : building(a) ? '#efd7b7' : '#c4a071')
    for (let i = 0; i < Math.min(72, 20 + pts.length); i++) {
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
  flock = Array.from({ length: 6 }, sheep)
  glow = new T.BufferGeometry()
  lamps = new T.BufferAttribute(new Float32Array(2048 * 3), 3)
  smoke = new T.BufferGeometry()
  pos = new T.BufferAttribute(new Float32Array(360 * 3), 3)
  fade = new T.BufferAttribute(new Float32Array(360), 1)
  t = 0
  birds: T.Group[] = []
  constructor(public stage: Stage) {
    this.dust.frustumCulled = false
    this.dust.visible = false
    stage.scene.add(this.dust)
    const spots = [
      [-5.35, 4],
      [-7, 2.6],
      [-9, 4.8],
      [7.29, 0.6],
      [10, -2],
      [-3, 9],
    ]
    this.flock.forEach(({ g }, i) => {
      const [x, z] = spots[i]
      g.position.set(x, 0, z)
      stage.scene.add(g)
    })
    const glints = new T.Points(
      this.glow,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        uniforms: { night },
        vertexShader: `void main(){vec4 p=modelViewMatrix*vec4(position,1.);
 gl_PointSize=2500./max(2.,-p.z); gl_Position=projectionMatrix*p;}`,
        fragmentShader: `uniform float night;void main(){float glow=1.-smoothstep(.0,.5,length(gl_PointCoord-.5));
 gl_FragColor=vec4(1.,.48,.11,.32*night*glow*glow);}`,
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
    for (let i = 0; i < 5; i++) {
      const bird = new T.Group()
      for (const j of [-1, 1]) {
        const b = new Batch()
        b.face(new V(0, 0, -0.14), new V(0.4 * j, 0.03, 0), new V(0, 0, 0.14), '#493f34')
        bird.add(b.mesh(solid, false))
      }
      this.birds.push(bird)
      stage.scene.add(bird)
    }
  }
  step(dt: number) {
    this.t += dt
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
    for (const a of this.flock) {
      const v = a.g.position
      const free = (x: number, z: number) => {
        const f = field.at(x, z)
        return !f.blocked && f.y >= f.water && f.road < 0.2 && Math.hypot(x, z) < 18
      }
      if (!free(v.x, v.z)) {
        a.g.visible = false
        for (let i = 0; i < 16; i++) {
          const x = v.x + (rng() - 0.5) * 5,
            z = v.z + (rng() - 0.5) * 5
          if (free(x, z)) {
            v.x = x
            v.z = z
            a.age = 0
            break
          }
        }
        continue
      }
      a.g.visible = true
      a.age += dt
      a.g.scale.setScalar(clamp(0.3 + a.age * 1.7))
      a.wait -= dt
      if (a.wait <= 0) {
        a.walk = !a.walk
        a.wait = 2 + rng() * 6
        a.dir += rng() * 3 - 1.5
      }
      if (a.walk) {
        a.g.rotation.y += (a.dir - a.g.rotation.y) * (1 - Math.exp(-dt * 3))
        const dx = Math.sin(a.g.rotation.y),
          dz = Math.cos(a.g.rotation.y)
        if (free(v.x + dx * 0.55, v.z + dz * 0.55)) {
          v.x += dx * dt * 0.32
          v.z += dz * dt * 0.32
        } else {
          a.walk = false
          a.dir += 2.6
        }
      }
      a.head.rotation.x +=
        ((a.walk ? 0.07 : 0.87 + 0.19 * Math.sin(this.t * 2 + a.dir)) - a.head.rotation.x) * dt * 4
      a.head.position.y = 0.441 - 0.206 * a.head.rotation.x
      v.y = field.height(v) + (a.walk ? 0.04 * Math.abs(Math.sin(this.t * 7)) : 0)
    }
    let n = 0,
      count = 0
    const bulb = new V()
    for (const { obj } of objects.values()) {
      if (obj.userData.lights) {
        obj.updateMatrixWorld()
        for (const local of obj.userData.lights) {
          if (count >= 2048) break
          bulb.copy(local).applyMatrix4(obj.matrixWorld)
          this.lamps.setXYZ(count++, bulb.x, bulb.y, bulb.z)
        }
      }
      if (!obj.userData.smoke || n >= 360) continue
      const at = obj.localToWorld(obj.userData.smoke.clone())
      for (let i = 0; i < 12; i++) {
        const t = (this.t * 0.255 + i / 12 + at.x * 2 + 130) % 1
        this.pos.setXYZ(
          n,
          at.x + t * t * 1.37 + 0.082 * Math.sin(t * 10 + this.t),
          at.y + t * 1.88,
          at.z + 0.14 * Math.cos(t * 6 + at.x),
        )
        this.fade.setX(n++, (1 - t) * 0.61)
      }
    }
    this.lamps.needsUpdate = true
    this.glow.setDrawRange(0, count)
    this.pos.needsUpdate = this.fade.needsUpdate = true
    this.smoke.setDrawRange(0, n)
    this.birds.forEach((g, i) => {
      const t = this.t * 0.104 + i * 0.108
      g.position.set(16 * Math.cos(t), 11 + i * 0.42, 15 * Math.sin(t) + i * 0.44)
      g.rotation.y = -t
      g.children.forEach((w, k) => (w.rotation.z = (k ? 1 : -1) * (0.16 + 0.49 * Math.sin(t * 78 + i))))
    })
  }
}
