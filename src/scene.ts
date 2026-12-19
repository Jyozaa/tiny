import { Life } from './life'
import { Director, safe } from './director'
import * as T from 'three'
import { Field } from './field'
import { terrain, vegetation, fence } from './garden'
import { architecture } from './architecture'
import { boundary, brush, building, clamp, radius, type Item, type World } from './world'
import { Lighting, time, range } from './light'
import { V, dispose } from './mesh'
type Entry = { key: string; obj: T.Object3D }
export class Stage {
  scene = new T.Scene()
  camera = new T.PerspectiveCamera(29, 1, 0.08, 170)
  light = new Lighting(this.scene)
  render: T.WebGLRenderer
  objects = new Map<string, Entry>()
  field!: Field
  view: World['camera']
  aim = new V()
  last = performance.now()
  quality = 1
  director = new Director()
  life: Life
  low = false
  reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  tweens = new Map<T.Object3D, { age: number; plant: boolean; wood: boolean }>()
  animate(a: Item) {
    if (!this.reduced) this.life.burst(a)
    const obj = this.object(a)
    if (obj && !this.reduced)
      this.tweens.set(obj, {
        age: 0,
        plant: !building(a) && !boundary(a),
        wood: a.kind === 'Fence' || a.kind === 'Cottage',
      })
  }
  anim = (dt: number) => {
    void dt
  }
  constructor(
    public canvas: HTMLCanvasElement,
    public world: World,
  ) {
    this.render = new T.WebGLRenderer({ canvas, antialias: true, alpha: false })
    this.render.shadowMap.enabled = true
    this.render.shadowMap.type = T.PCFSoftShadowMap
    this.view = { ...world.camera }
    this.sync()
    this.life = new Life(this)
    this.resize()
    addEventListener('resize', () => this.resize())
    if (this.reduced) this.life.step(0)
    this.frame()
  }
  resize() {
    this.render.setPixelRatio(Math.min(devicePixelRatio, this.quality))
    this.render.setSize(innerWidth, innerHeight, false)
    this.camera.aspect = innerWidth / innerHeight
    this.camera.updateProjectionMatrix()
  }
  before?:()=>void
  after?:()=>void
  sync(items=this.world.items,live?:Item) {
    const begin=performance.now()
    const f = (this.field = new Field(items)),
      seen = new Set<string>()
    const put = (id: string, key: string, build: () => T.Object3D) => {
      seen.add(id)
      const old = this.objects.get(id)
      if (old?.key === key) return
      if (old) dispose(old.obj)
      const obj = build()
      obj.userData.id = id
      this.objects.set(id, { obj, key })
      this.scene.add(obj)
    }
    // Compute entrances first so boundaries, plants and wildlife share their clearance.
    for (const a of f.items.filter(building)) {
      const key =
        f.keys.get(a) +
        f
          .near(a.x, a.z, radius(a) + 4.5)
          .filter((v) => brush(v) || building(v))
          .map((v) => f.keys.get(v))
          .join()
      put(a.id, key, () => architecture(a, f))
      f.reserve(this.object(a)!.userData.treads)
    }
    if(!live||brush(live)&&!boundary(live))
    for (let x = -50; x < 50; x += 10)
      for (let z = -50; z < 50; z += 10) {
        const key = f
          .near(x + 5, z + 5, 5.2)
          .map((a) =>
            brush(a)
              ? f.keys.get(a)
              : [a.kind, a.x, a.z, a.w, a.d, a.angle, a.lift, JSON.stringify(a.bays)].join(':'),
          )
          .join()
        const id='tile:'+x+','+z
        const changed=live&&this.objects.get(id)?.key!==key
        put(id,changed?'live;'+key:key,()=>terrain(f,x,z,10,!!changed))
      }
    for (const a of f.items) {
      if (building(a) || (brush(a) && !boundary(a)) || !f.visible(a)) continue
      const key =
        f.keys.get(a) +
        (boundary(a) ? f.items : f.near(a.x, a.z, radius(a)))
          .filter((v) => brush(v) || (boundary(a) && building(v)))
          .map((v) => f.keys.get(v))
          .join()
      put(a.id, key, () => (boundary(a) ? fence(a, f) : vegetation(a, f)))
    }
    for (const [id, { obj }] of this.objects)
      if (!seen.has(id)&&!(live&&id.startsWith('tile:'))) {
        dispose(obj)
        this.objects.delete(id)
      }
    if (this.reduced && this.life) this.life.step(0)
    performance.measure('regenerate',{start:begin})
    if(performance.getEntriesByName('regenerate').length>600)performance.clearMeasures('regenerate')
  }
  object(a: Item) {
    return this.objects.get(a.id)?.obj
  }
  frame = () => {
    requestAnimationFrame(this.frame)
    const now = performance.now()
    if (document.hidden || (this.low && now - this.last < 32)) return
    const dt = clamp((now - this.last) * 0.001, 0, 0.08)
    this.last = now;this.before?.()
    if (!this.reduced) {
      time.value += dt
      this.life.step(dt)
      for (const [obj, t] of this.tweens) {
        t.age += dt
        const n = clamp(t.age / (t.plant ? 0.46 : t.wood ? 0.34 : 0.23))
        const b = Math.sin(n * Math.PI) * (1 - n)
        obj.scale.y = t.plant
          ? 1 - (1 - n) ** 3 + 0.18 * b
          : 1 - (1 - n) ** 4 * 0.23 + b * (t.wood ? 0.068 : 0.024)
        obj.scale.x = obj.scale.z = 1 + (t.plant ? -0.18 : 0.035) * b
        if (n === 1) this.tweens.delete(obj)
      }
    }
    this.anim(dt)
    const c = this.view
    if (this.director.active) this.director.step(dt, c, this.field)
    else
      for (const k of Object.keys(c) as (keyof typeof c)[])
        c[k] += (this.world.camera[k] - c[k]) * (1 - Math.exp(-dt * 12))
    const d = c.distance * clamp(1.14 / this.camera.aspect, 1, 1.64)
    this.aim.set(c.x, this.field.height(c) + 2.76, c.z)
    this.camera.position
      .set(Math.sin(c.yaw) * Math.cos(c.tilt), Math.sin(c.tilt), Math.cos(c.yaw) * Math.cos(c.tilt))
      .multiplyScalar(d)
      .add(this.aim)
    this.camera.position.y = this.aim.y + safe(c, this.field, this.camera.aspect)
    this.camera.lookAt(this.aim)
    for (const { obj } of this.objects.values()) {
      if (!obj.userData.tree) continue
      obj.visible = obj.position.distanceToSquared(this.camera.position) > (0.645 * d) ** 2
    }
    range.value = d
    this.light.fog.near = d - 1
    this.light.fog.far = d + 34
    this.light.update(this.world.hour, dt, this.aim)
    this.render.render(this.scene, this.camera);this.after?.()
  }
}
