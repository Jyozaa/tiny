/* global WebGL2RenderingContext, window, document, performance, console, process, MutationObserver */
// A real wall-clock session in the production build. No clock acceleration,
// frame overrides or forced garbage collections. Run after npm run build.
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright'
import { preview } from 'vite'

const captures = process.env.FOCUS_STILLS
if (captures) mkdirSync(captures, { recursive: true })
const total = process.argv.includes('--hour') ? 60 : 25
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ channel: 'chromium', args: ['--enable-gpu'] })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 })
  const cdp = await page.context().newCDPSession(page)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error' || m.text().includes('GL_INVALID')) errors.push(m.text())
  })
  await page.addInitScript(() => {
    window.__THREE_DEVTOOLS__ = new EventTarget()
    window.__THREE_DEVTOOLS__.addEventListener('observe', (e) => {
      if (e.detail.isWebGLRenderer) window.renderer = e.detail
    })
    const gl = WebGL2RenderingContext.prototype
    let draws = 0,
      tri = 0,
      screen = true,
      last = 0
    const stats = (window.stats = {
      framebuffers: 0,
      renderbuffers: 0,
      buffers: 0,
      textures: 0,
      lost: 0,
      frames: [],
      draws: [],
      tri: [],
      visibility: [],
    })
    window.addEventListener('webglcontextlost', () => stats.lost++, true)
    function intercept(name, observe) {
      const fn = gl[name]
      gl[name] = function (...args) {
        observe(...args)
        return fn.apply(this, args)
      }
    }
    intercept('createFramebuffer', () => stats.framebuffers++)
    intercept('deleteFramebuffer', () => stats.framebuffers--)
    intercept('createRenderbuffer', () => stats.renderbuffers++)
    intercept('deleteRenderbuffer', () => stats.renderbuffers--)
    intercept('createBuffer', () => stats.buffers++)
    intercept('deleteBuffer', () => stats.buffers--)
    intercept('createTexture', () => stats.textures++)
    intercept('deleteTexture', () => stats.textures--)
    intercept('bindFramebuffer', (target, buffer) => {
      if (target !== gl.READ_FRAMEBUFFER) screen = !buffer
    })
    document.addEventListener('visibilitychange', () =>
      stats.visibility.push([Date.now(), document.visibilityState]),
    )
    for (const key of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced'])
      intercept(key, (...args) => {
        draws++
        if (args[0] === gl.TRIANGLES)
          tri +=
            ((key.includes('Elements') ? args[1] : args[2]) *
              (key.includes('Instanced') ? args.at(-1) : 1)) /
            3
      })
    intercept('clear', (mask) => {
      if (!screen || !(mask & gl.COLOR_BUFFER_BIT)) return
      const now = performance.now()
      if (last) stats.frames.push(now - last)
      if (last) {
        stats.draws.push(draws)
        stats.tri.push(tri)
      }
      draws = tri = 0
      last = now
    })
  })
  await page.goto(server.resolvedUrls.local[0])
  const click = (name) => page.getByRole('button', { name, exact: true }).first().click()
  await click('Worlds')
  await click('Cottage example')
  await click('Daylight')
  await page.getByLabel('Day cycle').check()
  await click('Close')
  await click('Focus')
  if (total === 60) {
    await click('Session')
    await page.getByLabel('Focus (min)').fill('60')
    await page.keyboard.press('Tab')
    await click('Close')
  }
  await page.evaluate(() => {
    window.stats.start = 0
    document.addEventListener('click', () => (window.stats.start = Date.now()), {
      once: true,
      capture: true,
    })
    new MutationObserver(() => {
      if (!window.stats.elapsed && document.querySelector('.clock small')?.textContent.includes('Short'))
        window.stats.elapsed = Date.now() - window.stats.start
    }).observe(document.body, { childList: true, subtree: true, characterData: true })
  })
  await click('Start')
  const start = Date.now()
  console.log(new Date(start).toISOString(), await page.locator('time').textContent())
  const all = []
  let firstSample, lastSample
  for (let minute = 0; minute <= total; minute++) {
    await page.waitForTimeout(Math.max(0, start + minute * 60000 + 1200 - Date.now()))
    const { frames, ...stats } = await page.evaluate(() => {
      const s = window.stats,
        mid = Math.floor(s.frames.length / 2)
      return {
        ...s,
        geometries: window.renderer?.info.memory.geometries,
        frames: s.frames.splice(0),
        monotonic: performance.now(),
        wall: Date.now(),
        draws: s.draws.splice(0).sort((a, b) => a - b)[mid],
        tri: s.tri.splice(0).sort((a, b) => a - b)[mid],
        clock: document.querySelector('.clock small').textContent,
        time: document.querySelector('time').textContent,
      }
    })
    if (minute) all.push(...frames)
    if (captures && (minute % 3 === 0 || minute === total))
      await page.screenshot({
        path: captures + '/focus-' + String(minute).padStart(2, '0') + '.jpg',
        quality: 87,
      })
    const heap = await cdp.send('Runtime.getHeapUsage')
    lastSample = Date.now()
    if (!minute) firstSample = lastSample
    console.log(
      JSON.stringify({
        minute,
        seconds: (lastSample - start) / 1000,
        ...stats,
        ...report(frames),
        heapMB: Math.round(heap.usedSize / 1048576),
        externalMB: Math.round(heap.backingStorageSize / 1048576),
        errors: errors.length,
      }),
    )
    if (!frames.length || stats.lost || errors.length)
      throw Error('Rendering stopped or errored ' + errors.slice(0, 3))
  }
  await page.getByText('Short break', { exact: true }).waitFor({ timeout: 3000 })
  // Browser monotonic time and wall time can diverge if the computer sleeps.
  const wallFps = +((all.length * 1000) / (lastSample - firstSample)).toFixed(2)
  const elapsed = await page.evaluate(() => window.stats.elapsed)
  console.log(
    'Full session',
    JSON.stringify({ ...report(all), wallFps, elapsed, timerDelta: elapsed - total * 60000 }),
  )
} finally {
  await browser.close()
  await server.close()
}
function report(frames) {
  frames.sort((a, b) => a - b)
  const at = (p) => +frames[Math.floor(frames.length * p)]?.toFixed(2)
  return {
    frames: frames.length,
    fps: +((1000 * frames.length) / frames.reduce((a, b) => a + b, 0)).toFixed(2),
    median: at(0.5),
    p95: at(0.95),
    p99: at(0.99),
    max: at(0.9999999),
    over50: frames.filter((x) => x > 50).length,
    over25: frames.filter((x) => x > 25).length,
  }
}
