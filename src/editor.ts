import { footprint, wing, style } from './design'
import { spatialDrag, constrain } from './spatial'
import type { Region } from './grips'
import * as T from 'three'
import { projectGrips, reshape, facadeSlot, type Grip } from './grips'
import { Stage } from './scene'
import {
  History,
  brush,
  boundary,
  building,
  clamp,
  dist,
  line,
  make,
  path,
  samples,
  sculpt,
  type Item,
  type Kind,
  type Point,
  type World,
  schema,
} from './world'
import { Library } from './storage'
import { Sound } from './sound'
import { V, dispose } from './mesh'
import { command, reconcile } from './clock'

type Drag = {
  mode: 'orbit' | 'pan' | 'move' | 'draw' | 'place'
  sx: number
  sy: number
  start: Point
  initial: World['camera']
  item?: Item
  moved: boolean
  region?: Region
  plane?: number
  field: Stage['field']
  node: number
}
const gold = new T.LineBasicMaterial({
  color: 0xfff3ae,
  depthTest: false,
  transparent: true,
  opacity: 0.92,
})
const white = new T.MeshBasicMaterial({ color: 0xfff9db, depthTest: false, transparent: true })
export class Editor {
  stage: Stage
  audio: Sound
  history = new History()
  active?: Kind
  selected?: string
  drag?: Drag
  panel = ''
  widths: Partial<Record<Kind, number>> = {}
  variant = 314159
  rotation = 0
  preview = new T.Group()
  marker = new T.Group()
  ray = new T.Raycaster()
  redraw = () => {}
  updateClock = () => {}
  saveId?: number
  minimized = false
  message = ''

