// Capture each blank site, then place a cottage with the same pointer gesture.
import { chromium } from 'playwright'
import { preview } from 'vite'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const output = process.env.ART_DIR ?? 'docs/workshop/sites'
mkdirSync(output, { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({ channel: 'chromium', args: ['--enable-gpu'] })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  const problems = []
  page.on('pageerror', (e) => problems.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') {
      console.error(m.text().slice(0, 470))
      problems.push(m.text().slice(0, 280))
    }
  })
  const click = (name) => page.getByRole('button', { name, exact: true }).first().click()
  const shot = async (name) => {
    await page.mouse.move(0, 0)
    await page.waitForTimeout(1100)
    await page.screenshot({ path: output + '/' + name + '.jpg', quality: 92 })
  }
  page.setDefaultTimeout(9500)
  await page.goto(server.resolvedUrls.local[0])
  for (const name of [
    'Open Meadow',
    'Woodland',
    'Snowy Forest',
    'Castle Grounds',
    'Hillside',
    'Village Outskirts',
    'Lakeside',
    'Autumn Grove',
  ]) {
    await click('Worlds')
    await page.getByLabel('Landscape', { exact: true }).selectOption(name)
    await click(name === 'Open Meadow' ? 'New meadow' : 'Create world')
    console.log(name)
    const key = name.toLowerCase().replaceAll(' ', '-')
    await shot(key)
    await click('Cottage')
    await page.mouse.click(633, 463)
    await click('Deselect')
    await shot(key + '-built')
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await click('Worlds')
  await shot('portrait')
  assert.deepEqual(problems, [])
} finally {
  await browser.close()
  await server.close()
}
