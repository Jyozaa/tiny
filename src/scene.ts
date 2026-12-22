import { entrance } from './context'
import { adjacent } from './join'
import { crossing } from './crossing'
import { Lens } from './lens'
import { Reflection, second } from './reflection'
import { Assembly } from './assembly'
import { Life } from './life'
import { Director, safe } from './director'
import * as T from 'three'
import { Field, smooth } from './field'
import { terrain, vegetation, fence } from './garden'
import { architecture } from './architecture'
import { boundary, brush, line, path, building, clamp, radius, type Item, type World } from './world'
import { Lighting, time, range } from './light'
import { V, dispose } from './mesh'
type Entry = { key: string; obj: T.Object3D }
// CPU arrays only. Three uploads them again when a revisited batch becomes
// visible. Release GPU buffers on every removal, including cache admission.
class BatchCache {
  constructor(private limit: number) {}
  private tiles = new Map<string, { obj: T.Object3D; size: number }>()
  bytes = 0
  take(key: string) {
    const item = this.tiles.get(key)
    if (!item) return
    this.tiles.delete(key)
    this.bytes -= item.size
    return item.obj
  }
  store(key: string, obj: T.Object3D) {
    let size = 0
    obj.traverse((m) => {
      if (m instanceof T.Mesh) {
        const g: T.BufferGeometry = m.geometry
        size += g.index?.array.byteLength ?? 0
        size += g.userData.cuts?.byteLength ?? 0
        for (const a of Object.values(g.attributes)) size += a.array.byteLength
      }
    })
    this.take(key)
    this.tiles.set(key, { obj, size })
    this.bytes += size
    while (this.bytes > this.limit * 1024 * 1024 || this.tiles.size > 180)
      this.take(this.tiles.keys().next().value!)
  }
}
export class Stage {
  private cache = new BatchCache(48)
  private settled = new BatchCache(48)
  private lastWorld?: World
  private committed = new Map<string, Item>()

