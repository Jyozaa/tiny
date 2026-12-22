// Run after npm run build. Use --construct to rebuild the fixtures with
// pointer gestures. Otherwise just render the checked-in saves. To compare
// revisions, pass the URL of a separately served old dist as --before=URL.
import { chromium } from 'playwright'
import { preview } from 'vite'
import { mkdirSync, readFileSync } from 'node:fs'
import { PerspectiveCamera, Vector3 } from 'three'
import assert from 'node:assert/strict'
const root = process.env.ART_DIR ?? 'docs/construction',
  worlds = root + '/worlds'
const before = process.argv.find((x) => x.startsWith('--before='))?.slice(9)
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const url = server.resolvedUrls.local[0]
const browser = await chromium.launch({ channel: 'chromium', args: ['--enable-gpu'] })
const viewport = { width: 1280, height: 800 }
const problems = []
async function open(address, reducedMotion = 'no-preference') {
  const p = await browser.newPage({ viewport, reducedMotion })
  p.setDefaultTimeout(9000)
  p.on('pageerror', (e) => problems.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error' || /GL_INVALID/.test(m.text())) problems.push(m.text())
  })
  await p.goto(address)
  await p.getByRole('button', { name: 'Focus' }).waitFor()
  return p
}
const scenarios = {
  cottage: async ({ house, click, at, done, stroke, plant }) => {
    await house(-3.6, -2.3, 1.1, 1.8, { h: 3.9 }, true)
    await click('Extend')
    await at(4.1, 0.4)
    await done()
    await stroke('Dirt', [-1.25, 1.8], [-1.32, 3], [-0.45, 4.8], [-0.6, 6.5])
    await stroke('Fence', [-6, -1], [-5.9, 2], [-3, 3.6])
    await plant('Blossom', 4.85, -2.45)
    await plant('Tree', -5.9, -2.7)
    await stroke('Flowers', [0.2, 2.3], [3, 2.35])
  },
  wings: async ({ house, click, at, done, stroke }) => {
    await house(-2.4, -2.1, 2.4, 1.8, { h: 4.05 }, true)
    await click('Extend')
    await at(5.5, 0.5)
    await done()
    await at(0, 0)
    await click('Extend')
    await at(-4.65, -1)
    await done()
    await stroke('Dirt', [0, 1.5], [0, 3], [-0.65, 6])
  },
  bower: async ({ house, stroke }) => {
    await house(-2.2, -3.3, 2.2, -0.2, { lift: 1.04, h: 2.6 })
    await stroke('Dirt', [0, -0.1], [0, 2.4], [0.9, 6])
    await stroke('Wall', [-5.5, 1.6], [-3.3, 2.9], [-0.2, 3.9], [3.4, 3.3], [5.6, 1.4], { h: 2.24 })
  },
  ford: async ({ stroke }) => {
    await stroke('Pond', [0, -3], [0, 3])
    await stroke('Dirt', [-7, 2], [-5, 0.8], [-3.55, 0.25])
    await stroke('Dirt', [3.55, -0.17], [5, 0.1], [7, 2])
    await stroke('Dirt', [-3.55, 0.25], [0, -0.12], [3.55, -0.17], { connection: 'Bridge' })
  },
  lane: async ({ house, stroke, plant }) => {
    await house(-5.6, -3.7, -1.2, -0.25, { angle: 11 }, false, 'Rose house')
    await house(0.2, -4.75, 5.3, -0.91, { angle: -14 }, false, 'Mill house')
    await house(-5.5, 2.1, -2.2, 5.4, { angle: 32 }, false, 'Clay cottage')
    await stroke('Dirt', [-3.03, -0.25], [-1.7, 1.04], [0.05, 3.8], [2, 6.1])
    await stroke('Dirt', [2.25, -0.6], [1.85, 0.44], [-0.57, 2.7])
    await stroke('Fence', [2.9, 4.35], [4.8, 3.63], [6.2, 1.2])
    await plant('Blossom', 5.77, 2.76)
    await plant('Tree', -6.37, 0.27)
    await stroke('Flowers', [2.9, 3.64], [4.1, 2.87])
  },
  portico: async ({ house, stroke }) => {
    await house(
      -2.62,
      -1.82,
      2.62,
      1.82,
      { wear: 0.82, carve: 'Front', cutWidth: 1.96, cutHeight: 2.13, recess: true, cutDepth: 0.84 },
      false,
      'Orchard cottage',
    )
    await stroke('Dirt', [0, 1.72], [0.23, 3.02], [1.43, 4.8], [3.38, 5.51])
  },
  corner: async ({ click, at, done, turn }) => {
    await click('Cottage')
    await click('Orchard cottage')
    await at(0, 1.8)
    await done()
    await click('Cottage')
    await turn()
    await at(0, -1.95)
    await done()
  },
  crowns: async ({ tower, stroke }) => {
    await tower(-5.83, 0, {}, 'Watchtower')
    await tower(-1.8, -1.6, {}, 'Belfry')
    await tower(2.18, -1, {}, 'Spire')
    await tower(6.1, 0.57, {}, 'Battlement')
    await stroke('Wall', [-6, 0], [-1.8, -1.6], [2, -1], [6, 0.6], { h: 1.43 })
  },
  dunes: async ({ tower, house, stroke }) => {
    await tower(-3.72, -1.6, {}, 'Belfry')
    await house(
      -2.67,
      -2,
      2.85,
      1.48,
      { h: 3.99, pitch: 1.78, wear: 0.82, carve: 'Front', cutWidth: 1.9, chimney: false },
      false,
      'Rose house',
    )
    await tower(3.87, -1.2, {}, 'Battlement')
    await stroke('Dirt', [0, -4], [0, 2], [0.53, 4], [2.51, 5.36], [4.53, 7.21])
  },
  valley: async ({ house, stroke }) => {
    await house(
      -4,
      -3.4,
      4,
      0.5,
      { angle: 90, w: 3.9, d: 8, h: 3.4, pitch: 2.15 },
      false,
      'Orchard cottage',
    )
    await house(-1.84, 0.41, 1.84, 4.54, { pitch: 2.31 }, false, 'Clay cottage')
    await stroke('Dirt', [0, 4.5], [0.5, 6.1], [1.8, 7.3])
  },
  arcade: async ({ house, stroke }) => {
    await house(
      -3.47,
      -2,
      3.47,
      1.9,
      { h: 4.15, pitch: 2.64, carve: 'Front', cutWidth: 2.14, cutHeight: 2.57, cutOffset: -0.21 },
      false,
      'Orchard cottage',
    )
    await stroke('Stone', [-0.45, -5.3], [-0.45, 2.3], [0.14, 4], [2.3, 6.4])
  },
  seam: async ({ house }) => {
    await house(-2.1, -4, 2.1, 0, { w: 4.2, pitch: 2.5 }, false, 'Orchard cottage')
    await house(-2.1, 0, 2.1, 4, { w: 4.2, pitch: 2.5 }, false, 'Orchard cottage')
  },
  limits: async ({ house }) => {
    await house(-7, -2, -5, 2, { w: 1.8, d: 1.8, pitch: 6, profile: 'Offset', curve: 0.5, eaves: 0.08 })
    await house(-3, -1, 3, 2, { w: 6.8, d: 1.8, pitch: 0.45, profile: 'Hip', eaves: 0.8 })
    await house(5, -1, 7, 2, { w: 1.8, d: 3.46, h: 1.9, pitch: 3.6, curve: -0.32 })
  },
  terraces: async ({ house, stroke }) => {
    await house(-6.6, -4.4, -2.5, -1.7, { angle: 8, h: 3.32 })
    await house(-1.8, -3.8, 2.2, -0.1, { profile: 'Offset', h: 3.85 })
    await house(3, -2, 6.7, 0.6, { profile: 'Hip', angle: -14 })
    await house(-5.7, 0.9, -2.5, 3.6, { angle: 16, finish: 'Lime' })
    await stroke('Stone', [-4, -1.5], [0, 1.5], [4.5, 2.1])
    await stroke('Dirt', [0, 1.4], [0.9, 5.1], [1.8, 6])
  },
  hillside: async ({ house, stroke, plant }) => {
    await stroke('Raise', [-4, -2.9], [2.9, -2.2])
    await house(-2.7, -2.2, 2.7, 1.4, { profile: 'Offset', pitch: 2.55 })
    await stroke('Raise', [2.8, -1.1], [4.7, -1.3])
    await stroke('Wall', [3.2, 1.4], [5, 1.1], [6, -1.7])
    await stroke('Stone', [0, 1.5], [0, 4.6], [1.8, 6])
    await plant('Tree', -5.3, -2)
    await stroke('Flowers', [-5, 1.2], [-2, 2.7])
  },
  gatehouse: async ({ house, stroke, tower }) => {
    await stroke('Stone', [0, -6], [0, 3], [0.44, 6.3])
    await house(-2.45, -1.3, 2.45, 1.3, {
      passage: true,
      profile: 'Hip',
      finish: 'Masonry',
      chimney: false,
    })
    for (const s of [-1, 1]) {
      await stroke('Wall', [s * 2, 0], [s * 6, 0], [s * 7, -2], { h: 2.55 })
      await tower(s * 5.65, -0.37, { h: 4.2, pitch: 2 })
    }
  },
  court: async ({ house, stroke, plant }) => {
    await house(-6, -5, 1, -2, { angle: 0, h: 4.05 })
    await house(0.4, -5, 5.7, -2, { profile: 'Hip', finish: 'Lime' })
    await house(-6, -2.4, -3, 3.8, { h: 3.9 })
    await house(3, -2.4, 5.7, 3.8, { profile: 'Offset', angle: 180 })
    await stroke('Stone', [0.27, -2], [0, 3], [0, 6])
    await stroke('Wall', [-4, 3.35], [4, 3.35], { h: 2.6 })
    await plant('Blossom', 1.82, 0.1)
    await stroke('Flowers', [-2.1, -0.4], [-2, 2.6])
  },
  village: async ({ house, tower, stroke, plant }) => {
    await house(-6, -5, -1, -1.7, { h: 4, angle: 6 })
    await house(-1.5, -5, 2, -2, { profile: 'Offset' })
    await tower(2.1, -4, { h: 6.05 })
    await house(3.35, -3.8, 7.4, 0.1, { profile: 'Hip', h: 3.73 })
    await house(-8, 0.65, -4, 4.4, { angle: 16, h: 2.38, profile: 'Gable' })
    await house(3, 2.8, 6.8, 5.8, { angle: -17, finish: 'Lime', profile: 'Offset', chimney: false })
    await stroke('Dirt', [-3, -1], [-2, 0.4], [0.5, 1.4], [0.05, 6.45])
    await stroke('Dirt', [0.6, 1.4], [5.9, 1.4])
    await stroke('Fence', [-3.8, 3], [-2.6, 4.6], [-1.4, 4.9])
    await plant('Blossom', -1.85, 2.9)
    await plant('Tree', 7.7, 2.4)
    await stroke('Flowers', [-3, 3], [-2, 4])
  },
  towers: async ({ house, tower, stroke }) => {
    await house(-4.5, -3, 3.6, 0.46, { h: 4.5, finish: 'Masonry', chimney: false })
    await house(-0.4, -1, 2.85, 3.25, { h: 3.83, profile: 'Offset' })
    await tower(-3.9, -0.1, { h: 5.85 })
    await tower(3.3, 0.49, { h: 5.3, profile: 'Parapet' })
    await tower(1.57, -3, { h: 6.6 })
    await stroke('Wall', [-4.65, 0.3], [-5.6, 3.3], [-5, 4.5], [-3.4, 4.5])
    await stroke('Dirt', [1.1, 3.1], [1.28, 6.2])
  },
  town: async ({ house, tower, stroke }) => {
    for (let row = 0; row < 5; row++)
      for (let col = 0; col < 6; col++) {
        const n = 6 * row + col,
          x = (col - 2.5) * 5.35 + 0.42 * Math.cos(row * 5),
          z = (row - 2) * 4.3 - 1.2
        if ([1, 5, 15, 24, 29].includes(n)) await tower(x, z)
        else {
          const w = 1.55 + 0.54 * Math.sin(n * 4.1),
            d = 1.44 + 0.33 * Math.sin(n * 2.1)
          await house(x - w, z - d, x + w, z + d, { angle: Math.round(13 * Math.cos(n * 2.4)) })
        }
      }
    await stroke('Dirt', [0, -10], [0, 9.8])
  },
}
async function construct(name) {
  const p = await open(url),
    m = p.mouse
  const click = (s) => p.getByRole('button', { name: s, exact: true }).first().click()
  const drag = async (a, b, button = 'left', steps = 10) => {
    await m.move(...a)
    await m.down({ button })
    await m.move(...b, { steps })
    await m.up({ button })
  }
  await click('Worlds')
  const hill = name === 'hillside' || name === 'terraces'
  if (name === 'dunes') await p.getByLabel('Landscape').selectOption('Sand Hills')
  if (hill) await p.getByLabel('Landscape').selectOption('Hillside')
  await click(hill || name === 'dunes' ? 'Create world' : 'New meadow')
  const dist = name === 'town' ? 49 : 32
  const tilt = 1.12
  await drag(
    [375, 220],
    [375 + (hill ? -0.51 : 0.25) / 0.0054, 220 + (tilt - (hill ? 0.39 : 0.37)) / 0.0044],
    'right',
  )
  if (dist > 32) {
    await m.wheel(0, 140)
    await p.waitForTimeout(150)
    await m.wheel(0, 140)
  }
  await p.waitForTimeout(770)
  const cam = new PerspectiveCamera(29, 1.6, 0.08, 170)
  cam.position.set(0, 2.12 + dist * Math.sin(tilt), dist * Math.cos(tilt))
  cam.lookAt(0, 2.12, 0)
  cam.updateMatrixWorld()
  function point(x, z) {
    const q = new Vector3(x, 0, z).project(cam)
    return [(1 + q.x) * 640, (1 - q.y) * 400]
  }
  const at = (x, z) => m.click(...point(x, z))
  const done = () => p.keyboard.press('Escape')
  async function edit(settings = {}, stay = false) {
    if (Object.keys(settings).length) {
      await click('Details')
      for (const [key, v] of Object.entries(settings)) {
        const control = p.locator('[data-prop="' + key + '"]')
        if (typeof v === 'string') await control.selectOption(v)
        else if (typeof v === 'boolean') await control.setChecked(v)
        else
          await control.evaluate((node, value) => {
            node.value = String(value)
            for (const event of ['input', 'change']) node.dispatchEvent(new Event(event, { bubbles: true }))
          }, v)
      }
      await click('Details')
    }
    if (!stay) await done()
  }
  const house = async (x, z, u, v, settings, stay, preset) => {
    await click('Cottage')
    if (preset) await click(preset)
    await drag(point(x, z), point(u, v))
    await edit(settings, stay)
  }
  const tower = async (x, z, settings, style) => {
    await click('Tower')
    if (style) await p.getByLabel('Tower style').selectOption(style)
    await at(x, z)
    await edit(settings)
  }
  const plant = async (kind, x, z) => {
    await click('Tree')
    if (kind !== 'Tree') await click(kind)
    await at(x, z)
    await done()
  }
  async function stroke(kind, ...path) {
    const settings = Array.isArray(path.at(-1)) ? {} : path.pop()
    const base = { Stone: 'Dirt', Wall: 'Fence', Flowers: 'Tree' }[kind] ?? kind
    await click(base)
    if (kind !== base) await click(kind)
    if (settings.connection) {
      await p.getByLabel('Crossing', { exact: true }).selectOption(settings.connection)
      delete settings.connection
    }
    await m.move(...point(...path[0]))
    await m.down()
    for (const v of path.slice(1)) await m.move(...point(...v), { steps: 14 })
    await m.up()
    await edit(settings)
  }
  try {
    await scenarios[name]({
      house,
      tower,
      stroke,
      plant,
      done,
      at,
      click,
      turn: () => p.keyboard.press('q'),
    })
    const [yaw, target, zoom, hour] = {
      cottage: [0.43, 0.29, -1, 'Afternoon'],
      wings: [0.39, 0.33, -1, 'Afternoon'],
      bower: [-0.32, 0.34, -1, 'Morning'],
      ford: [0.46, 0.5, -1, 'Afternoon'],
      lane: [0.42, 0.32, -1, 'Afternoon'],
      portico: [0.44, 0.29, -1, 'Afternoon'],
      corner: [0.69, 0.63, -1, 'Afternoon'],
      crowns: [0.26, 0.31, 0, 'Afternoon'],
      dunes: [0.46, 0.29, 0, 'Afternoon'],
      seam: [0.87, 0.48, -1, 'Afternoon'],
      valley: [0.78, 0.64, 0, 'Afternoon'],
      arcade: [0.17, 0.21, -1, 'Afternoon'],
      limits: [0.14, 0.38, 0, 'Afternoon'],
      terraces: [-0.34, 0.46, 0, 'Morning'],
      hillside: [-0.39, 0.31, -1, 'Morning'],
      gatehouse: [0.22, 0.27, -1, 'Golden hour'],
      court: [-0.46, 0.69, 0, 'Midday'],
      village: [0.36, 0.42, 0, 'Golden hour'],
      towers: [0.54, 0.51, 0, 'Afternoon'],
      town: [0.28, 0.68, 0, 'Midday'],
    }[name]
    await drag([620, 410], [620 - yaw / 0.0054, 410 + (target - tilt) / 0.0044], 'right')
    for (let i = 0; i < -zoom; i++) {
      await m.wheel(0, -126)
      await p.waitForTimeout(180)
    }
    await click('Daylight')
    await click(hour)
    await click('Close')
    await click('Worlds')
    await p.getByLabel('World name').fill(name)
    await p.keyboard.press('Tab')
    const [download] = await Promise.all([p.waitForEvent('download'), click('Export')])
    await download.saveAs(worlds + '/' + name + '.json')
    const world = JSON.parse(readFileSync(worlds + '/' + name + '.json', 'utf8'))
    const count = world.items.filter((a) => a.kind === 'Cottage' || a.kind === 'Tower').length
    console.log(name, count, world.camera)
    if (name === 'wings') assert.equal(world.items.filter((a) => a.support).length, 2)
    if (name === 'ford') assert.equal(world.items.filter((a) => a.connection === 'Bridge').length, 1)
    assert.equal(
      count,
      {
        cottage: 2,
        wings: 3,
        bower: 1,
        ford: 0,
        lane: 3,
        limits: 3,
        portico: 1,
        corner: 2,
        crowns: 4,
        dunes: 3,
        seam: 2,
        valley: 2,
        arcade: 1,
        terraces: 4,
        hillside: 1,
        gatehouse: 3,
        court: 4,
        village: 6,
        towers: 5,
        town: 30,
      }[name],
    )
  } catch (error) {
    await p.screenshot({ path: 'test-results/failed-' + name + '.jpg' })
    throw error
  } finally {
    await p.close()
  }
}
async function capture(name, address, folder) {
  const p = await open(address, 'reduce')
  const click = (s) => p.getByRole('button', { name: s, exact: true }).first().click()
  await click('Worlds')
  const [chooser] = await Promise.all([p.waitForEvent('filechooser'), click('Import')])
  const key = name.split('-')[0]
  const file =
    key === 'meadow'
      ? 'docs/lighting/briar-glen.json'
      : key === 'benchmark'
        ? 'docs/art/worlds/benchmark.json'
        : (process.argv.includes('--art') ? 'docs/construction/worlds' : worlds) + '/' + key + '.json'
  const world = JSON.parse(readFileSync(file, 'utf8'))
  if (name.endsWith('-close')) world.camera.distance *= key === 'town' ? 0.46 : 0.62
  const study = {
    lantern: [21, 0.4, 0.28, 30],
    morning: [7, -0.64, 0.19, 21],
    noon: [12, 1.54, 0.73, 22],
    gold: [17, 3.39, 0.35, 23],
    sunset: [18, 0.73, 0.25, 23],
    twilight: [19, -1.54, 0.3, 22],
    night: [23, 0.27, 0.26, 21],
    detail: [14, 0.43, 0.17, 12],
    front: [14, 0.49, 0.34, 25.5],
    low: [15, 0.1, 0.14, 21],
  }[name.split('-')[1]]
  if (study) {
    const [hour, yaw, tilt, distance] = study
    world.hour = hour
    Object.assign(world.camera, { yaw, tilt, distance })
    if (name.endsWith('-front')) {
      const home = world.items.find((a) => a.kind === 'Cottage')
      // Frame every profile from the same point on its plot, including
      // the chimney of the taller stone lodge.
      Object.assign(world.camera, { x: home.x - 1.28, z: home.z - 2.36 })
    }
  }
  await chooser.setFiles({
    name: key + '.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(world)),
  })
  await p.locator('aside').waitFor({ state: 'hidden' })
  await p.mouse.move(0, 0)
  await p.waitForTimeout(1100)
  mkdirSync(root + '/' + folder, { recursive: true })
  await p.screenshot({ path: root + '/' + folder + '/' + name + '.jpg', quality: 93 })
  await p.close()
}
try {
  mkdirSync(worlds, { recursive: true })
  const selected = process.argv.slice(2).filter((v) => !v.startsWith('--'))
  const scenes = [
    ...Object.keys(scenarios).filter(
      (k) =>
        process.argv.includes('--construct') ||
        ![
          'wings',
          'bower',
          'ford',
          'terraces',
          'limits',
          'lane',
          'seam',
          'valley',
          'arcade',
          'portico',
          'corner',
          'crowns',
          'dunes',
        ].includes(k),
    ),
    'meadow',
  ]
  const art = ['benchmark', ...scenes]
    .flatMap((s) => [s, s + '-close'])
    .concat(['morning', 'noon', 'gold', 'twilight', 'night', 'low'].map((s) => 'benchmark-' + s))
  for (const name of selected.length ? selected : process.argv.includes('--art') ? art : scenes) {
    if (name !== 'meadow' && process.argv.includes('--construct')) await construct(name)

    if (before) await capture(name, before, 'before')
    if (!process.argv.includes('--baseline-only')) await capture(name, url, 'after')
  }
  assert.deepEqual(problems, [])
} finally {
  await browser.close()
  await server.close()
}