  touch = new Map<number, Point>()
  pinch = 0
  midpoint?: Point
  detail = false
  repeat = false
  draft?: Item
  pending?: Item
  region: Region = 'Shape'
  host?: Item
  private hit?: T.Intersection
  private soundStep = ''
  grip?: {
    solve?: (dx: number, dy: number) => Item
    key: Grip
    x: number
    y: number
    item: Item
    scale: number
  }
  placement?: Item
  controls() {
    if (!this.panel && !this.options.focus && this.item)
      projectGrips(this.draft ?? this.item, this.stage.camera, this.stage.field)
  }
  handle(e: PointerEvent, key: Grip) {
    if (!this.item || e.button) return
    e.preventDefault()
    this.stage.canvas.setPointerCapture(e.pointerId)
    this.grip = {
      key,
      solve: building(this.item)
        ? spatialDrag(
            this.item,
            key,
            this.stage.field.base(this.item).y,
            this.stage.camera,
            innerWidth,
            innerHeight,
          )
        : undefined,
      x: e.clientX,
      y: e.clientY,
      item: this.item,
      scale:
        ((this.stage.view.distance * 0.52) / innerHeight) * clamp(1.14 / this.stage.camera.aspect, 1, 1.64),
    }
    document.body.dataset.grabbing = key
  }
  adjust(key: Grip, step: number) {
    const a = this.item
    if (!a) return
    if (building(a))
      this.replace(
        constrain(a, key, step * (key === 'angle' ? 5 : key === 'curve' || key === 'eaves' ? 0.025 : 0.1)),
      )
    else this.replace(reshape(a, key, step * 5, -step * 5, 0.02))
    document.querySelector<HTMLElement>('[data-grip="' + key + '"]')?.focus()
  }
  restore() {
    this.pending = undefined
    this.grip = undefined
    delete document.body.dataset.grabbing
    if (this.draft) {
      this.draft = undefined
      this.stage.sync()
    }
  }
  flush() {
    const a = this.pending
    if (!a) return
    this.pending = undefined
    if (this.grip || this.drag?.moved) {
      const code = building(a)
        ? [a.w, a.h, a.d, a.x, a.z, a.lift, a.pitch, a.angle / 18, a.curve * 5, a.eaves * 2]
            .map((n) => Math.round(n * 3))
            .join(',')
        : String(a.points.length >> 2)
      if (this.soundStep !== code) {
        this.soundStep = code
        this.audio.play(
          this.region === 'Roof' && this.grip ? 'Tile' : this.grip?.key === 'lift' ? 'Wall' : a.kind,
          true,
        )
      }
    }
    this.draft = a
    const exists = this.world.items.some((v) => v.id === a.id)
    this.stage.sync(
      exists ? this.world.items.map((v) => (v.id === a.id ? a : v)) : [...this.world.items, a],
      a,
    )
    this.clear(this.marker)
    if (exists && line(a)) this.outline(this.marker, a)
  }
  constructor(
    public library: Library,
    public world: World,
    canvas: HTMLCanvasElement,
  ) {
    const s = (this.stage = new Stage(canvas, world))
    const options = library.settings
    this.audio = new Sound(options)
    s.scene.add(this.preview, this.marker)
    s.director.still = s.reduced || options.still
    s.director.speed = options.motion
    if (options.focus) s.director.start(s.view, s.field)
    this.quality()
    s.before = () => this.flush()
    s.after = () => this.controls()
    s.anim = (dt) => {
      this.audio.environment(dt, s)
      if (this.world.auto) this.world.hour = (this.world.hour + dt * 0.066) % 24
    }
    window.addEventListener('pointerdown', () => this.audio.start(), { capture: true })
    canvas.onpointerdown = (e) => this.down(e)
    canvas.onpointermove = (e) => this.move(e)
    canvas.onpointerup = (e) => this.up(e)
    canvas.onpointercancel = () => {
      this.cancel()
      this.mark()
    }
    canvas.ondblclick = (e) => {
      const a = this.item
      if (!a || !building(a) || this.options.focus || this.active) return
      this.rayAt(e as PointerEvent)
      const obj = s.object(a)
      if (!obj) return
      const hit = this.ray.intersectObject(obj, true)[0]
      if (!hit) return
      const h = hit.point.y - obj.position.y
      if (h > a.h) {
        this.edit({ flat: !a.flat, h: Math.max(1.9, a.h) })
        return
      }
      const slot = facadeSlot(a, hit.point.x, h, hit.point.z)
      const prev = a.bays[slot.id] ?? (slot.door ? 'Door' : 'Window')
      const next =
        prev === 'Window'
          ? 'Lantern'
          : prev === 'Lantern'
            ? 'Blank'
            : prev === 'Blank' && !slot.level
              ? 'Door'
              : 'Window'
      this.edit({ bays: { ...a.bays, [slot.id]: next } })
    }
    window.addEventListener('blur', () => {
      this.cancel()
      this.mark()
    })
    canvas.onpointerleave = () => {
      if (!this.drag && !this.grip) {
        this.clear(this.preview)
        if (this.active) this.restore()
      }
    }
    canvas.oncontextmenu = (e) => e.preventDefault()
    canvas.onwheel = (e) => {
      e.preventDefault()
      if (!options.focus) this.zoom(clamp(e.deltaY, -140, 140) * 0.0018)
    }
    window.addEventListener('keydown', (e) => this.key(e))
    window.addEventListener('pagehide', () => this.save())
    document.addEventListener('visibilitychange', () => {
      this.tick()
      this.save()
    })
    setInterval(() => this.tick(), 250)
  }
  get options() {
    return this.library.settings
  }
  get item() {
    return this.world.items.find((a) => a.id === this.selected)
  }
  quality() {
    const s = this.stage
    s.low = this.options.power && this.options.focus
    s.quality = s.low ? 0.8 : this.options.quality
    s.resize()
  }
  tick() {
    const c = this.options.clock
    if (reconcile(c)) {
      if (c.chime) this.audio.bell()
      this.library.options()
      this.redraw()
    }
    if (this.options.focus || this.panel === 'Daylight') this.updateClock()
  }
  timer(action: 'toggle' | 'reset' | 'skip') {
    command(this.options.clock, action)
    this.library.options()
    this.redraw()
  }
  focus() {
    this.cancel()
    this.selected = this.active = undefined
    this.panel = ''
    this.mark()
    this.minimized = false
    this.options.focus = !this.options.focus
    if (this.options.focus) this.stage.director.start(this.stage.view, this.stage.field)
    else this.stage.director.active = false
    this.quality()
    this.save()
    this.redraw()
  }
  save() {
    clearTimeout(this.saveId)
    this.library.save(this.world)
  }
  later() {
    clearTimeout(this.saveId)
    this.saveId = window.setTimeout(() => this.save(), 350)
  }
  switch(w: World) {
    this.cancel()
    this.save()
    this.world = w
    this.host = undefined
    this.stage.director.subject = undefined
    this.history = new History()
    const s = this.stage
    s.world = w
    s.view = { ...w.camera }
    this.selected = this.active = undefined
    this.panel = ''
    this.refresh()
  }
  clear(g: T.Group) {
    while (g.children.length) dispose(g.children[0])
  }
  cancel() {
    this.restore()
    this.placement = undefined
    this.clear(this.preview)
    this.touch.clear()
    this.drag = undefined
    this.pinch = 0
    this.midpoint = undefined
  }
  tool(k?: Kind) {
    this.cancel()
    this.panel = ''
    this.detail = false
    this.repeat = false
    this.host = undefined
    this.region = 'Shape'
    this.active = k
    this.selected = undefined
    this.mark()
    this.redraw()
  }
  extend() {
    const host = this.item
    if (!host || host.kind !== 'Cottage') return
    this.tool('Cottage')
    this.host = host
    this.redraw()
  }
  select(a?: Item, region: Region = 'Shape') {
    this.region = region
    this.active = undefined
    this.detail = false
    this.selected = a?.id
    this.panel = ''
    this.mark()
    this.redraw()
  }
  refresh() {
    this.stage.sync()
    this.mark()
    this.save()
    this.redraw()
  }
  commit(items: Item[], chosen?: Item, animate = false) {
    if (!schema.safeParse({ ...this.world, items }).success) {
      this.restore()
      this.mark()
      this.message = 'This change exceeds the world limits.'
      this.redraw()
      return
    }
    if (!this.history.push(this.world.items, items)) {
      this.restore()
      this.mark()
      return
    }
    const previewed = this.draft?.id === chosen?.id && !!chosen && building(chosen)
    this.pending = this.draft = undefined
    this.placement = undefined
    const changed = items.find((v) => building(v) && !this.world.items.includes(v))
    if (changed) this.stage.director.subject = changed.id
    this.world.items = items
    this.selected = chosen?.id
    this.panel = ''
    this.refresh()
    if (animate && chosen) {
      if (previewed && !this.stage.reduced) this.stage.life.burst(chosen)
      else this.stage.animate(chosen)
    }
    if (!animate || chosen)
      this.audio.play(chosen && building(chosen) && this.region === 'Roof' ? 'Tile' : chosen?.kind)
  }
  replace(a: Item) {
    this.commit(
      this.world.items.map((v) => (v.id === a.id ? a : v)),
      a,
    )
  }
  edit(change: Partial<Item>) {
    if (this.item) this.replace({ ...this.item, ...change })
  }
  remove() {
    if (this.item) this.commit(this.world.items.filter((a) => a !== this.item))
  }
  duplicate() {
    const a = this.item
    if (!a) return
    const dx = a.w + 1
    const b = {
      ...a,
      id: crypto.randomUUID(),
      x: a.x + dx,
      points: a.points.map((p) => ({ ...p, x: p.x + dx })),
    }
    this.commit([...this.world.items, b], b, true)
  }
  undo(redo = false) {
    this.cancel()
    this.selected = undefined
    this.panel = ''
    const prior = this.world.items
    this.world.items = this.history.step(prior, redo)
    this.refresh()
    for (const a of this.world.items)
      if ((building(a) || boundary(a)) && !prior.some((v) => v.id === a.id)) this.stage.animate(a)
  }
  zoom(v: number) {
    const c = this.world.camera
    c.distance = clamp(c.distance * Math.exp(v), 5, 49)
    this.later()
  }
  rayAt(e: PointerEvent) {
    this.ray.setFromCamera(
      new T.Vector2((2 * e.clientX) / innerWidth - 1, 1 - (2 * e.clientY) / innerHeight),
      this.stage.camera,
    )
  }
  point(e: PointerEvent) {
    this.rayAt(e)
    const field = this.drag?.field ?? this.stage.field
    const p = new V(),
      ray = this.ray.ray
    let t = 0
    for (; t < 140; t += 0.32) {
      ray.at(t, p)
      if (p.y <= field.height(p)) break
    }
    for (let n = 0.16; n > 0.001; n /= 2) {
      t += p.y > field.height(p) ? n : -n
      ray.at(t, p)
    }
    return { x: clamp(p.x, -24, 24), z: clamp(p.z, -24, 24) }
  }
  pick(p: Point) {
    const objs = this.world.items
      .map((a) => this.stage.object(a))
      .filter((a): a is T.Object3D => !!a && a.visible)
    const hit = (this.hit = this.ray.intersectObjects(objs, true)[0])
    if (hit) {
      let o = hit.object
      while (!o.userData.id && o.parent) o = o.parent
      return this.world.items.find((a) => a.id === o.userData.id)
    }
    return this.world.items.findLast(
      (a) =>
        brush(a) &&
        a.kind !== 'Erase' &&
        samples(a).some((v) => dist(v, p) < (path(a) ? a.w * 0.52 : a.w * 0.88)),
    )
  }
  draw(g: T.Group, points: Point[], y?: number) {
    const v = points.map((p) => new V(p.x, (y ?? this.stage.field.height(p)) + 0.06, p.z))
    const m = new T.Line(new T.BufferGeometry().setFromPoints(v), gold)
    m.renderOrder = 101
    g.add(m)
  }
  outline(g: T.Group, a: Item) {
    if (brush(a)) {
      const pts = samples(a)
      this.draw(g, pts)
      if (g === this.marker && line(a))
        for (const p of a.points) {
          const m = new T.Mesh(new T.SphereGeometry(0.097, 8, 6), white)
          m.position.set(p.x, this.stage.field.height(p) + 0.1, p.z)
          m.renderOrder = 103
          g.add(m)
        }
      if (line(a) && !path(a) && a.points.length > 1) return
    }
    const p = a.points.at(-1) ?? a
    const radius = brush(a) ? (path(a) ? a.w * 0.5 : a.w) : 0.5 * a.w
    this.draw(
      g,
      Array.from({ length: 49 }, (_, i) => ({
        x: p.x + Math.cos((i * Math.PI) / 24) * radius,
        z: p.z + Math.sin((i * Math.PI) / 24) * radius,
      })),
    )
  }
  mark() {
    this.stage.canvas.style.cursor = ''
    this.clear(this.marker)
    if (this.item && !building(this.item)) this.outline(this.marker, this.item)
  }
  show(a: Item) {
    this.clear(this.preview)
    if (brush(a)) {
      this.outline(this.preview, a)
      if (!this.drag && !this.item) return
    }
    this.pending = { ...a, points: a.points.slice() }
  }
  fresh(p: Point) {
    const k = this.active!,
      a = make(k, p.x, p.z)
    if (this.placement?.kind === k) a.id = this.placement.id
    this.placement = a
    a.seed = this.variant
    a.angle = this.rotation
    a.w = this.widths[k] ?? a.w
    a.level = clamp(this.stage.field.height(p), -5, 9)
    if (brush(a)) a.points = [p]
    if (!building(a)) return a
    if (this.host) return wing(this.host, a, p)
    return style(a)
  }
  private regionAt(a?: Item): Region {
    if (!a || !building(a) || !this.hit) return 'Shape'
    const height = this.hit.point.y - this.stage.field.base(a).y
    return height > a.h + 0.035 ? 'Roof' : height < 0.39 ? 'Base' : 'Shape'
  }
  down(e: PointerEvent) {
    if (this.options.focus) return
    this.message = ''
    if (this.panel) {
      this.panel = ''
      this.redraw()
      return
    }
    const sx = e.clientX,
      sy = e.clientY
    this.touch.set(e.pointerId, { x: sx, z: sy })
    this.stage.canvas.setPointerCapture(e.pointerId)
    if (this.touch.size > 1) {
      this.restore()
      this.drag = undefined
      this.clear(this.preview)
      const [a, b] = this.touch.values()
      this.pinch = dist(a, b)
      this.midpoint = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }
      return
    }
    if (e.button || e.shiftKey) this.restore()
    const start = this.point(e),
      initial = { ...this.world.camera }
    let mode: Drag['mode'] = 'orbit',
      item: Item | undefined,
      node = -1
    if (e.shiftKey || e.button === 1) mode = 'pan'
    else if (!e.button) {
      if (this.active) {
        item = this.fresh(start)
        mode = brush(item) ? 'draw' : 'place'
        this.show(item)
      } else {
        item = this.pick(start)
        if (this.item && line(this.item)) node = this.item.points.findIndex((p) => dist(p, start) < 0.39)
        if (node >= 0) item = this.item
        if (item) mode = 'move'
      }
    }
    const region = mode === 'move' ? this.regionAt(item) : 'Shape'
    const plane = mode === 'move' && item && building(item) ? this.hit?.point.y : undefined
    if (plane !== undefined && this.hit) {
      start.x = this.hit.point.x
      start.z = this.hit.point.z
    }
    this.drag = {
      mode,
      region,
      plane,
      sx,
      sy,
      start,
      initial,
      item,
      moved: false,
      node,
      field: this.stage.field,
    }
    if (item && mode === 'draw') this.show(item)
  }
  movedItem(d: Drag, p: Point): Item {
    const a = d.item!
    if (d.plane !== undefined) {
      const q = this.ray.ray.intersectPlane(new T.Plane(new V(0, 1, 0), -d.plane), new V())
      if (q) p = { x: clamp(q.x, -24, 24), z: clamp(q.z, -24, 24) }
    }
    if (d.mode === 'place') {
      if (this.host) return wing(this.host, a, p)
      if (building(a)) return d.moved ? footprint(a, d.start, p) : a
      return { ...a, ...p }
    }
    const x = p.x - d.start.x,
      z = p.z - d.start.z
    if (d.node >= 0) {
      const points = a.points.map((v, i) => (i === d.node ? p : v))
      return { ...a, ...points[0], points }
    }
    return { ...a, x: a.x + x, z: a.z + z, points: a.points.map((v) => ({ x: v.x + x, z: v.z + z })) }
  }
  pan(i: World['camera'], dx: number, dy: number) {
    const c = this.world.camera
    const scale = (i.distance * 0.56) / innerHeight,
      cs = Math.cos(i.yaw),
      sn = Math.sin(i.yaw)
    c.x = clamp(i.x - (dx * cs + dy * sn) * scale, -21, 21)
    c.z = clamp(i.z + (dx * sn - dy * cs) * scale, -21, 21)
    this.later()
  }
  move(e: PointerEvent) {
    if (this.options.focus) return
    if (this.grip) {
      const g = this.grip
      this.show(
        g.solve?.(e.clientX - g.x, e.clientY - g.y) ??
          reshape(g.item, g.key, e.clientX - g.x, e.clientY - g.y, g.scale),
      )
      return
    }
    if (this.touch.has(e.pointerId)) this.touch.set(e.pointerId, { x: e.clientX, z: e.clientY })
    if (this.touch.size > 1) {
      const [a, b] = this.touch.values(),
        length = dist(a, b)
      if (length && this.pinch) this.zoom(Math.log(this.pinch / length))
      const center = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }
      if (this.midpoint) this.pan(this.world.camera, center.x - this.midpoint.x, center.z - this.midpoint.z)
      this.midpoint = center
      this.pinch = length
      return
    }
    const d = this.drag
    if (!d) {
      if (this.active && !this.panel) this.show(this.fresh(this.point(e)))
      else if (!this.panel && this.item && building(this.item)) {
        this.rayAt(e)
        const hit = this.ray.intersectObject(this.stage.object(this.item)!, true)[0]
        this.stage.canvas.style.cursor = hit ? 'grab' : ''
        this.hit = hit
        document
          .querySelectorAll<HTMLElement>('.zones button')
          .forEach((n) => n.classList.toggle('hover', !!hit && n.dataset.do === this.regionAt(this.item)))
      }
      return
    }
    const dx = e.clientX - d.sx,
      dy = e.clientY - d.sy
    if (Math.hypot(dx, dy) > 4) d.moved = true
    if (!d.moved) return
    const c = this.world.camera,
      i = d.initial
    if (d.mode === 'orbit') {
      c.yaw = i.yaw - dx * 0.006
      c.tilt = clamp(i.tilt + dy * 0.005, 0.17, 1.42)
      this.later()
    } else if (d.mode === 'pan') {
      this.pan(i, dx, dy)
    } else {
      const p = this.point(e)
      if (d.mode === 'draw') {
        const a = d.item!,
          points = a.points
        const prev = points.at(-1)!
        if (dist(prev, p) > 0.24 && points.length < 600) {
          points.push(p)
          this.show({ ...a, points: [...points] })
        }
      } else this.show(this.movedItem(d, p))
    }
  }
  up(e: PointerEvent) {
    if (this.grip) {
      const g = this.grip
      this.grip = undefined
      delete document.body.dataset.grabbing
      this.replace(
        g.solve?.(e.clientX - g.x, e.clientY - g.y) ??
          reshape(g.item, g.key, e.clientX - g.x, e.clientY - g.y, g.scale),
      )
      return
    }
    this.touch.delete(e.pointerId)
    const d = this.drag
    if (!d) return
    const p = this.point(e)
    this.drag = undefined
    this.clear(this.preview)
    if (e.button === 2 && !d.moved) {
      this.tool()
      return
    }
    if (d.mode === 'orbit') {
      if (!d.moved) this.select()
      return
    }
    if (d.mode === 'pan') return
    if (d.mode === 'move') {
      if (!d.moved) this.select(d.item, d.region)
      else this.replace(this.movedItem(d, p))
      return
    }
    const a = d.mode === 'draw' ? d.item! : this.movedItem(d, p)
    if (line(a) && a.points.length === 1) a.points.push({ x: p.x + 1.8, z: p.z })
    this.variant = (this.variant * 16807) % 2147483647
    if (a.kind === 'Erase') {
      const pts = samples(a)
      this.commit([
        ...this.world.items.filter((v) => building(v) || brush(v) || !pts.some((t) => dist(t, v) < a.w)),
        a,
      ])
      return
    }
    if (
      building(a) &&
      this.world.items.some(
        (v) =>
          v.kind === a.kind &&
          dist(v, a) < 0.05 &&
          v.angle === a.angle &&
          v.w === a.w &&
          v.d === a.d &&
          v.h === a.h,
      )
    ) {
      this.restore()
      this.message = 'A matching building is already here.'
      this.redraw()
      return
    }
    if (!this.stage.field.visible(a)) {
      this.restore()
      this.message = 'Choose open ground.'
      this.redraw()
      return
    }
    const keep = this.repeat || e.shiftKey || sculpt(a) || a.kind === 'Flowers'
    if (!keep) {
      this.active = undefined
      this.host = undefined
    }
    this.region = 'Shape'
    this.commit([...this.world.items, a], keep ? undefined : a, true)
    if (keep) {
      this.audio.play(a.kind)
      this.stage.animate(a)
    }
  }
  key(e: KeyboardEvent) {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return
    if (e.key === 'Escape') {
      if (this.drag || this.grip) {
        this.cancel()
        this.mark()
        return
      }
      if (this.panel) {
        this.panel = ''
        this.redraw()
      } else if (this.options.focus) this.focus()
      else this.tool()
      return
    }
    if (this.options.focus) return
    if (this.grip || this.drag) return
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault()
      this.undo(e.shiftKey)
    }
    if (e.key === 'Delete' || e.key === 'Backspace') this.remove()
    if (e.key.toLowerCase() === 'r') {
      if (this.item && building(this.item)) this.edit({ angle: (this.item.angle + 15) % 360 })
      else this.rotation = (this.rotation + 15) % 360
    }
    if (e.key === '+' || e.key === '=') this.zoom(-0.15)
    if (e.key === '-') this.zoom(0.15)
  }
}
