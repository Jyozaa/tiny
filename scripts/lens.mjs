// Instrument the production resolve only in a fresh Playwright context.
// The fullscreen quad is the sole indexed draw to the default framebuffer
// on Balanced. This excludes scene rasterization, resolve blits and mirrors.
import { chromium } from 'playwright'
import { preview } from 'vite'
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ channel: 'chromium', args: ['--enable-gpu'] })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 })
  await page.addInitScript(() => {
    const prototype = WebGL2RenderingContext.prototype
    const draw = prototype.drawElements
    let ext,
      pending = [],
      values = [],
      enabled = false
    window.startLens = () => {
      values = []
      enabled = true
    }
    window.lensStats = () => {
      enabled = false
      values.sort((a, b) => a - b)
      const percentile = (p) => values[Math.floor(values.length * p)]?.toFixed(3)
      return { samples: values.length, medianMs: percentile(0.5), p95Ms: percentile(0.95) }
    }
    prototype.drawElements = function (...args) {
      if (!enabled || args[1] !== 6 || this.getParameter(this.DRAW_FRAMEBUFFER_BINDING))
        return draw.apply(this, args)
      ext ??= this.getExtension('EXT_disjoint_timer_query_webgl2')
      if (!ext) return draw.apply(this, args)
      const disjoint = this.getParameter(ext.GPU_DISJOINT_EXT)
      while (
        pending.length &&
        (disjoint || this.getQueryParameter(pending[0], this.QUERY_RESULT_AVAILABLE))
      ) {
        const q = pending.shift()
        if (!disjoint) values.push(this.getQueryParameter(q, this.QUERY_RESULT) / 1e6)
        this.deleteQuery(q)
      }
      if (pending.length >= 15) return draw.apply(this, args)
      const q = this.createQuery()
      this.beginQuery(ext.TIME_ELAPSED_EXT, q)
      draw.apply(this, args)
      this.endQuery(ext.TIME_ELAPSED_EXT)
      pending.push(q)
    }
  })
  await page.goto(server.resolvedUrls.local[0])
  const click = (name) => page.getByRole('button', { name, exact: true }).first().click()
  await click('Worlds')
  await click('Cottage example')
  for (const label of ['day', 'night', 'moving']) {
    if (label === 'night') {
      await click('Daylight')
      await click('Night')
      await click('Close')
    }
    if (label === 'moving') await click('Focus')
    await page.waitForTimeout(1800)
    await page.evaluate(() => window.startLens())
    await page.waitForTimeout(4000)
    console.log(label, await page.evaluate(() => window.lensStats()))
  }
} finally {
  await browser.close()
  await server.close()
}
