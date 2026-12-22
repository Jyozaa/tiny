import { clamp, tau, type Item } from './world'
import type { Editor } from './editor'

const finishes = ['wall', 'roof', 'shutters', 'door', 'frames', 'timber', 'trim'] as const
export type PaintKey = (typeof finishes)[number]
export function pigment(a: Item, k: PaintKey) {
  if (a[k]) return a[k]!
  if (k === 'door') return a.finish === 'Lime' || a.seed % 2 ? a.shutters : '#906446'
  if (k === 'trim' || (k === 'frames' && a.finish === 'Masonry')) return a.trim ?? '#d9c19f'
  return a.timber ?? '#987459'
}
export function hsv(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  const v = Math.max(r, g, b),
    delta = v - Math.min(r, g, b)
  const h =
    delta === 0 ? 0 : v === r ? (g - b) / delta : v === g ? 2 + (b - r) / delta : 4 + (r - g) / delta
  return { h: ((h + 6) % 6) / 6, s: v ? delta / v : 0, v }
}
export function hex({ h, s, v }: ReturnType<typeof hsv>) {
  const channel = (n: number) => {
    const k = (n + h * 6) % 6
    return Math.round(255 * v * (1 - s * clamp(Math.min(k, 4 - k))))
      .toString(16)
      .padStart(2, '0')
  }
  return '#' + channel(5) + channel(3) + channel(1)
}
export function paints(a: Item, key: PaintKey) {
  const value = pigment(a, key)
  return `<section class="paints"><div class="targets">${finishes.map((k) => `<button data-ink="${k}" aria-pressed="${k === key}"><i style="background:${pigment(a, k)}"></i>${k}</button>`).join('')}</div>
  <div class="wheel" role="group" aria-label="Colour wheel"><i></i></div>
  <label>Hue<input type="range" min="0" max="359" data-hsv="h"></label>
  <label>Saturation<input type="range" min="0" max="100" data-hsv="s"></label>
  <label>Brightness<input type="range" min="0" max="100" data-hsv="v"></label>
  <label>Exact colour<input type="color" data-exact value="${value}"></label></section>`
}

export function bindWheel(main: HTMLElement, e: Editor) {
  const panel = main.querySelector<HTMLElement>('.paints')
  const item = e.item
  if (!panel || !item) return
  const key = e.paintKey
  const wheel = panel.querySelector<HTMLElement>('.wheel')!
  const marker = wheel.querySelector('i')!
  const exact = panel.querySelector<HTMLInputElement>('[data-exact]')!
  const sliders = panel.querySelectorAll<HTMLInputElement>('[data-hsv]')
  let color = hsv(pigment(item, key))
  const update = () => {
    exact.value = hex(color)
    marker.style.left = 50 + 50 * color.s * Math.sin(tau * color.h) + '%'
    marker.style.top = 50 - 50 * color.s * Math.cos(tau * color.h) + '%'
    wheel.style.setProperty('--shade', String(1 - color.v))
    panel.querySelector<HTMLElement>('[aria-pressed=true] i')!.style.background = exact.value
    for (const bar of sliders) {
      const c = bar.dataset.hsv as keyof typeof color
      bar.value = String(Math.round(color[c] * (c === 'h' ? 360 : 100)))
    }
  }
  const preview = () => {
    update()
    e.show({ ...item, [key]: exact.value })
  }
  const finish = () => {
    if (e.panel !== 'Paint' || item !== e.item) return
    e.edit({ [key]: exact.value })
    e.panel = 'Paint'
    e.redraw()
  }
  for (const target of panel.querySelectorAll<HTMLButtonElement>('[data-ink]'))
    target.onclick = () => {
      e.paintKey = target.dataset.ink as PaintKey
      e.redraw()
    }
  function choose(ev: PointerEvent) {
    const rect = wheel.getBoundingClientRect()
    const x = (ev.clientX - rect.left) / rect.width - 0.5,
      y = (ev.clientY - rect.top) / rect.height - 0.5
    color.h = (Math.atan2(x, -y) / tau + 1) % 1
    color.s = clamp(2 * Math.hypot(x, y))
    preview()
  }
  wheel.onpointerdown = (ev) => {
    if (ev.button) return
    ev.preventDefault()
    wheel.setPointerCapture(ev.pointerId)
    choose(ev)
  }
  wheel.onpointermove = (ev) => {
    if (wheel.hasPointerCapture(ev.pointerId)) choose(ev)
  }
  wheel.onpointerup = (ev) => {
    if (wheel.hasPointerCapture(ev.pointerId)) finish()
  }
  wheel.onpointercancel = () => {
    e.restore()
    e.redraw()
  }
  for (const bar of sliders) {
    const c = bar.dataset.hsv as keyof typeof color
    bar.oninput = () => {
      color[c] = +bar.value / (c === 'h' ? 360 : 100)
      preview()
    }
    bar.onchange = () => {
      finish()
      main.querySelector<HTMLInputElement>('[data-hsv=' + c + ']')?.focus()
    }
  }
  exact.oninput = () => {
    color = hsv(exact.value)
    preview()
  }
  exact.onchange = finish
  update()
}
