// Build the same plot using each choice, including the mixed first click.
// The files are ordinary player exports, rendered with construction.mjs.
import { chromium } from 'playwright'
import { preview } from 'vite'
import { mkdirSync, readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const dir = process.env.ART_DIR ?? 'docs/cottage/study'
mkdirSync(dir + '/worlds', { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ channel: 'chromium', args: ['--enable-gpu'] })
try {
  const errors = []
  for (const [key, style, profile] of [
    ['orchard', 'Mix cottage styles', 'Gable'],
    ['rose', 'Rose house', 'Hip'],
    ['slate', 'Slate lodge', 'Gable'],
    ['mill', 'Mill house', 'Offset'],
    ['hazel', 'Hazel cottage', 'Hip'],
    ['clay', 'Clay cottage', 'Gable'],
  ]) {
    const p = await browser.newPage({ viewport: { width: 1280, height: 800 } })
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    const click = (name) => p.getByRole('button', { name, exact: true }).first().click()
    p.setDefaultTimeout(8000)
    await p.goto(server.resolvedUrls.local[0])
    await click('Cottage')
    if (key !== 'orchard') await click(style)
    if (key === 'rose') {
      await p.setViewportSize({ width: 390, height: 844 })
      await p.screenshot({ path: dir + '/mobile.jpg', quality: 93 })
      await p.setViewportSize({ width: 1280, height: 800 })
    }
    await p.mouse.move(640, 425)
    await p.waitForTimeout(660)
    if (key === 'orchard' || key === 'mill')
      await p.screenshot({ path: dir + '/' + key + '-preview.jpg', quality: 93 })
    await p.mouse.click(640, 425)
    await click('Deselect')
    await p.waitForTimeout(720)
    await click('Worlds')
    const [file] = await Promise.all([p.waitForEvent('download'), click('Export')])
    const path = dir + '/worlds/' + key + '.json'
    await file.saveAs(path)
    const home = JSON.parse(readFileSync(path, 'utf8')).items.filter((a) => a.kind === 'Cottage')
    assert.equal(home.length, 1)
    assert.equal(home[0].profile, profile)
    console.log(key, home[0].profile, home[0].wall, home[0].finish)
    await p.close()
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
