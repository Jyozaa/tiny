import * as T from 'three'
import { Batch, V } from './mesh'
import { random, tau, clamp, brush, building, samples, type Item } from './world'
import { solid, night } from './light'
import type { Stage } from './scene'

const rng = random(307)
function sheep() {
  const g = new T.Group(),
    head = new T.Group(),
    legs: T.Mesh[] = [],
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
    for (const k of [-1, 1]) {
      const leg = new Batch()
      leg.beam(new V(0, 0, 0), new V(0, -0.298, 0.021), 0.097, 0.095, dark, 7)
      leg.blob(0, -0.292, 0.031, 0.05, 0.052, 0.061, '#44382f')
      const mesh = leg.mesh(solid)
      mesh.position.set(j * 0.151, 0.319, k * 0.246)
      g.add(mesh)
      legs.push(mesh)
    }
    face.blob(j * 0.175, 0.07, 0.018, 0.104, 0.046, 0.061, dark)
    face.blob(j * 0.11, 0.013, 0.139, 0.024, 0.03, 0.032, '#241d19')
  }
  face.blob(0, 0, 0.024, 0.15, 0.174, 0.19, dark)
  face.blob(0, 0.126, 0, 0.166, 0.092, 0.151, wool)
  head.position.set(0, 0.42, 0.42)
  head.add(face.mesh(solid))
  g.add(body.mesh(solid), head)
  const dir = rng() * tau
  g.rotation.y = dir
  return { g, head, legs, pace: 0, dir, wait: 1 + rng() * 2, walk: false, age: 0 }
}
function smokeMaterial() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `attribute float fade;varying float v;
 void main(){vec4 pos=modelViewMatrix*vec4(position,1.);v=fade;
 gl_PointSize=(1.-fade)*750./max(1.,-pos.z);gl_Position=projectionMatrix*pos;}`,
    fragmentShader: `varying float v;void main(){
 float d=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,.965,.89,v*.31*(1.-smoothstep(.06,.5,d)));}`,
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
    for (let i = 0; i < 5; i++) {
      const bird = new T.Group()
      for (const j of [-1, 1]) {
        const b = new Batch()
        b.face(new V(0, 0, -0.14), new V(0.4 * j, 0.03, 0), new V(0, 0, 0.14), '#493f34')
        b.face(
          new V(j * 0.16, 0.01, -0.08),
          new V(0.462 * j, 0.029, -0.109),
          new V(0.28 * j, 0.023, 0.05),
          '#584c40',
        )
        if (j === 1) b.blob(0, 0, 0, 0.068, 0.067, 0.188, '#4b453d')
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
      const escape = !free(v.x, v.z)
      a.age += dt
      a.wait -= dt
      const forward = (t: number, r: number) => free(v.x + Math.sin(t) * r, v.z + Math.cos(t) * r)
      if (escape && !forward(a.dir, 0.8)) {
        // Walk toward the closest clear pasture, including after a terrain edit.
        outer: for (let d = 0.65; d <= 8; d += 0.64)
          for (let j = 0; j < 16; j++) {
            const t = a.g.rotation.y + (Math.ceil(j / 2) * (j % 2 ? 1 : -1) * tau) / 16
            if (forward(t, d)) {
              a.dir = t
              break outer
            }
          }
        a.walk = true
        a.wait = 0.86
      } else if (a.wait <= 0) {
        a.walk = !a.walk
        a.wait = 2 + rng() * 6
        a.dir += rng() * 2.86 - 1.43
      }
      if (!escape && a.walk && !forward(a.dir, 0.79)) {
        for (const offset of [1, -1, 1.8, -1.8, 2.7, Math.PI]) {
          if (forward(a.dir + offset, 0.79)) {
            a.dir += offset
            break
          }
        }
      }
      const turn = a.dir - a.g.rotation.y
      a.g.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 3))
      const dir = a.g.rotation.y
      const moving = escape || (a.walk && forward(dir, 0.56) && Math.cos(turn) > 0.6)
      const speed = moving ? (escape ? 0.72 : 0.336) : 0
      a.pace += speed * dt * 16
      v.x += Math.sin(dir) * dt * speed
      v.z += Math.cos(dir) * dt * speed
      v.y = field.height(v)
      a.legs.forEach((leg, i) => {
        const phase = a.pace + (i === 1 || i === 2 ? Math.PI : 0)
        const x = v.x + leg.position.x * Math.cos(dir) + leg.position.z * Math.sin(dir)
        const z = v.z - leg.position.x * Math.sin(dir) + leg.position.z * Math.cos(dir)
        leg.position.y =
          0.316 +
          clamp(field.at(x, z).y - v.y, -0.14, 0.14) +
          (moving ? 0.062 * Math.max(0, Math.cos(phase)) : 0)
        leg.rotation.x = moving ? 0.36 * Math.sin(phase) : 0
      })
      a.head.rotation.y = 0.155 * Math.sin(this.t * 1.42 + a.dir)
      a.head.rotation.x +=
        ((moving ? 0.105 : 0.51 + 0.36 * Math.sin(a.age * 1.28 + a.dir) + 0.056 * Math.sin(this.t * 6)) -
          a.head.rotation.x) *
        (1 - Math.exp(-dt * 4))
      a.head.position.y = 0.469 - 0.263 * a.head.rotation.x + (moving ? 0.026 * Math.sin(2 * a.pace) : 0)
    }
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
      if (!obj.userData.smoke || n >= 360) continue
      const at = obj.localToWorld(obj.userData.smoke.clone())
      for (let i = 0; i < 12; i++) {
        const t = (this.t * 0.179 + i / 12 + at.x * 2 + 130) % 1
        this.pos.setXYZ(
          n,
          at.x + t * t * 1.04 + 0.082 * Math.sin(t * 10 + this.t),
          at.y + t * 2.23,
          at.z + 0.14 * Math.cos(t * 6 + at.x),
        )
        this.fade.setX(n++, (1 - t) * 0.61)
      }
    }
    pool.forEach((l, i) => (l.distance = Number.isFinite(distances[i]) ? 2.17 : 0.001))
    this.lamps.needsUpdate = true
    this.glow.setDrawRange(0, count)
    this.pos.needsUpdate = this.fade.needsUpdate = true
    this.smoke.setDrawRange(0, n)
    this.birds.forEach((g, i) => {
      const t = this.t * (0.087 + i * 0.0023) + i * 0.11 + 0.21 * Math.sin(this.t * 0.039 + i)
      const r = 16 + 4 * Math.sin(t * 0.62 + i * 2.8)
      g.position.set(
        r * Math.cos(t),
        11.7 + 1.8 * Math.sin(t * 1.31 + i) + i * 0.35,
        r * Math.sin(t) + i * 0.56,
      )
      g.rotation.y = -t
      g.children.forEach(
        (w, k) =>
          (w.rotation.z =
            (k ? 1 : -1) *
            (0.18 + 0.58 * clamp(Math.sin(t * 3.48 + i) + 0.35) * Math.sin(this.t * 10 + i))),
      )
    })
  }
}
