import { sharedRidge } from './docking'
import { canCarve } from './carve'
import { towers, type TowerStyle } from './tower'
import { paints, bindWheel } from './paint'
import { blank } from './landscape'
import { defaultFit, entrance } from './context'
import type { LineAction, Eraser } from './actions'
import { bays, floors, address, cottages } from './design'
import { periods } from './daylight'
import { gripHTML, fittingHTML, type SizeKey, type Grip } from './grips'
import { Editor } from './editor'
import {
  building,
  boundary,
  brush,
  clamp,
  createWorld,
  groups,
  line,
  landscapes,
  type Landscape,
  home,
  path,
  type Kind,
  type Item,
} from './world'
import { display, reset } from './clock'
import { icon, type Icon } from './icons'

const escape = (s: string) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const btn = (action: string, name: string, i?: Icon, extra = '', body = '') =>
  `<button type="button" data-do="${action}" aria-label="${name}" title="${name}" ${extra}>${i ? icon(i) : ''}${body || (!i ? name : '')}</button>`
const toggle = (k: string, label: string, v: boolean) =>
  `<label>${label}<input data-prop="${k}" type="checkbox" ${v ? 'checked' : ''}></label>`
const range = (k: string, label: string, v: number, min = 0, max = 1, step = 0.05) =>
  `<label>${label}<input type="range" aria-label="${label}" data-prop="${k}" value="${v}" min="${min}" max="${max}" step="${step}"></label>`
const select = (k: string, label: string, v: string, choices: string[]) =>
  `<label>${label}<select aria-label="${label}" data-prop="${k}">${choices.map((c) => `<option ${v === c ? 'selected' : ''}>${c}</option>`).join('')}</select></label>`
