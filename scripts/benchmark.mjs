/* global WebGL2RenderingContext, window, document, performance, console */
import { chromium } from 'playwright'
import { preview } from 'vite'
// Run against the production build in a fresh browser profile. Measure
// submitted frames, including the work between them, even under the FPS cap.
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const b = await chromium.launch({ channel: 'chromium', args: ['--enable-gpu'] })
const p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 })
p.on('pageerror', console.error)
p.on('console', (m) => {
  if (m.type() === 'error' || m.text().includes('GL_INVALID')) console.log(m.text().slice(0, 340))
})
p.setDefaultTimeout(12000)
// Intercept WebGL calls only inside this Playwright context. Count a frame
// on a colour clear of the default draw buffer. Count shadow and mirror
// draws too, but exclude offscreen clears from the time series.
await p.addInitScript(() => {
  const gl = WebGL2RenderingContext.prototype
  let screen = true,
    t = performance.now(),
    draws = 0,
    tri = 0,
    passes = 0
  window.stats = []
  function wrap(k, func) {
    const orig = gl[k]
    gl[k] = function (...a) {
      func(...a)
      return orig.apply(this, a)
    }
  }
  wrap('bindFramebuffer', (k, f) => {
    if (k !== gl.READ_FRAMEBUFFER) screen = !f
  })
  for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced'])
    wrap(k, (...a) => {
      draws++
      if (a[0] === gl.TRIANGLES)
        tri += ((k.includes('Elements') ? a[1] : a[2]) * (k.includes('Instanced') ? a.at(-1) : 1)) / 3
    })
  wrap('clear', (bits) => {
    if (bits & gl.COLOR_BUFFER_BIT) {
      if (screen) {
        const n = performance.now()
        window.stats.push({ ms: n - t, draws, tri, passes })
        t = n
        draws = tri = passes = 0
      } else passes++
    }
  })
})
const click = (name) => p.getByRole('button', { name, exact: true }).first().click(),
  wait = (t) => p.waitForTimeout(t)
const sample = async (label, duration) => {
  await wait(1550)
  await p.evaluate(() => (window.stats = []))
  await wait(duration)
  console.log(
    label,
    await p.evaluate(() => {
      const s = window.stats.slice(1)
      const q = (k, p = 0.5) => {
        const ordered = s.map((a) => a[k]).sort((a, b) => a - b)
        return +ordered[Math.floor(ordered.length * p)].toFixed(2)
      }
      return {
        n: s.length,
        fps: +((1000 * s.length) / s.reduce((n, x) => n + x.ms, 0)).toFixed(1),
        median: q('ms'),
        p95: q('ms', 0.95),
        p99: q('ms', 0.99),
        draws: q('draws'),
        tri: q('tri'),
        passes: q('passes'),
        over25ms: s.filter((v) => v.ms > 25).length,
      }
    }),
  )
}
try {
  await p.goto(server.resolvedUrls.local[0])
  await p.getByRole('button', { name: 'Focus' }).waitFor()
  console.log(
    await p.evaluate(() => {
      const gl = document.querySelector('canvas').getContext('webgl2')
      return [
        gl.getParameter(
          gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER,
        ),
        gl.drawingBufferWidth,
        gl.drawingBufferHeight,
        !!gl.getExtension('EXT_disjoint_timer_query_webgl2'),
      ]
    }),
  )
  await sample('build', 5000)
  await click('Daylight')
  await click('Night')
  await click('Close')
  await sample('night', 5000)
  await click('Focus')
  await click('Start')
  await sample('cinema', 30000)
  await click('Session')
  await p.getByLabel('Low power').check()
  await click('Close')
  await sample('low', 5000)
} finally {
  await b.close()
  await server.close()
}
