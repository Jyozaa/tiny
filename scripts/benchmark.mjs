/* global WebGL2RenderingContext, window, document, performance, console, process */
import { chromium } from 'playwright'
import { preview } from 'vite'
import { readFileSync } from 'node:fs'
import { Buffer } from 'node:buffer'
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
  window.buffers = 0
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
  wrap('createBuffer', () => window.buffers++)
  wrap('deleteBuffer', () => window.buffers--)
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
const sample = async (label, duration, action) => {
  await wait(action ? 450 : 1550)
  await p.evaluate(() => {
    window.stats = []
    performance.clearMeasures('regenerate')
  })
  if (action) await action()
  await wait(duration)
  console.log(
    label,
    await p.evaluate(() => {
      const s = window.stats.slice(1)
      const regen = performance.getEntriesByName('regenerate')
      const q = (k, p = 0.5, entries = s) => {
        const ordered = entries.map((a) => a[k]).sort((a, b) => a - b)
        return +ordered[Math.floor(ordered.length * p)]?.toFixed(2)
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
        buffers: window.buffers,
        ...(regen.length && { regenerations: regen.length, regen95: q('duration', 0.95, regen) }),
      }
    }),
  )
}
// Play the same edits against the current preview or a local baseline.
async function workloads() {
  const mouse = p.mouse
  const open = async (name) => {
    await click('Worlds')
    await click(name)
  }
  await sample('garden', 12000)
  const town = JSON.parse(readFileSync('docs/environment/settlement.json', 'utf8'))
  town.name = 'Settlement'
  await click('Worlds')
  const [chooser] = await Promise.all([p.waitForEvent('filechooser'), click('Import')])
  await chooser.setFiles({
    name: 'settlement.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(town)),
  })
  await p.locator('aside').waitFor({ state: 'hidden' })
  await sample('30 buildings', 6000)
  const cdp = await p.context().newCDPSession(p)
  const memory = async () => {
    await cdp.send('HeapProfiler.collectGarbage')
    const heap = await cdp.send('Runtime.getHeapUsage')
    console.log('settlement heap MiB', Math.round(heap.usedSize / 1048576))
  }
  await memory()
  await sample('eight world changes', 250, async () => {
    for (let i = 0; i < 4; i++) {
      await open('Orchard')
      await open('Settlement')
    }
  })
  await memory()
  await open('New meadow')
  await click('Cottage')
  await mouse.click(610, 495)
  await sample('width', 100, async () => {
    for (let i = 0; i < 5; i++) {
      const box = await p.locator('[data-grip=w]').boundingBox()
      const x = box.x + box.width / 2,
        y = box.y + box.height / 2
      await mouse.move(x, y)
      await mouse.down()
      for (let j = 1; j <= 48; j++) await mouse.move(x + Math.sin(j * 0.13) * 99, y)
      await mouse.up()
    }
  })
  await p.keyboard.press('Escape')
  await sample('move', 100, async () => {
    for (let i = 0; i < 3; i++) {
      await mouse.move(611, 451)
      await mouse.down()
      for (let j = 1; j <= 60; j++) await mouse.move(611 + Math.sin((j * Math.PI) / 30) * 140, 451)
      await mouse.up()
    }
  })
  await p.keyboard.press('Escape')
  await click('Raise')
  await sample('sculpt', 100, async () => {
    await mouse.move(420, 558)
    await mouse.down()
    await mouse.move(826, 550, { steps: 42 })
    await mouse.up()
  })
  await p.keyboard.press('Escape')
  await open('Orchard')
  await click('Focus')
  await click('Start')
  await sample('moving', 4000)
  await click('Camera')
  await p.getByLabel('Stationary').check()
  await click('Close')
  await sample('stationary', 8000)
}
try {
  await p.goto(process.argv[3] ?? server.resolvedUrls.local[0])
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
  if (process.argv[2] === '--sites') {
    await sample('fresh', 4000)
    for (const site of [
      'Woodland',
      'Snowy Forest',
      'Castle Grounds',
      'Hillside',
      'Village Outskirts',
      'Lakeside',
      'Autumn Grove',
    ]) {
      await click('Worlds')
      await p.getByLabel('Landscape').selectOption(site)
      await click('Create world')
      await sample(site, 3000)
    }
  } else if (process.argv[2] === '--dense') {
    await click('Worlds')
    const [chooser] = await Promise.all([p.waitForEvent('filechooser'), click('Import')])
    await chooser.setFiles('docs/construction/worlds/town.json')
    await p.locator('aside').waitFor({ state: 'hidden' })
    await wait(1200)
    // Front limestone house in the saved town view at 1440 × 900.
    await p.mouse.click(536, 620)
    const grip = p.locator('[data-grip=w]')
    await grip.waitFor()
    await sample('town width', 100, async () => {
      for (let i = 0; i < 4; i++) {
        const box = await grip.boundingBox()
        const x = box.x + box.width / 2
        const y = box.y + box.height / 2
        await p.mouse.move(x, y)
        await p.mouse.down()
        for (let j = 1; j <= 60; j++) await p.mouse.move(x + Math.sin(j * Math.PI / 30) * 24, y)
        await p.mouse.up()
      }
    })
  } else if (process.argv[2] === '--scenes') {
    for (const name of ['cottage', 'hillside', 'gatehouse', 'court', 'village', 'towers', 'town']) {
      await click('Worlds')
      const [chooser] = await Promise.all([p.waitForEvent('filechooser'), click('Import')])
      await chooser.setFiles('docs/construction/worlds/' + name + '.json')
      await p.locator('aside').waitFor({ state: 'hidden' })
      await sample(name, 2000)
    }
  } else {
    await click('Worlds')
    await click('Cottage example')
    if (process.argv[2] === '--workloads') await workloads()
    else {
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
    }
  }
} finally {
  await b.close()
  await server.close()
}
