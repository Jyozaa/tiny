/* global WebGL2RenderingContext, window, document, performance, console */
// A real wall-clock session in the production build. No clock acceleration,
// frame overrides or forced garbage collections. Run after npm run build.
import { chromium } from 'playwright'
import { preview } from 'vite'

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
    const gl = WebGL2RenderingContext.prototype
    let screen = true,
      last = 0
    const stats = (window.stats = { buffers: 0, textures: 0, lost: 0, frames: [] })
    window.addEventListener('webglcontextlost', () => stats.lost++, true)
    function intercept(name, observe) {
      const fn = gl[name]
      gl[name] = function (...args) {
        observe(...args)
        return fn.apply(this, args)
      }
    }
    intercept('createBuffer', () => stats.buffers++)
    intercept('deleteBuffer', () => stats.buffers--)
    intercept('createTexture', () => stats.textures++)
    intercept('deleteTexture', () => stats.textures--)
    intercept('bindFramebuffer', (target, buffer) => {
      if (target !== gl.READ_FRAMEBUFFER) screen = !buffer
    })
    intercept('clear', (mask) => {
      if (!screen || !(mask & gl.COLOR_BUFFER_BIT)) return
      const now = performance.now()
      if (last) stats.frames.push(now - last)
      last = now
    })
  })
  await page.goto(server.resolvedUrls.local[0])
  const click = (name) => page.getByRole('button', { name, exact: true }).first().click()
  await click('Daylight')
  await page.getByLabel('Day cycle').check()
  await click('Close')
  await click('Focus')
  await click('Start')
  const start = Date.now()
  console.log(new Date(start).toISOString(), await page.locator('time').textContent())
  const all = []
  let firstSample, lastSample
  for (let minute = 0; minute <= 25; minute++) {
    await page.waitForTimeout(Math.max(0, start + minute * 60000 + 1200 - Date.now()))
    const { frames, ...stats } = await page.evaluate(() => {
      const s = window.stats
      return {
        ...s,
        frames: s.frames.splice(0),
        clock: document.querySelector('.clock small').textContent,
        time: document.querySelector('time').textContent,
      }
    })
    if (minute) all.push(...frames)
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
  console.log('Full session', JSON.stringify({ ...report(all), wallFps }))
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
    over25: frames.filter((x) => x > 25).length,
  }
}