function inspector(a: Item, detail: boolean, e: Editor) {
  let html = `<header><h2>${a.kind}</h2>${btn('details', 'Details', 'settings', `aria-pressed="${detail}"`)}${btn('copy', 'Duplicate', 'copy')}${btn('delete', 'Delete', 'delete')}${btn('close', 'Deselect', 'close')}</header>`
  if (e.group.size) html = html.replace('<h2>' + a.kind, '<h2>' + (1 + e.group.size) + ' selected')
  if (!detail && building(a) && e.opening !== undefined) {
    const id = e.opening,
      fit = a.fittings?.[id] ?? defaultFit,
      isDoor = (a.bays[id] ?? (entrance(a, e.stage.field) === id ? 'Door' : 'Window')) === 'Door'
    return (
      html +
      select('bay' + id, 'Opening', a.bays[id] ?? 'Auto', [
        'Auto',
        'Window',
        ...(id % 10 ? [] : ['Door']),
        'Lantern',
        'Blank',
      ]) +
      select(
        'fit-style',
        'Style',
        fit.style,
        isDoor ? ['Auto', 'Round', 'Segmental'] : ['Auto', 'Lattice', 'Cross'],
      ) +
      range('fit-width', 'Opening width', fit.width, 0.65, 1.35, 0.05) +
      range('fit-height', 'Opening height', fit.height, 0.65, 1.35, 0.05) +
      (a.kind === 'Tower'
        ? ''
        : range(
            'fit-along',
            'Position',
            fit.along ?? (Math.floor((id % 100) / 10) + 0.5) / bays(a, Math.floor(id / 100)) - 0.5,
            -0.5,
            0.5,
            0.005,
          )) +
      (isDoor ? '' : range('fit-y', 'Sill height', fit.y, -0.5, 0.5, 0.025)) +
      btn('autoFit', 'Restore opening') +
      btn('finishFit', 'Done')
    )
  }
  if (line(a) && (detail || path(a))) {
    html +=
      select(
        'node',
        'Point',
        String(e.node + 1),
        a.points.map((_, i) => String(i + 1)),
      ) +
      '<div class="row stroke">' +
      ['Insert', 'Remove', 'Split', 'Join', 'Extend', 'Shorten']
        .map((s) => btn('line' + s, s + ' point', undefined, '', s))
        .join('') +
      '</div>'
  }
  const ridgeControls =
    a.kind === 'Cottage' &&
    !e.group.size &&
    (detail || e.region === 'Roof') &&
    !a.flat &&
    sharedRidge(a, e.stage.field).size > 1
      ? toggle('shapeTogether', 'Shape shared ridge', e.shapeTogether)
      : ''
  if (!detail && (building(a) || boundary(a))) {
    if (building(a))
      html +=
        '<div class="zones">' +
        ['Shape', 'Roof', 'Base']
          .map((r) => btn(r, r + ' controls', undefined, `aria-pressed="${e.region === r}"`, r))
          .join('') +
        (a.kind === 'Cottage'
          ? btn(
              'windows',
              'Move or place windows',
              undefined,
              `aria-pressed="${e.facadeTool === 'Windows'}"`,
              'Windows',
            )
          : '') +
        (canCarve(a)
          ? btn('carveTool', 'Carve wall', undefined, `aria-pressed="${e.facadeTool === 'Carve'}"`, 'Carve')
          : '') +
        btn('paint', 'Paint building', undefined, '', 'Paint') +
        (a.kind === 'Cottage' ? btn('extend', 'Extend', undefined, '', '+ Wing') : '') +
        '</div>' +
        ridgeControls +
        (e.facadeTool === 'Carve'
          ? '<small>Click a wall to cut an arch. Drag out for width and up for height.</small>'
          : '') +
        (e.facadeTool === 'Windows'
          ? '<small>Drag an opening or click a bare wall to place a window.</small>'
          : '')
    return html
  }
  if (building(a)) {
    const tower = a.kind === 'Tower'
    html +=
      ridgeControls +
      range('angle', 'Rotate', a.angle, -360, 360, 1) +
      range('w', tower ? 'Diameter' : 'Width', a.w, 1.8, 12) +
      (!tower ? range('d', 'Depth', a.d, 1.8, 12) : '') +
      range('h', 'Height', a.h, a.flat ? 0.55 : 1.9, 10) +
      range('lift', 'Elevation', a.lift, 0, 5)
    html +=
      select('finish', 'Surface', a.finish, ['Timber', 'Lime', 'Masonry']) +
      select(
        'profile',
        'Roof',
        a.flat ? 'Parapet' : tower ? (a.crown ?? 'Spire') : (a.profile ?? 'Gable'),
        [...(tower ? ['Spire', 'Watchtower', 'Belfry'] : ['Gable', 'Hip', 'Offset', 'Lean-to']), 'Parapet'],
      )
    if (!a.flat)
      html +=
        range('pitch', 'Roof rise', a.pitch, 0.45, 6) +
        range('eaves', 'Overhang', a.eaves, 0.08, 0.8) +
        range('curve', 'Bow', a.curve, -0.32, 0.5, 0.01)
    html += range('wear', 'Weathering', a.wear ?? 0.52, 0, 1, 0.01)
    if (a.support) html += btn('detach', 'Detach wing', undefined, '', 'Detach wing')
    if (!tower)
      html += select('form', 'Structure', a.form ?? 'House', ['House', 'Porch', 'Terrace', 'Ruin'])
    if (!tower && (!a.form || a.form === 'House'))
      html += toggle('chimney', 'Chimney', a.chimney) + toggle('passage', 'Archway', !!a.passage)
    if (canCarve(a)) {
      html += select('carve', 'Carve through', a.carve ?? 'None', ['None', 'Front', 'Side'])
      if (a.carve)
        html +=
          toggle('recess', 'Recessed gate', a.cutDepth !== undefined) +
          (a.cutDepth !== undefined
            ? range(
                'cutDepth',
                'Gate depth',
                a.cutDepth,
                0.35,
                (a.carve === 'Front' ? a.d : a.w) - 0.51,
                0.01,
              ) + toggle('cutBack', 'Opposite face', !!a.cutBack)
            : '') +
          range('cutOffset', 'Arch position', a.cutOffset ?? 0, -1, 1, 0.01) +
          range(
            'cutWidth',
            'Arch width',
            a.cutWidth ?? 1.86,
            0.75,
            Math.min(6, (a.carve === 'Front' ? a.w : a.d) - 0.65),
            0.01,
          ) +
          range('cutHeight', 'Arch height', a.cutHeight ?? 2.14, 1.15, Math.min(6, a.h - 0.31), 0.01)
    }
    html += `<label>Colours <span class="swatches">${(['wall', 'roof', 'shutters'] as const).map((k) => `<input type="color" title="${k}" aria-label="${k}" data-prop="${k}" value="${a[k]}">`).join('')}</span></label>`
    html +=
      '<label>Joinery <span class="swatches">' +
      (['door', 'frames', 'timber', 'trim'] as const)
        .map(
          (k) =>
            '<input type="color" title="' +
            k +
            '" aria-label="' +
            k +
            '" data-prop="' +
            k +
            '" value="' +
            (a[k] ?? (k === 'door' ? a.shutters : k === 'trim' ? '#d8c8af' : '#79543c')) +
            '">',
        )
        .join('') +
      '</span></label>'
    html += '<details><summary>Openings</summary>'
    const levels = floors(a)
    for (let i = 0; i < 4; i++) {
      const n = bays(a, i)
      for (let j = 0; j < levels; j++)
        for (let k = 0; k < n; k++) {
          const id = address(a, i, k, j)
          html += select(
            'bay' + id,
            ['Front', 'Right', 'Back', 'Left'][i] + ' ' + (j + 1) + '.' + (k + 1),
            a.bays[id] ?? 'Auto',
            ['Auto', 'Window', ...(!j ? ['Door'] : []), 'Lantern', 'Blank'],
          )
        }
    }
    html += '</details>'
  } else if (boundary(a))
    html +=
      range('h', 'Height', a.h, 0.45, 4) +
      range('thickness', 'Thickness', a.thickness, 0.55, 1.85) +
      select('kind', 'Material', a.kind, ['Fence', 'Wall']) +
      toggle('closed', 'Keep closed', !!a.closed) +
      '<label>Colour<input type="color" aria-label="Boundary colour" data-prop="' +
      (a.kind === 'Wall' ? 'trim' : 'timber') +
      '" value="' +
      (a.kind === 'Wall' ? (a.trim ?? '#c6b59b') : (a.timber ?? '#b17b45')) +
      '"></label>'
  else {
    html += range('w', path(a) ? 'Width' : brush(a) ? 'Radius' : 'Size', a.w, path(a) ? 0.6 : 0.5, 7)
    if (path(a))
      html +=
        select('kind', 'Surface', a.kind, ['Dirt', 'Stone']) +
        select('connection', 'Crossing', a.connection ?? 'Auto', ['Auto', 'Ground', 'Stairs', 'Bridge']) +
        (a.connection === 'Bridge' ? range('arch', 'Camber', a.arch ?? 0.32, 0, 1.2, 0.04) : '') +
        (['Stairs', 'Bridge'].includes(a.connection ?? '') ? range('lift', 'End rise', a.lift, 0, 5) : '')
  }
  return html
}
function cottagePalette(e: Editor) {
  const choices = cottages.map(({ name, roof, wall, shutters, profile, h }, index) => {
    const y = h > 3 ? 13 : 18
    const peak = profile === 'Offset' ? 13 : 20
    const cap =
      profile === 'Hip'
        ? 'M4 ' + y + ' L13 6 H27 L36 ' + y + ' Z'
        : 'M4 ' +
          y +
          ' Q' +
          (peak - 4) +
          ' ' +
          (y - 5) +
          ' ' +
          peak +
          ' 3 Q' +
          (peak + 5) +
          ' ' +
          (y - 5) +
          ' 36 ' +
          y +
          ' L32 ' +
          (y + 2) +
          ' L' +
          peak +
          ' 8 L8 ' +
          (y + 2) +
          ' Z'
    const icon = `<svg viewBox="0 0 40 34" aria-hidden="true"><g stroke="#65452e" stroke-width="1.1" stroke-linejoin="round">
      <path fill="${wall}" d="M8 31V${y}L${peak} 6 32 ${y}V31Z"/>
      <path fill="${roof}" d="${cap}"/>
      <path fill="${shutters}" d="M16.5 31V25a3.5 3.5 0 017 0V31Z"/>
      <path fill="#664f44" d="M11 21h2v4h-2zm16 0h2v4h-2z${h > 3 ? 'M11 15h3v3h-3zm8 0h3v3h-3zm8 0h3v3h-3z' : ''}"/>
      </g></svg>`
    return btn('cottage' + index, name, undefined, `aria-pressed="${e.cottageStyle === index}"`, icon)
  })
  return `<div class="cottages" role="group" aria-label="Cottage style">${btn('cottageMix', 'Mix cottage styles', undefined, `aria-pressed="${e.cottageStyle === undefined}"`, 'Mix')}${choices.join('')}</div>`
}
function palette(e: Editor, k: Kind) {
  const options = groups.find((v) => v.includes(k))!
  const a = e.fresh({ x: 0, z: 0 })
  return `<div class="palette surface">${k === 'Tower' ? select('towerStyle', 'Tower style', e.tower, [...towers]) : k === 'Cottage' && !e.host ? cottagePalette(e) : options.map((v) => btn('tool' + v, v, undefined, `aria-pressed="${k === v}"`)).join('')}${brush(a) && !boundary(a) ? range('brush', path(a) ? 'Width' : 'Radius', a.w, 0.65, 6) : ''}${path(a) ? select('connect', 'Crossing', e.connection ?? 'Auto', ['Auto', 'Ground', 'Stairs', 'Bridge']) : k === 'Erase' ? select('eraser', 'Remove', e.eraser, ['Plants', 'Flowers', 'Grass', 'Paths', 'Boundaries']) : ['Raise', 'Lower', 'Restore', 'Smooth', 'Level'].includes(k) ? range('gain', 'Strength', e.gain, 0.05, 1, 0.05) + range('falloff', 'Falloff', e.falloff, 0.2, 1, 0.05) : ''}${!['Raise', 'Smooth', 'Restore', 'Lower', 'Level', 'Erase', 'Pond', 'Flowers'].includes(k) ? btn('repeat', 'Repeat', 'repeat', `aria-pressed="${e.repeat}"`) : ''}${btn('close', 'Cancel', 'close')}</div>`
}
function panel(e: Editor) {
  const o = e.options,
    c = o.clock,
    w = e.world,
    p = e.panel
  let html = ''
  if (p === 'Paint' && e.item) html = paints(e.item, e.paintKey)
  if (p === 'Worlds') {
    html = `<input type="text" aria-label="World name" data-prop="name" value="${escape(w.name)}" maxlength="32"><div class="worlds">${e.library.worlds.map((v, i) => btn('world' + i, escape(v.name), undefined, `aria-pressed="${w === v}"`)).join('')}</div>
 ${select('environment', 'Landscape', e.landscape, [...landscapes])}
 <div class="row">${btn('new', e.landscape === 'Open Meadow' ? 'New meadow' : 'Create world', undefined, 'class="primary"')}</div>
 <div class="row">${btn('example', 'Cottage example')}${btn('village', 'New village')}</div>
 <div class="row">${btn('export', 'Export')}${btn('import', 'Import')}${e.library.worlds.length > 1 ? btn('remove', 'Delete world', 'delete') : ''}</div>
 <input type="file" hidden accept=".json" id="file">
 ${select('quality', 'Graphics', o.quality < 1 ? 'Low' : o.quality > 1.4 ? 'High' : 'Balanced', ['Low', 'Balanced', 'High'])}
 ${btn('home', 'Reset view')}`
  }
  if (p === 'Daylight')
    html = `<div class="row periods">${periods.map(([n, h], i) => btn('hour' + i, n, undefined, `aria-pressed="${!w.auto && w.hour === h}"`)).join('')}</div>${range('hour', 'Time', w.hour, 0, 24, 0.1)}${toggle('cycle', 'Day cycle', w.auto)}`
  if (p === 'Sound')
    html =
      toggle('mute', 'Mute', o.mute) +
      range('master', 'Master', o.master) +
      range('nature', 'Ambience', o.nature) +
      range('build', 'Construction', o.build) +
      range('timer', 'Timer', o.timer)
  if (p === 'Controls')
    html = `<dl><dt>Orbit</dt><dd>Drag open land or right drag</dd><dt>Pan</dt><dd>Shift + drag, middle drag or two fingers</dd><dt>Zoom</dt><dd>Scroll or pinch</dd><dt>Move</dt><dd>Drag an object or path point</dd><dt>Build</dt><dd>Click to place or drag out a footprint. Move walls together to join roofs. Q turns a quarter. Hold Shift after starting a move to skip alignment. Use + Wing for a linked extension.</dd><dt>Shape</dt><dd>Select a wall, roof or base. Drag handles or use arrow keys. Double-click a bay or roof for details.</dd><dt>Fittings</dt><dd>Choose Windows to drag an opening or add one to a bare wall. Hold Shift while dragging to align.</dd><dt>Carve</dt><dd>Choose Carve and drag from the centre of the arch. Adjust or remove it in Details.</dd><dt>Paint</dt><dd>Select a building, choose Paint, then pick a finish and drag the wheel.</dd><dt>Group</dt><dd>⌘ / Ctrl-click to add or remove</dd><dt>Fine control</dt><dd>Alt-drag a handle</dd><dt>Cancel</dt><dd>Esc or right click</dd><dt>Rotate</dt><dd>R or select and slide</dd><dt>History</dt><dd>⌘ / Ctrl + Z, Shift to redo</dd></dl>
 <div class="row">${btn('out', 'Zoom out', 'minus')}${btn('home', 'Reset view')}${btn('in', 'Zoom in', 'plus')}</div>`
  if (p === 'Session')
    html =
      (['Focus', 'Short', 'Long', 'every'] as const)
        .map(
          (k, i) =>
            `<label>${['Focus (min)', 'Short break (min)', 'Long break (min)', 'Intervals'][i]}<input type="number" min="1" max="${i === 3 ? 12 : 180}" value="${c[k]}" data-prop="clock${k}"></label>`,
        )
        .join('') +
      toggle('auto', 'Auto start', c.auto) +
      toggle('chime', 'Chime', c.chime) +
      toggle('power', 'Low power', o.power)
  if (p === 'Camera')
    html =
      toggle('still', 'Stationary', e.stage.director.still) +
      range('motion', 'Movement', o.motion, 0.2, 2, 0.1) +
      btn('next', 'Next view')
  return `<aside class="surface ${p === 'Worlds' ? 'left' : ''}"><header><h2>${p}</h2>${btn('close', 'Close', 'close')}</header>${html}</aside>`
}
function tools(e: Editor) {
  const a = e.active,
    h = e.history
  return `<div class="top left surface world">${btn('Worlds', 'Worlds', undefined, '', icon('menu') + '<strong>' + escape(e.world.name) + '</strong>' + icon('down'))}</div>
 <div class="top right">${btn('Daylight', 'Daylight', 'sun', 'class="surface"')}${btn('Sound', 'Sound', e.options.mute ? 'mute' : 'sound', 'class="surface"')}${btn('focus', 'Focus', 'hour', 'class="surface primary"', 'Focus')}</div>
 <div class="bottom left surface history">${btn('undo', 'Undo', 'undo', h.past.length ? '' : 'disabled')}${btn('redo', 'Redo', 'redo', h.future.length ? '' : 'disabled')}</div>
 <div class="bottom right surface">${btn('Controls', 'Controls', 'help')}</div>
 <div class="dock surface">${btn('close', 'Select', 'pointer', `aria-pressed="${!a}"`)}<i></i>${groups.map((ks, i) => btn('tool' + ks[0], ks[0], undefined, `aria-pressed="${!!a && ks.includes(a)}"`, `<span class="art" style="background-position:${((i % 4) * 100) / 3}% ${i < 4 ? 0 : 100}%"></span>`)).join('')}</div>
 ${a && !e.panel ? palette(e, a) : ''}${e.item && !e.panel ? `${e.detail || e.facadeTool ? '' : e.opening === undefined ? gripHTML(e.item, e.region) : e.item.kind === 'Cottage' ? fittingHTML() : ''}<aside class="surface inspect ${!e.detail && e.opening === undefined && (building(e.item) || boundary(e.item)) ? 'compact' : ''}">${inspector(e.item, e.detail, e)}</aside>` : ''}`
}
function focus(e: Editor) {
  const c = e.options.clock
  if (e.minimized) return `<div class="top right surface">${btn('hide', 'Show timer', 'hour')}</div>`
  return `<div class="top left surface">${btn('focus', 'Build', 'back', '', 'Build')}</div>
 <div class="top right">${btn('Camera', 'Camera', 'camera', 'class="surface"')}${btn('Sound', 'Sound', 'sound', 'class="surface"')}${btn('Session', 'Session', 'settings', 'class="surface"')}${btn('hide', 'Hide timer', 'eye', 'class="surface"')}</div>
 <div class="clock surface">${btn('reset', 'Reset', 'reset')}<div><small>${c.phase === 'Focus' ? 'Focus ' + (1 + (c.done % c.every)) + ' / ' + c.every : c.phase + ' break'}</small><time>${display(c)}</time></div>
 ${btn('toggle', c.end ? 'Pause' : c.left < c[c.phase] * 60000 ? 'Resume' : 'Start', c.end ? 'pause' : 'play', 'class="primary"')}${btn('skip', 'Skip', 'skip')}</div>`
}
export function ui(e: Editor) {
  const main = document.querySelector('main')!,
    o = e.options
  function draw() {
    const a = main.querySelector('aside'),
      scroll = a?.scrollTop ?? 0,
      opened = a?.querySelector('details')?.open
    const message = e.message || e.library.warning
    main.innerHTML =
      (o.focus ? focus(e) : tools(e)) +
      (e.panel ? panel(e) : '') +
      '<output id="crossing-hint" class="surface" hidden></output>' +
      (message ? `<output class="surface">${escape(message)}</output>` : '')
    // Place new handles synchronously so a quick second gesture hits its target.
    bindWheel(main, e)
    e.controls()
    const b = main.querySelector('aside')
    if (b) {
      if (a) b.style.animation = 'none'
      const d = b.querySelector('details')
      if (d && opened) d.open = true
      b.scrollTop = scroll
    }
  }
  main.onkeydown = (ev) => {
    const size = (ev.target as HTMLElement).dataset.size
    if (size && ev.key.startsWith('Arrow')) {
      ev.preventDefault()
      e.sizeOpening(size as SizeKey, ev.key === 'ArrowUp' || ev.key === 'ArrowRight' ? 1 : -1)
      return
    }
    const key = (ev.target as HTMLElement).dataset.grip
    if (key && ev.key.startsWith('Arrow')) {
      ev.preventDefault()
      e.adjust(key as Grip, ev.key === 'ArrowUp' || ev.key === 'ArrowRight' ? 1 : -1)
    }
  }
  main.onpointerdown = (ev) => {
    const fit = (ev.target as HTMLElement).closest<HTMLElement>('[data-size]')
    if (fit) return e.sizing(ev, fit)
    const node = (ev.target as HTMLElement).closest<HTMLElement>('[data-grip]')
    if (node) e.handle(ev, node.dataset.grip as Grip)
  }
  e.redraw = draw
  e.updateClock = () => {
    if (e.panel === 'Daylight' && e.world.auto) {
      const slider = main.querySelector<HTMLInputElement>('[data-prop="hour"]')
      if (slider) slider.value = String(e.world.hour)
    }
    const t = main.querySelector('time')
    if (t) t.textContent = display(o.clock)
  }
  const actions: Record<string, () => void> = {
    paint: () => {
      e.facadeTool = undefined
      e.paintKey = e.region === 'Roof' ? 'roof' : 'wall'
      e.panel = 'Paint'
    },
    windows: () => {
      e.facadeTool = e.facadeTool === 'Windows' ? undefined : 'Windows'
    },
    carveTool: () => {
      e.facadeTool = e.facadeTool === 'Carve' ? undefined : 'Carve'
    },
    Shape: () => {
      e.facadeTool = undefined
      e.region = 'Shape'
    },
    Roof: () => {
      e.facadeTool = undefined
      e.region = 'Roof'
    },
    Base: () => {
      e.facadeTool = undefined
      e.region = 'Base'
    },
    detach: () => e.edit({ support: undefined }),
    extend: () => e.extend(),
    focus: () => e.focus(),
    repeat: () => {
      e.repeat = !e.repeat
    },
    details: () => {
      e.facadeTool = undefined
      e.detail = !e.detail
    },
    hide: () => {
      e.minimized = !e.minimized
      e.panel = ''
    },
    undo: () => e.undo(),
    redo: () => e.undo(true),
    delete: () => e.remove(),
    copy: () => e.duplicate(),
    autoFit: () => {
      if (e.item && e.opening !== undefined) {
        const bays = { ...e.item.bays },
          fittings = { ...e.item.fittings }
        delete bays[e.opening]
        delete fittings[e.opening]
        e.edit({ bays, fittings })
      }
    },
    finishFit: () => {
      e.opening = undefined
    },
    close: () => {
      if (e.panel) e.panel = ''
      else e.tool()
    },
    home: () => {
      e.world.camera = { ...home }
      e.save()
      e.panel = ''
    },
    new: () =>
      addWorld(
        blank(
          e.landscape,
          undefined,
          (e.landscape === 'Open Meadow' ? 'Meadow' : e.landscape) + ' ' + (e.library.worlds.length + 1),
        ),
      ),
    village: () => addWorld(createWorld('Briar Glen ' + (e.library.worlds.length + 1), true)),
    example: () => addWorld(createWorld('Orchard', true, true)),
    remove: () => {
      if (confirm('Delete this world?')) {
        const w = e.world
        e.switch(e.library.worlds.find((v) => v !== w)!)
        e.library.remove(w)
      }
    },
    export: () => {
      const a = document.createElement('a')
      a.href = URL.createObjectURL(new Blob([JSON.stringify(e.world)], { type: 'application/json' }))
      a.download = e.world.name + '.json'
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 1000)
    },
    import: () => {
      const input = main.querySelector<HTMLInputElement>('#file')!
      input.onchange = async () => {
        try {
          const file = input.files![0]
          if (file.size > 5000000) throw Error()
          e.switch(e.library.import(await file.text()))
        } catch {
          e.message = 'Cannot open this world.'
          draw()
        }
      }
      input.click()
    },
    in: () => e.zoom(-0.18),
    out: () => e.zoom(0.18),
    next: () => {
      const d = e.stage.director
      d.next(e.stage.view, e.stage.field)
      if (d.still) d.settle(e.stage.view)
      e.panel = ''
    },
    reset: () => e.timer('reset'),
    toggle: () => e.timer('toggle'),
    skip: () => e.timer('skip'),
  }
  function addWorld(w: ReturnType<typeof createWorld>) {
    e.library.worlds.push(w)
    e.landscape = 'Open Meadow'
    e.switch(w)
  }
  main.onclick = (ev) => {
    const el = (ev.target as HTMLElement).closest('button'),
      k = el?.dataset.do
    if (!k) return
    e.message = ''
    e.audio.play()
    if (k === 'import') {
      actions.import()
      return
    }
    if (actions[k]) actions[k]()
    else if (k.startsWith('cottage')) {
      e.cottageStyle = k === 'cottageMix' ? undefined : Number(k.slice(7))
      e.cancel()
    } else if (k.startsWith('line')) e.lineAction(k.slice(4) as LineAction)
    else if (k.startsWith('tool')) e.tool(k.slice(4) as Kind)
    else if (k.startsWith('hour')) {
      e.world.auto = false
      e.world.hour = periods[Number(k.slice(4))][1]
      e.save()
    } else if (k.startsWith('world')) e.switch(e.library.worlds[Number(k.slice(5))])
    else {
      e.cancel()
      e.panel = e.panel === k ? '' : k
    }
    draw()
  }
  main.oninput = (ev) => {
    const input = ev.target as HTMLInputElement,
      k = input.dataset.prop
    if (k?.startsWith('fit-') && input.type === 'range') e.fit({ [k.slice(4)]: +input.value }, true)
    if (k === 'hour') {
      e.world.hour = +input.value
      for (const [i, [, h]] of periods.entries())
        main.querySelector(`[data-do="hour${i}"]`)?.setAttribute('aria-pressed', String(e.world.hour === h))
      e.world.auto = false
    }
    if (
      k &&
      input.type === 'range' &&
      e.item &&
      [
        'w',
        'd',
        'h',
        'lift',
        'angle',
        'pitch',
        'eaves',
        'curve',
        'thickness',
        'cutOffset',
        'cutDepth',
        'cutWidth',
        'wear',
        'cutHeight',
      ].includes(k)
    ) {
      const a = { ...e.item, [k]: +input.value }
      if (a.kind === 'Tower') a.d = a.w
      if (k === 'lift' && a.lift < 1.8) a.passage = false
      e.show(a)
    }
  }
  main.onchange = (ev) => {
    const input = ev.target as HTMLInputElement,
      k = input.dataset.prop
    if (!k) return
    const v = input.value,
      n = +v,
      c = input.checked
    e.clear(e.preview)
    if (k === 'brush' && e.active) e.widths[e.active] = n
    else if (k === 'towerStyle') {
      e.tower = v as TowerStyle
      e.cancel()
    } else if (k === 'shapeTogether') e.shapeTogether = c
    else if (k === 'environment') e.landscape = v as Landscape
    else if (k === 'node') {
      e.node = n - 1
      e.mark()
    } else if (k.startsWith('fit-')) e.fit({ [k.slice(4)]: k === 'fit-style' ? v : n })
    else if (k === 'connect') e.connection = v as Item['connection']
    else if (k === 'eraser') e.eraser = v as Eraser
    else if (k === 'gain' || k === 'falloff') e[k] = n
    else if (k === 'hour') e.world.hour = n
    else if (k === 'cycle') e.world.auto = c
    else if (k === 'name') e.world.name = v.trim() || e.world.name
    else if (k === 'quality') {
      o.quality = v === 'Low' ? 0.8 : v === 'High' ? 1.8 : 1.3
      e.quality()
    } else if (k === 'still') o.still = e.stage.director.still = c
    else if (k === 'motion') o.motion = e.stage.director.speed = n
    else if (k === 'auto' || k === 'chime') o.clock[k] = c
    else if (k.startsWith('clock')) {
      const prop = k.slice(5) as 'Focus' | 'Short' | 'Long' | 'every'
      o.clock[prop] = clamp(Math.round(n), 1, prop === 'every' ? 12 : 180)
      if (o.clock.phase === prop) reset(o.clock)
    } else if (k === 'power') {
      o.power = c
      e.quality()
    } else if (k === 'mute' || k === 'master' || k === 'nature' || k === 'timer' || k === 'build') {
      if (k === 'mute') o.mute = c
      else o[k] = n
      e.audio.adjust()
    } else if (e.item) {
      if (k.startsWith('bay')) {
        const bays = { ...e.item.bays }
        if (v === 'Auto') delete bays[k.slice(3)]
        else bays[k.slice(3)] = v as 'Window'
        e.edit({ bays })
      } else if (k === 'carve') e.edit({ carve: v === 'None' ? undefined : (v as Item['carve']) })
      else if (k === 'recess') e.edit({ cutDepth: c ? 0.86 : undefined })
      else if (k === 'closed') e.edit({ closed: c })
      else if (k === 'passage') e.edit({ passage: c, lift: c ? Math.max(2.55, e.item.lift) : 0 })
      else if (k === 'lift') e.edit({ lift: n, passage: !!e.item.passage && n >= 1.8 })
      else if (k === 'form')
        e.edit({
          form: v as Item['form'],
          flat: v === 'Terrace' || v === 'Ruin',
          passage: false,
          h: v === 'Terrace' ? 0.8 : v === 'Ruin' ? 1.31 : Math.max(e.item.h, 2.3),
        })
      else if (k === 'profile' && e.item.kind === 'Tower')
        e.edit({
          flat: v === 'Parapet',
          crown: v === 'Watchtower' || v === 'Belfry' ? v : undefined,
          h: Math.max(1.9, e.item.h),
          pitch: v === 'Watchtower' || v === 'Belfry' ? Math.max(2.75, e.item.pitch) : e.item.pitch,
        })
      else if (k === 'profile')
        e.edit({
          profile: v === 'Parapet' || v === 'Spire' ? e.item.profile : (v as Item['profile']),
          flat: v === 'Parapet',
          h: Math.max(1.9, e.item.h),
        })
      else if (k === 'w' && e.item.kind === 'Tower') e.edit({ w: n, d: n })
      else e.edit({ [k]: input.type === 'range' ? n : input.type === 'checkbox' ? c : v })
    }
    e.save()
    draw()
  }
  draw()
}
