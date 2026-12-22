// Use a disposable browser profile and the shipping import/export controls.
// Requires Node 22.13+ for partialDeepStrictEqual and a production build.
import assert from 'node:assert/strict'
import { globSync, readFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { preview } from 'vite'

const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ channel: 'chromium', args: ['--enable-gpu'] })
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' })
  p.setDefaultTimeout(12000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error' || /GL_INVALID/.test(m.text())) errors.push(m.text())
  })
  const click = (name) => p.getByRole('button', { name, exact: true }).first().click()
  await p.goto(server.resolvedUrls.local[0])
  const files = globSync('docs/**/*.json').sort()
  assert.ok(files.length)
  for (const path of files) {
    const original = JSON.parse(readFileSync(path, 'utf8'))
    await click('Worlds')
    const [input] = await Promise.all([p.waitForEvent('filechooser'), click('Import')])
    await input.setFiles(path)
    await p.locator('aside').waitFor({ state: 'hidden' })
    await p.reload()
    await click('Worlds')
    const [download] = await Promise.all([p.waitForEvent('download'), click('Export')])
    const copy = JSON.parse(readFileSync(await download.path(), 'utf8'))
    assert.notEqual(copy.id, original.id, path)
    assert.equal(copy.items.length, original.items.length, path)
    // Import assigns a world ID and can supply defaults for older saves.
    // The running day cycle and camera can advance between frames.
    for (const key of ['version', 'name', 'environment', 'seed', 'items']) {
      if (key in original) assert.partialDeepStrictEqual(copy[key], original[key], path + ' ' + key)
    }
    await click('Close')
    console.log(path, copy.items.length)
  }
  assert.deepEqual(errors, [])
  console.log(files.length, 'worlds passed')
} finally {
  await browser.close()
  await server.close()
}