  scene = new T.Scene()
  camera = new T.PerspectiveCamera(29, 1, 0.08, 170)
  lens = new Lens()
  reflection = new Reflection()
  secondary = new Reflection(second)
  private pondLevels: number[] = []
  light: Lighting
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
  assembly = new Assembly()
  animate(a: Item) {
    if (this.reduced) return
    this.life.burst(a)
    const obj = this.object(a)
    if (obj && !this.assembly.tracks.has(obj)) this.assembly.bind(obj)
  }
  anim = (dt: number) => {
    void dt
  }
  constructor(
    public canvas: HTMLCanvasElement,
    public world: World,
  ) {
    this.light = new Lighting(this.scene, world.hour)
    this.render = new T.WebGLRenderer({ canvas, antialias: true, alpha: false })
    this.render.shadowMap.enabled = true
    this.render.shadowMap.type = T.PCFShadowMap
    this.render.toneMapping = T.NeutralToneMapping
    this.camera.layers.enable(1)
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
    this.director.aspect = this.camera.aspect
    this.camera.updateProjectionMatrix()
  }
  before?: () => void
  after?: () => void
  sync(items = this.world.items, live?: Item) {
    const begin = performance.now()
    const same = this.lastWorld === this.world && !!this.world
    if (!same) for (const id of this.assembly.retiring.keys()) this.assembly.release(id)
    const previous = this.committed
    this.lastWorld = this.world
    if (!live) this.committed = new Map(items.map((a) => [a.id, a]))
    const f = (this.field = new Field(items, this.world?.environment)),
      seen = new Set<string>()

    const environment = (this.world?.environment ?? 'legacy') + ';'
    const put = (id: string, key: string, build: () => T.Object3D) => {
      key = key.startsWith('live;') ? 'live;' + environment + key.slice(5) : environment + key
      seen.add(id)
      const old = this.objects.get(id)
      if (old?.key === key) return
      const tile = id.startsWith('tile:')
      const obj =
        (tile
          ? this.cache?.take(id + ';' + key)
          : !same
            ? this.settled?.take(id + ';' + key)
            : undefined) ?? build()
      this.assembly.release(id)
      if (old) {
        const outgoing = new Set<string>()
        if (!this.reduced && !tile && same) {
          // Position the active shell, glazed panes and cuts together.
          // Interpolating unequal course topologies tears the wall on a drag.
          if (live && building(live) && (id === live.id || old.obj.userData.join || obj.userData.join))
            this.assembly.tracks.delete(old.obj)
          else this.assembly.bind(obj, old.obj)
          const a = previous?.get(id),
            b = this.committed?.get(id)
          if (!live && a && b && a !== b && building(a)) {
            if (a.chimney && !b.chimney) outgoing.add('chimney')
            for (const [index, type] of Object.entries(b.bays)) {
              if (type === 'Blank' && a.bays[+index] !== 'Blank') {
                outgoing.add('box:bay' + index + 'Window')
                for (const prior of ['Window', 'Door', 'Lantern']) outgoing.add('bay' + index + prior)
                outgoing.add('stair' + index)
              }
            }
          }
        } else if (tile && live && !this.reduced && same && old.key.startsWith('live;')) {
          this.assembly.bind(obj, old.obj)
        } else this.assembly.tracks.delete(old.obj)
        if (outgoing.size) this.assembly.remove(id, old.obj, outgoing)
        else dispose(old.obj)
        if (tile && !old.key.startsWith('live;')) this.cache?.store(id + ';' + old.key, old.obj)
      }
      obj.userData.id = id
      this.objects.set(id, { obj, key })
      this.scene.add(obj)
      // Input can arrive after undo/cancel but before the next render.
      // Raycasts must see the restored object's real world transform.
      if (!tile) obj.updateMatrixWorld()
    }
    // Compute entrances first so boundaries, plants share their clearance.
    for (const a of f.items.filter(building)) {
      const door = entrance(a, f)
      const key =
        f.keys.get(a) +
        ':' +
        door +
        ':' +
        f
          .near(a.x, a.z, radius(a) + 4.5)
          .filter((v) =>
            building(v)
              ? v === a || adjacent(a, v, 0.18) || (a.lift > 0 && adjacent(a, v, a.lift + 1))
              : (brush(v) || ['Tree', 'Blossom', 'Rose', 'Rock'].includes(v.kind)) &&
                f.overlaps(v, a.x, a.z, radius(a) + 4),
          )
          .map((v) => f.keys.get(v))
          .join()
      put(a.id, key, () => architecture(a, f, door))
      f.reserve(this.object(a)!.userData.treads)
    }
    if (!live || brush(live))
      for (let x = -50; x < 50; x += 10)
        for (let z = -50; z < 50; z += 10) {
          const size = Math.abs(x + 5) < 10 && Math.abs(z + 5) < 10 ? 5 : 10
          for (let u = x; u < x + 10; u += size)
            for (let v = z; v < z + 10; v += size) {
              const h = size / 2
              const key = f
                .near(u + h, v + h, h + 0.4)
                .filter((a) => f.overlaps(a, u + h, v + h, h + 0.4))
                .map((a) =>
                  brush(a)
                    ? f.keys.get(a)
                    : [
                        a.kind,
                        a.x,
                        a.z,
                        a.w,
                        a.d,
                        a.angle,
                        a.lift,
                        a.passage,
                        a.wear,
                        a.carve,
                        a.cutOffset,
                        a.cutDepth,
                        a.cutBack,
                        a.cutWidth,
                        a.form,
                        JSON.stringify(a.fittings),
                        JSON.stringify(a.bays),
                      ].join(':'),
                )
                .join()
              const id = 'tile:' + u + ',' + v
              const changed = live && this.objects.get(id)?.key !== environment + key
              put(id, changed ? 'live;' + key : key, () => terrain(f, u, v, size, !!changed))
            }
        }
    for (const a of f.items) {
      if (building(a) || (brush(a) && !line(a)) || !f.visible(a)) continue
      const key =
        f.keys.get(a) +
        ';' +
        (line(a)
          ? [...new Set(a.points.flatMap((p) => f.near(p.x, p.z, 2)))]
              .filter((v) => brush(v) || (building(v) && f.overlaps(a, v.x, v.z, radius(v) + v.lift + 1)))
              .map((v) => f.keys.get(v))
              .join()
          : f.height(a))
      put(a.id, key, () => (boundary(a) ? fence(a, f) : path(a) ? crossing(a, f) : vegetation(a, f)))
    }
    for (const [id, { obj, key }] of this.objects)
      if (!seen.has(id) && !(live && id.startsWith('tile:'))) {
        const moving = this.assembly.tracks.delete(obj)
        const removed = previous?.get(id)
        if (same && !this.reduced && !live && removed && (building(removed) || boundary(removed)))
          this.assembly.remove(id, obj)
        else {
          dispose(obj)
          // Reuse only settled world objects. A draft must never become
          // the backing array of a future edit or a history restoration.
          if (!same && !live && !moving && removed && building(removed))
            this.settled?.store(id + ';' + key, obj)
        }
        this.objects.delete(id)
      }
    // Stable elevation slots prevent a visible switch during an orbit.
    this.pondLevels = [...new Set(items.filter((a) => a.kind === 'Pond').map((a) => a.level - 0.2))].slice(
      0,
      2,
    )
    if (this.reduced && this.life) this.life.step(0)
    performance.measure('regenerate', { start: begin })
    if (performance.getEntriesByName('regenerate').length > 600) performance.clearMeasures('regenerate')
  }
  object(a: Item) {
    return this.objects.get(a.id)?.obj
  }
  frame = () => {
    requestAnimationFrame(this.frame)
    const now = performance.now()
    if (document.hidden || (this.low && now - this.last < 32)) return
    const dt = clamp((now - this.last) * 0.001, 0, 0.08)
    this.last = now
    this.before?.()
    if (!this.reduced) {
      time.value += dt
      this.life.step(dt)
      this.assembly.step(dt)
    }
    this.anim(dt)
    const c = this.view
    if (this.director.active) this.director.step(dt, c, this.field)
    else
      for (const k of Object.keys(c) as (keyof typeof c)[])
        c[k] += (this.world.camera[k] - c[k]) * (1 - Math.exp(-dt * 12))
    const d = c.distance * clamp(1.14 / this.camera.aspect, 1, 1.64)
    const lowSubject = smooth((10 - c.distance) / 5)
    const eye = this.director.active ? this.director.eyeHeight : 2.12 - 1.45 * lowSubject
    this.aim.set(
      c.x,
      this.aim.y +
        (this.field.height(c) + eye - this.aim.y) * (this.aim.y === 0 ? 1 : 1 - Math.exp(-dt * 4)),
      c.z,
    )
    this.camera.position
      .set(Math.sin(c.yaw) * Math.cos(c.tilt), Math.sin(c.tilt), Math.cos(c.yaw) * Math.cos(c.tilt))
      .multiplyScalar(d)
      .add(this.aim)
    const cruising = this.director.active && (!this.director.still || this.director.elapsed > 0)
    const clearance = safe(c, this.field, this.camera.aspect, this.aim.y, cruising)
    this.camera.position.y =
      this.aim.y + Math.max(clearance, Math.sin(c.tilt) * d + (cruising ? this.director.lift : 0))
    this.camera.lookAt(this.aim)
    for (const { obj } of this.objects.values()) {
      if (!obj.userData.tree) continue
      obj.visible = obj.position.distanceToSquared(this.camera.position) > (0.645 * d) ** 2
    }
    range.value = this.camera.position.distanceTo(this.aim)
    this.light.environment = this.world.environment
    this.light.update(this.world.hour, dt, this.aim)
    this.render.toneMappingExposure = this.light.state.exposure
    if (this.light.sun.shadow.map) {
      const [one = -100, two = -100] = this.pondLevels
      this.reflection.update(this.render, this.scene, this.camera, one, this.quality < 1)
      if (two === -100 || this.reflection.last < now)
        this.secondary.update(this.render, this.scene, this.camera, two, this.quality < 1)
    }
    this.lens.draw(this.render, this.scene, this.camera, this.quality < 1, this.director.active, dt)
    this.after?.()
  }
}
