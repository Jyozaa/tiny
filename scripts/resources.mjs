// Attribute first use and deletion are observable through WebGL. The harness
// owns its Stage so nothing on the production page is exposed for testing.
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const server = await createServer({ server: { host: '127.0.0.1', port: 0 } })
await server.listen()
const browser = await chromium.launch({ channel: 'chromium', args: ['--enable-gpu'] })
try {
  const p = await browser.newPage({ viewport: { width: 960, height: 600 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.route('**/trace.html', (r) => r.fulfill({ contentType: 'text/html', body: '<canvas></canvas>' }))
  await p.goto(server.resolvedUrls.local[0] + 'trace.html')
  const results = await p.evaluate(
    async (world) => {
      const { Stage } = await import('/src/scene.ts')
      const { make } = await import('/src/world.ts')
      const gl = WebGL2RenderingContext.prototype
      const created = gl.createBuffer,
        removed = gl.deleteBuffer,
        upload = gl.bufferData
      let live = 0,
        allocated = 0,
        freed = 0
      const known = new WeakMap(),
        seen = new WeakSet()
      const counts = { tile: 0, tree: 0, other: 0, repeat: 0, unmatched: 0 }
      gl.createBuffer = function (...args) {
        allocated++
        live++
        return created.apply(this, args)
      }
      gl.deleteBuffer = function (...args) {
        freed++
        live--
        return removed.apply(this, args)
      }
      gl.bufferData = function (...args) {
        const array = args[1]
        if (typeof array === 'object' && array) {
          counts[seen.has(array) ? 'repeat' : (known.get(array) ?? 'unmatched')]++
          seen.add(array)
        }
        return upload.apply(this, args)
      }
      const stage = new Stage(document.querySelector('canvas'), world)
      for (const [id, { obj }] of stage.objects)
        obj.traverse((m) => {
          if (!m.geometry) return
          for (const attr of [...Object.values(m.geometry.attributes), m.geometry.index])
            if (attr)
              known.set(attr.array, id.startsWith('tile:') ? 'tile' : obj.userData.tree ? 'tree' : 'other')
        })
      const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())))
      const samples = []
      const snapshot = (label) =>
        samples.push({
          label,
          live,
          allocated,
          freed,
          ...counts,
          geometries: stage.render.info.memory.geometries,
          retiring: stage.assembly.retiring.size,
        })
      await frame()
      snapshot('initial')
      for (let sweep = 1; sweep <= 3; sweep++) {
        for (let i = 0; i < 24; i++) {
          Object.assign(stage.view, {
            yaw: (i * Math.PI) / 6,
            tilt: i < 12 ? 0.2 : 0.8,
            distance: i < 12 ? 18 : 38,
          })
          Object.assign(world.camera, stage.view)
          await frame()
        }
        snapshot('sweep ' + sweep)
      }
      for (let i = 1; i <= 12; i++) {
        const a = make('Cottage', 3.3, 1.7, { seed: 25, profile: 'Hip', angle: 25 })
        world.items.push(a)
        stage.sync()
        await frame()
        const replacement = { ...a, chimney: false }
        world.items[world.items.length - 1] = replacement
        stage.sync()
        await frame()
        world.items.pop()
        stage.sync()
        await new Promise((r) => setTimeout(r, 240))
        await frame()
        snapshot('cycle ' + i)
      }
      return samples
    },
    JSON.parse(readFileSync('docs/lighting/briar-glen.json', 'utf8')),
  )
  console.table(results)
  assert.deepEqual(errors, [])
  assert.equal(results[3].allocated, results[2].allocated)
  assert.equal(results.at(-1).retiring, 0)
  assert.equal(results.at(-1).live, results[4].live)
} finally {
  await browser.close()
  await server.close()
}
