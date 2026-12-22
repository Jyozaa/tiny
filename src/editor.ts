import { towerStyle, type TowerStyle } from './tower'
import type { PaintKey } from './paint'
import { drawCut, canCarve, archCut, inMouth } from './carve'
import { dock, sharedRidge } from './docking'
import { conflict } from './crossing'
import { glass } from './light'
import { Field } from './field'
import { family, duplicate, transform, alter, erase, type Eraser, type LineAction } from './actions'
import { sillLift, defaultFit, entrance, layout, positionFit, boundFit, type Fitting } from './context'
import { footprint, wing, floors, style, revise, without } from './design'
import { spatialDrag, constrain } from './spatial'
import type { Region, SizeKey } from './grips'
import * as T from 'three'
import { projectGrips, projectFitting, reshape, facadeSlot, type Grip } from './grips'
import { Stage } from './scene'
import {
  History,
  angle,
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
  type Landscape,
  type Point,
  globalPoint,
  type World,
  schema,
} from './world'
import { Library } from './storage'
import { Sound } from './sound'
import { V, dispose } from './mesh'
import { command, reconcile } from './clock'

type Drag = {
  slot?: number
  projectFit?: (ray: T.Ray, snap: boolean) => Item | undefined
  snap?: boolean
  mode: 'carve' | 'fit' | 'orbit' | 'pan' | 'move' | 'draw' | 'place'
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
  group = new Set<string>()
  placing?: Item[]
  paintKey: PaintKey = 'wall'
  facadeTool?: 'Windows' | 'Carve'
  opening?: number
  node = 0
  eraser: Eraser = 'Plants'
  gain = 0.5
  falloff = 0.85
  connection: Item['connection'] = 'Auto'
  private held = 0
  private selectedItems() {
    return family(this.world.items, new Set([...this.group, ...(this.selected ? [this.selected] : [])]))
  }
  shapeTogether = true
  private changes(a: Item) {
    const items = this.world.items
    if (this.placing) return [...items, ...transform(this.placing, this.placing[0], a)]
    const old = items.find((v) => v.id === a.id)
    if (
      this.shapeTogether &&
      old?.kind === 'Cottage' &&
      !this.group.size &&
      !a.flat &&
      (a.pitch !== old.pitch || a.curve !== old.curve || a.eaves !== old.eaves)
    ) {
      const ridge = sharedRidge(old, new Field(items, this.world.environment))
      if (ridge.size > 1)
        return items.map((v) =>
          v === old
            ? a
            : !ridge.has(v.id)
              ? v
              : {
                  ...v,
                  pitch: old.pitch === a.pitch ? v.pitch : a.pitch,
                  curve: old.curve === a.curve ? v.curve : a.curve,
                  eaves: old.eaves === a.eaves ? v.eaves : a.eaves,
                },
        )
    }
    if (!old || !this.group.size || (!this.group.has(a.id) && a.id !== this.selected))
      return revise(items, a)
    const members = this.selectedItems()
    if (old.w === a.w && old.d === a.d && (old.angle !== a.angle || old.x !== a.x || old.z !== a.z)) {
      const moved = transform(members, old, a)
      return items.map((v) => moved.find((o) => o.id === v.id) ?? v)
    }
    const materials: Partial<Item> = {}
    for (const key of ['shutters', 'door', 'frames', 'timber', 'trim', 'roof', 'wall', 'finish'] as const)
      if (old[key] !== a[key]) Object.assign(materials, { [key]: a[key] })
    return revise(items, a).map((v) =>
      members.includes(v) && building(v) === building(a) && Object.keys(materials).length
        ? { ...v, ...materials }
        : v,
    )
  }
  private fitted(a: Item, id: number, change: Partial<Fitting>, auto: number) {
    const fit = { ...(a.fittings?.[id] ?? defaultFit), ...change }
    if (
      a.kind === 'Cottage' &&
      fit.along === undefined &&
      (change.width !== undefined || change.height !== undefined || change.y !== undefined)
    ) {
      const side = Math.floor(id / 100)
      const slot = layout(a, side, id % 10, auto).find((o) => o.id === id)
      if (slot) fit.along = slot.x / (side % 2 ? a.d : a.w)
    }
    // A manual position pins an automatic door or window before the
    // contextual entrance is recomputed.
    const bays = { ...a.bays }
    if (fit.along !== undefined) bays[id] ??= id === auto ? 'Door' : 'Window'
    const fittings = { ...a.fittings, [id]: positionFit({ ...a, bays }, id, fit, auto) }
    return { ...a, bays, fittings }
  }
  fit(change: Partial<Fitting>, preview = false) {
    const a = this.item,
      id = this.opening
    if (!a || id === undefined) return
    const next = this.fitted(a, id, change, entrance(a, this.stage.field))
    if (preview) this.show(next)
    else this.replace(next)
  }
  sizeOpening(key: SizeKey, step: number) {
    const a = this.item,
      id = this.opening
    if (!a || id === undefined) return
    const fit = a.fittings?.[id] ?? defaultFit
    this.fit({ [key]: clamp(Math.round((fit[key] + step * 0.05) * 100) / 100, 0.65, 1.35) })
    document.querySelector<HTMLElement>('[data-size="' + key + '"]')?.focus()
  }
  sizing(e: PointerEvent, node: HTMLElement) {
    const a = this.item,
      id = this.opening
    if (!a || id === undefined || e.button || node.hidden) return
    e.preventDefault()
    const key = node.dataset.size as SizeKey
    const angle = Number(node.dataset.axis)
    const fit = a.fittings?.[id] ?? defaultFit
    const auto = entrance(a, this.stage.field)
    // A minimum travel distance keeps the control useful at far zoom.
    const scale = Math.max(48, Number(node.dataset.radius) / fit[key])
    this.stage.canvas.setPointerCapture(e.pointerId)
    this.grip = {
      item: a,
      key: key === 'width' ? 'w' : 'h',
      sizing: key,
      x: e.clientX,
      y: e.clientY,
      scale,
      solve: (dx, dy) => {
        const value = clamp(fit[key] + (dx * Math.cos(angle) + dy * Math.sin(angle)) / scale, 0.65, 1.35)
        if (value === fit[key]) return a
        return this.fitted(a, id, { [key]: value }, auto)
      },
    }
    document.body.dataset.grabbing = key
  }
  lineAction(op: LineAction) {
    const a = this.item
    if (!a) return
    const items = alter(this.world.items, a, this.node, op)
    if (items === this.world.items) {
      this.message = op === 'Join' ? 'Choose ends within two units.' : 'Choose an interior point.'
      return
    }
    const next = items.find((v) => v.id === a.id)!
    this.node = Math.min(next.points.length - 1, this.node)
    this.commit(items, next)
  }
  drag?: Drag
  landscape: Landscape = 'Open Meadow'
  panel = ''
  widths: Partial<Record<Kind, number>> = {}
  tower: TowerStyle = 'Spire'
  cottageStyle?: number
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
    sizing?: SizeKey
    x: number
    y: number
    item: Item
    scale: number
  }
  placement?: Item
  controls() {
    if (this.panel || this.options.focus || !this.item) return
    const a = this.draft ?? this.item
    if (this.opening === undefined) projectGrips(a, this.stage.camera, this.stage.field)
    else projectFitting(this.stage.object(a), this.opening, this.stage.camera)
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
    const hint = document.querySelector<HTMLElement>('#crossing-hint')
    if (hint) hint.hidden = true
    this.pending = undefined
    this.grip = undefined
    delete document.body.dataset.grabbing
    if (this.draft) {
      this.draft = undefined
      this.stage.sync()
    }
  }
  flush() {
    const d = this.drag
    if (
      d?.mode === 'draw' &&
      d.item &&
      ['Raise', 'Lower', 'Level', 'Smooth', 'Restore'].includes(d.item.kind) &&
      performance.now() - this.held > 145
    ) {
      this.held = performance.now()
      const a = d.item
      const gain = Math.min(
        a.kind === 'Raise' || a.kind === 'Lower' ? 5 : 1,
        (a.gain ?? 0.25) + this.gain * 0.36,
      )
      if (a.gain !== gain) {
        a.gain = gain
        this.show(a)
      }
    }
    const a = this.pending
    if (!a) return
    this.pending = undefined
    if (this.grip || this.drag?.moved) {
      const code = building(a)
        ? [a.w, a.h, a.d, a.x, a.z, a.lift, a.pitch, a.angle / 18, a.curve * 5, a.eaves * 2]
            .map((n) => Math.round(n * 3))
            .join(',')
        : String(a.points.length >> 2)
      const size = this.grip?.sizing
      const value = this.opening !== undefined ? a.fittings?.[this.opening] : undefined
      const sound = size && value ? size + Math.round(value[size] * 10) : code
      if (this.soundStep !== sound) {
        this.soundStep = sound
        this.audio.play(
          this.region === 'Roof' && this.grip ? 'Tile' : this.grip?.key === 'lift' ? 'Wall' : a.kind,
          true,
        )
      }
    }
    this.draft = a
    const exists = this.world.items.some((v) => v.id === a.id)
    this.stage.sync(a.kind === 'Erase' ? erase(this.world.items, a, this.eraser) : this.changes(a), a)
    if (a.kind === 'Cottage' && (this.drag?.mode === 'place' || this.drag?.mode === 'move' || this.grip)) {
      const hint = document.querySelector<HTMLElement>('#crossing-hint')
      if (hint) {
        hint.textContent = this.stage.object(a)?.userData.join ?? ''
        hint.hidden = !hint.textContent
      }
    }
    if (path(a) && (this.drag || this.grip)) {
      const hint = document.querySelector<HTMLElement>('#crossing-hint')
      if (hint) {
        hint.textContent = this.stage.object(a)?.userData.warning ?? ''
        hint.hidden = !hint.textContent
      }
    }
    this.clear(this.marker)
    if (this.group.size || this.placing) {
      const ids = new Set((this.placing ?? this.selectedItems()).map((o) => o.id))
      for (const item of this.stage.field.items) if (ids.has(item.id)) this.outline(this.marker, item)
    } else if (exists && line(a)) this.outline(this.marker, a)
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
    s.before = () => {
      this.flush()
      const focus = this.draft ?? this.item
      s.lens.subject =
        focus && building(focus) && !this.options.focus ? s.object(focus)?.position : undefined
    }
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
      this.rayAt(e)
      const obj = s.object(a)
      if (!obj) return
      const hit = this.ray.intersectObject(obj, true)[0]
      if (!hit) return
      const h = hit.point.y - obj.position.y
      if (h > a.h) {
        this.edit({
          flat: !a.flat,
          h: Math.max(1.9, a.h),
          form: a.form === 'Terrace' || a.form === 'Ruin' ? 'House' : a.form,
        })
        return
      }
      const slot = facadeSlot(a, hit.point.x, h, hit.point.z)
      this.opening = slot.id
      const prev = a.bays[slot.id] ?? (entrance(a, s.field) === slot.id ? 'Door' : 'Window')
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
      if (!options.focus && !this.drag && !this.grip)
        this.zoom(clamp(e.deltaY * (e.deltaMode === 1 ? 16 : 1), -140, 140) * 0.0018, this.point(e))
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
    this.facadeTool = undefined
    this.group.clear()
    this.opening = undefined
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
    this.group.clear()
    this.opening = undefined
    this.selected = this.active = undefined
    this.panel = ''
    this.refresh()
  }
  clear(g: T.Group) {
    while (g.children.length) dispose(g.children[0])
  }
  cancel() {
    if (this.drag?.mode === 'fit') this.opening = this.drag.slot
    if (this.placing) this.message = ''
    this.placing = undefined
    this.restore()
    this.placement = undefined
    this.clear(this.preview)
    this.touch.clear()
    this.drag = undefined
    this.pinch = 0
    this.midpoint = undefined
  }
  tool(k?: Kind) {
    this.facadeTool = undefined
    this.cancel()
    this.panel = ''
    this.detail = false
    this.repeat = false
    this.host = undefined
    this.region = 'Shape'
    this.active = k
    this.group.clear()
    this.opening = undefined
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
    this.facadeTool = undefined
    this.group.clear()
    this.opening = undefined
    this.node = 0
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
    let problem = ''
    if (chosen && path(chosen) && (chosen.connection === 'Bridge' || chosen.connection === 'Stairs'))
      problem = conflict(chosen, new Field(items, this.world.environment))
    if (chosen?.kind === 'Cottage' && this.opening !== undefined && chosen.fittings?.[this.opening]) {
      const row = layout(
        chosen,
        Math.floor(this.opening / 100),
        this.opening % 10,
        entrance(chosen, new Field(items, this.world.environment)),
      )
      const cut = archCut(chosen)
      const owner = row.find((o) => o.id === this.opening)
      if (
        cut &&
        owner &&
        ((this.opening % 10) * chosen.h) / floors(chosen) < cut.crown + 0.18 &&
        inMouth(cut, Math.floor(this.opening / 100), owner.x, owner.half + 0.29)
      )
        problem = 'Leave space for the arch.'
      if (row.some((o) => o.priority >= 3 && o.kind === 'Blank')) problem = 'Leave space between openings.'
    }
    if (problem) {
      this.restore()
      this.message = problem
      this.redraw()
      return
    }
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
    if (!chosen) {
      this.group.clear()
      this.opening = undefined
    }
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
    const items = this.changes(a)
    this.commit(items, a)
  }
  edit(change: Partial<Item>) {
    if (this.item) this.replace({ ...this.item, ...change })
  }
  remove() {
    if (this.group.size) {
      const ids = this.selectedItems().map((a) => a.id)
      this.commit(ids.reduce(without, this.world.items))
    } else if (this.item) this.commit(without(this.world.items, this.item.id))
  }
  duplicate() {
    const a = this.item
    if (!a) return
    const copies = duplicate(this.world.items, new Set([...this.group, a.id]))
    if (copies.length > 1) {
      this.placing = copies
      this.detail = false
      this.opening = undefined
      this.message = 'Place copies · Esc cancels'
      return
    }
    const dx = a.w + 1
    const b = {
      ...a,
      id: crypto.randomUUID(),
      support: undefined,
      x: a.x + dx,
      points: a.points.map((p) => ({ ...p, x: p.x + dx })),
    }
    this.commit([...this.world.items, b], b, true)
  }
  undo(redo = false) {
    this.cancel()
    this.facadeTool = undefined
    this.group.clear()
    this.opening = undefined
    this.selected = undefined
    this.panel = ''
    const prior = this.world.items
    this.world.items = this.history.step(prior, redo)
    this.refresh()
    for (const a of this.world.items)
      if ((building(a) || boundary(a)) && !prior.some((v) => v.id === a.id)) this.stage.animate(a)
  }
  zoom(v: number, point?: Point) {
    const c = this.world.camera
    const old = c.distance
    c.distance = clamp(old * Math.exp(v), 4, 58)
    if (point) {
      const blend = 1 - c.distance / old
      c.x = clamp(c.x + (point.x - c.x) * blend, -21, 21)
      c.z = clamp(c.z + (point.z - c.z) * blend, -21, 21)
    }
    this.later()
  }
  rayAt(e: MouseEvent) {
    this.ray.setFromCamera(
      new T.Vector2((2 * e.clientX) / innerWidth - 1, 1 - (2 * e.clientY) / innerHeight),
      this.stage.camera,
    )
  }
  point(e: MouseEvent) {
    this.rayAt(e)
    const field = this.drag?.field ?? this.stage.field
    const p = new V(),
      ray = this.ray.ray
    // Project a bridge stroke onto its first bank. Following the bed
    // instead folds an otherwise straight deck at the shoreline.
    const drag = this.drag
    if (
      drag?.mode === 'draw' &&
      drag.item?.connection === 'Bridge' &&
      path(drag.item) &&
      ray.intersectPlane(new T.Plane(new V(0, 1, 0), -field.height(drag.start)), p)
    )
      return { x: clamp(p.x, -24, 24), z: clamp(p.z, -24, 24) }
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
        (a.kind !== 'Erase' || !this.active) &&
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
    if (a.kind === 'Cottage') {
      const points = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
        [-1, -1],
      ].map(([x, z]) => globalPoint(a, x * (a.w / 2 + 0.09), z * (a.d / 2 + 0.09)))
      this.draw(g, points, this.stage.field.base(a).y + 0.025)
      return
    }
    if (brush(a)) {
      const pts = samples(a)
      this.draw(g, pts)
      if (g === this.marker && line(a))
        for (const [i, p] of a.points.entries()) {
          const m = new T.Mesh(new T.SphereGeometry(i === this.node ? 0.15 : 0.097, 8, 6), white)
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
    if (this.group.size) for (const a of this.selectedItems()) this.outline(this.marker, a)
    else if (this.item && !building(this.item)) this.outline(this.marker, this.item)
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
    if (path(a)) a.connection = this.connection
    if (['Raise', 'Lower', 'Smooth', 'Restore', 'Level'].includes(k)) {
      a.gain = this.gain
      a.falloff = this.falloff
      if (k === 'Smooth') {
        let sum = 0
        for (let i = 0; i < 8; i++)
          sum += this.stage.field.height({
            x: p.x + Math.cos((i * Math.PI) / 4) * a.w * 0.68,
            z: p.z + Math.sin((i * Math.PI) / 4) * a.w * 0.68,
          })
        a.level = clamp(sum / 8, -5, 9)
      }
    }
    if (!building(a)) return a
    if (this.host) return wing(this.host, a, p)
    if (k === 'Tower') return towerStyle(style(a), this.tower)
    return dock(style(a, this.cottageStyle), this.world.items)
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
    if (this.placing && !e.button && !e.shiftKey) {
      const items = this.changes({ ...this.placing[0], ...start })
      const copies = items.slice(this.world.items.length)
      this.placing = undefined
      this.group = new Set(copies.slice(1).map((o) => o.id))
      this.commit(items, copies[0], true)
      return
    }
    this.held = performance.now()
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
        if (!this.group.size && this.item && line(this.item))
          node = this.item.points.findIndex((p) => dist(p, start) < 0.39)
        if (node >= 0) item = this.item
        if (item) mode = 'move'
        if (item && (e.metaKey || e.ctrlKey) && this.item) {
          if (item.id !== this.selected) {
            if (this.group.has(item.id)) this.group.delete(item.id)
            else this.group.add(item.id)
          }
          this.opening = undefined
          this.mark()
          this.redraw()
          return
        }
        if (
          item &&
          building(item) &&
          this.hit &&
          (e.altKey ||
            (this.item === item &&
              (this.opening !== undefined ||
                this.facadeTool ||
                (item.kind === 'Cottage' && (this.hit.object as T.Mesh).material === glass))))
        )
          mode = 'fit'
      }
    }
    if (mode === 'fit' && this.facadeTool === 'Carve' && item === this.item && item && canCarve(item))
      mode = 'carve'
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
    if (mode === 'carve' && item && this.hit) {
      const p = this.hit.point
      const height = p.y - this.stage.field.base(item).y
      if (height > item.h || height < 0) {
        this.drag = undefined
        return
      }
      const slot = facadeSlot(item, p.x, height, p.z)
      const t = angle(item) + (slot.side * Math.PI) / 2
      const plane = new T.Plane().setFromNormalAndCoplanarPoint(new V(Math.sin(t), 0, Math.cos(t)), p)
      const axis = new V(Math.cos(t), 0, -Math.sin(t))
      const x = slot.along * (slot.side % 2 ? item.d : item.w)
      this.drag.projectFit = (ray) => {
        const delta = ray.intersectPlane(plane, new V())?.sub(p) ?? new V()
        return drawCut(item, slot.side, x, delta.dot(axis), delta.y)
      }
      this.show(drawCut(item, slot.side, x, 0, 0))
    }
    if (mode === 'fit' && item && this.hit) {
      const p = this.hit.point
      const slot = facadeSlot(item, p.x, p.y - this.stage.field.base(item).y, p.z)
      if (this.facadeTool && item === this.item && item.kind === 'Cottage') {
        const y = p.y - this.stage.field.base(item).y
        if (y < 0 || y > item.h) {
          this.drag = undefined
          return
        }
        const auto = entrance(item, this.stage.field)
        const row = layout(item, slot.side, slot.level, auto)
        const width = slot.side % 2 ? item.d : item.w
        const hit = row.find((o) => o.kind !== 'Blank' && Math.abs(o.x - slot.along * width) < o.half)
        if (hit) slot.id = hit.id
        else {
          // Claim an unused address, even if the original bay has been
          // dragged elsewhere. Never overwrite another manual fitting.
          const owner = row
            .filter((o) => o.kind === 'Blank' || (o.priority === 1 && o.kind === 'Window'))
            .sort((a, b) => Math.abs(a.x - width * slot.along) - Math.abs(b.x - width * slot.along))[0]
          const key =
            owner?.id ??
            Array.from({ length: 10 }, (_, k) => slot.side * 100 + 10 * k + slot.level).find(
              (key) => !row.some((o) => o.id === key),
            )
          this.drag = undefined
          if (key === undefined) return
          this.opening = key
          this.facadeTool = undefined
          const floor = item.h / floors(item)
          const next = this.fitted(
            { ...item, bays: { ...item.bays, [key]: 'Window' } },
            key,
            { along: slot.along, y: clamp(y - slot.level * floor - 1.034 - sillLift(floor), -0.5, 0.5) },
            auto,
          )
          this.replace(next)
          return
        }
      }
      this.drag.slot = slot.id
      if (item.kind === 'Cottage') this.drag.projectFit = this.fittingPlane(item, p, slot)
    }
    if (item && mode === 'draw') this.show(item)
  }
  // Project on the initial contact plane, never on the moving shutter,
  // hood or recessed pane. Preserve the offset from the pointer to the pivot.
  fittingPlane(a: Item, p: T.Vector3, slot: ReturnType<typeof facadeSlot>) {
    const { id, side, level } = slot,
      width = side % 2 ? a.d : a.w
    const t = angle(a) + (side * Math.PI) / 2
    const plane = new T.Plane().setFromNormalAndCoplanarPoint(new V(Math.sin(t), 0, Math.cos(t)), p)
    const tangent = new V(Math.cos(t), 0, -Math.sin(t))
    const auto = entrance(a, this.stage.field)
    const row = layout(a, side, level, auto)
    const owner = row.find((o) => o.id === id)
    if (!owner || owner.kind === 'Blank') return
    const door = owner.kind === 'Door'
    const base = a.fittings?.[id] ?? defaultFit
    const original = boundFit(base, owner.span, a.h / floors(a), door)
    const bays = { ...a.bays, [id]: owner.kind }
    return (ray: T.Ray, snap: boolean) => {
      const point = ray.intersectPlane(plane, new V())
      if (!point) return
      const delta = point.sub(p)
      const x = owner.x + delta.dot(tangent)
      const along = snap
        ? row.reduce((best, o) => (Math.abs(o.anchor - x) < Math.abs(best - x) ? o.anchor : best), 0)
        : x
      const fit = {
        ...base,
        x: 0,
        along: clamp(along / width, -0.5, 0.5),
        y: door || snap ? 0 : clamp(original.y + delta.y, -0.5, 0.5),
      }
      const adjusted = boundFit(fit, 2, a.h / floors(a), door)
      const moved = positionFit({ ...a, bays }, id, { ...fit, y: adjusted.y }, auto)
      return { ...a, bays, fittings: { ...a.fittings, [id]: moved } }
    }
  }
  movedItem(d: Drag, p: Point): Item {
    const a = d.item!
    if (d.mode === 'carve') return d.projectFit!(this.ray.ray, false) ?? a
    if (d.mode === 'fit' && d.slot !== undefined) {
      const obj = this.stage.object(a)
      const hit = obj && this.ray.intersectObject(obj, true)[0]
      const h = hit && obj ? hit.point.y - obj.position.y : -1
      const slot = hit && h >= 0.1 && h <= a.h ? facadeSlot(a, hit.point.x, h, hit.point.z) : undefined
      if (
        d.projectFit &&
        (!slot || (slot.side === Math.floor(d.slot / 100) && slot.level === d.slot % 10))
      ) {
        this.opening = d.slot
        return d.projectFit(this.ray.ray, !!d.snap) ?? a
      }
      if (!slot) return a
      const type = a.bays[d.slot] ?? (entrance(a, d.field) === d.slot ? 'Door' : 'Window')
      if (
        (type === 'Door' && slot.level) ||
        (slot.id !== d.slot && a.bays[slot.id] && a.bays[slot.id] !== 'Blank')
      )
        return a
      const fit = {
        ...(a.fittings?.[d.slot] ?? defaultFit),
        along: a.kind === 'Tower' ? undefined : slot.along,
        x: 0,
        y: clamp(h - (slot.level * a.h) / Math.max(1, Math.floor(a.h / 1.8)) - 1.04, -0.5, 0.5),
      }
      this.opening = slot.id
      const fittings = { ...a.fittings }
      delete fittings[d.slot]
      return {
        ...a,
        bays: { ...a.bays, [d.slot]: 'Blank', [slot.id]: type },
        fittings: { ...fittings, [slot.id]: fit },
      }
    }
    if (d.plane !== undefined) {
      const q = this.ray.ray.intersectPlane(new T.Plane(new V(0, 1, 0), -d.plane), new V())
      if (q) p = { x: clamp(q.x, -24, 24), z: clamp(q.z, -24, 24) }
    }
    if (d.mode === 'place') {
      if (this.host) return wing(this.host, a, p)
      if (building(a)) return d.moved ? dock(footprint(a, d.start, p), this.world.items) : a
      return { ...a, ...p }
    }
    const x = p.x - d.start.x,
      z = p.z - d.start.z
    if (d.node >= 0) {
      const points = a.points.map((v, i) => (i === d.node ? p : v))
      return { ...a, ...points[0], points }
    }
    const shifted = {
      ...a,
      x: a.x + x,
      z: a.z + z,
      points: a.points.map((v) => ({ x: v.x + x, z: v.z + z })),
    }
    return this.group.size || d.snap ? shifted : dock(shifted, this.world.items)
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
        g.solve?.((e.clientX - g.x) * (e.altKey ? 0.2 : 1), (e.clientY - g.y) * (e.altKey ? 0.2 : 1)) ??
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
      if (this.placing) this.show({ ...this.placing[0], ...this.point(e) })
      else if (this.active && !this.panel) this.show(this.fresh(this.point(e)))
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
    d.snap = e.shiftKey
    const dx = e.clientX - d.sx,
      dy = e.clientY - d.sy
    if (Math.hypot(dx, dy) > 4) d.moved = true
    if (!d.moved) return
    const c = this.world.camera,
      i = d.initial
    if (d.mode === 'orbit') {
      c.yaw = i.yaw - dx * 0.0054
      c.tilt = clamp(i.tilt + dy * 0.0044, 0.118, 1.42)
      this.later()
    } else if (d.mode === 'pan') {
      this.pan(i, dx, dy)
    } else {
      const p = this.point(e)
      if (d.mode === 'draw') {
        const a = d.item!,
          points = a.points
        const prev = points.at(-1)!
        if (dist(prev, p) > 0.24) {
          if (points.length >= 590)
            points.splice(
              0,
              points.length,
              ...points.filter((_, i) => i % 2 === 0 || i === points.length - 1),
            )
          if (dist(prev, p) > 11) {
            const n = Math.ceil(dist(prev, p) / 10)
            for (let i = 1; i < n; i++)
              points.push({ x: prev.x + ((p.x - prev.x) * i) / n, z: prev.z + ((p.z - prev.z) * i) / n })
          }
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
        g.solve?.((e.clientX - g.x) * (e.altKey ? 0.2 : 1), (e.clientY - g.y) * (e.altKey ? 0.2 : 1)) ??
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
    if (d.mode === 'carve') {
      this.facadeTool = undefined
      this.replace(this.movedItem(d, p))
      return
    }
    if (d.mode === 'fit') {
      const next = this.movedItem(d, p),
        slot = this.opening
      this.select(d.item)
      this.opening = d.moved ? slot : d.slot
      if (d.moved) this.replace(next)
      this.redraw()
      return
    }
    if (d.mode === 'move') {
      if (!d.moved) {
        this.select(d.item, d.region)
        if (d.node >= 0) {
          this.node = d.node
          this.mark()
          this.redraw()
        }
      } else this.replace(this.movedItem(d, p))
      return
    }
    const a = d.mode === 'draw' ? d.item! : this.movedItem(d, p)
    if (d.mode === 'draw' && dist(p, a.points.at(-1)!) > 0.08) {
      const prev = a.points.at(-1)!
      const n = Math.ceil(dist(prev, p) / 10)
      if (a.points.length + n > 600)
        a.points = a.points.filter((_, i) => i % 2 === 0 || i === a.points.length - 1)
      for (let i = 1; i <= n; i++)
        a.points.push({ x: prev.x + ((p.x - prev.x) * i) / n, z: prev.z + ((p.z - prev.z) * i) / n })
    }
    if (line(a) && a.points.length === 1)
      a.points.push({ x: p.x + 1.8 * Math.cos(d.initial.yaw), z: p.z - 1.8 * Math.sin(d.initial.yaw) })
    this.variant = (this.variant * 16807) % 2147483647
    if (a.kind === 'Erase') {
      this.commit(erase(this.world.items, a, this.eraser))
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
    const keep = this.repeat || sculpt(a) || a.kind === 'Flowers'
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
        this.restore()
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
    if (this.placing) return
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      if (e.target instanceof HTMLButtonElement) return
      const dx = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0,
        dz = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0
      this.pan(this.world.camera, -dx * 25, -dz * 25)
      e.preventDefault()
    }
    if (e.key === 'Delete' || e.key === 'Backspace') this.remove()
    if (!e.metaKey && !e.ctrlKey && ['r', 'q'].includes(e.key.toLowerCase())) {
      const step = e.key.toLowerCase() === 'q' ? 90 : 15
      if (this.item && building(this.item)) this.edit({ angle: (this.item.angle + step) % 360 })
      else {
        this.rotation = (this.rotation + step) % 360
        if (this.active && this.placement && building(this.placement)) this.show(this.fresh(this.placement))
      }
    }
    if (e.key === '+' || e.key === '=') this.zoom(-0.15)
    if (e.key === '-') this.zoom(0.15)
  }
}
