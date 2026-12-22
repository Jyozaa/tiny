// Capture the shipping UI and its Web Audio mix at normal speed. Run after
// npm run build with Chromium installed and ffmpeg on PATH.
import { chromium } from 'playwright'
import { preview } from 'vite'
import { mkdtempSync, writeFileSync, rmSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const b = await chromium.launch({ channel: 'chromium', args: ['--enable-gpu'] })
const dir = mkdtempSync(join(tmpdir(), 'briar-film-'))
const size = { width: 1280, height: 800 }
const p = await b.newPage({ viewport: size, recordVideo: { dir, size } })
p.setDefaultTimeout(6000)
p.on('pageerror', console.error)
await p.addInitScript(() => {
  const orig = AudioNode.prototype.connect
  AudioNode.prototype.connect = function (...args) {
    if (args[0] === this.context.destination && !window.cap) {
      const dst = this.context.createMediaStreamDestination()
      orig.call(this, dst)
      window.cap = new MediaRecorder(dst.stream)
      window.audioData = []
      window.cap.ondataavailable = (e) => window.audioData.push(e.data)
      window.cap.start(250)
      window.audioStart = performance.now() / 1000
    }
    return orig.apply(this, args)
  }
})
const m = p.mouse,
  wait = (t) => p.waitForTimeout(t)
const click = async (name) => {
  console.log(name)
  await p.getByRole('button', { name, exact: true }).first().click()
  await wait(225)
}
async function drag(x, y, u, v, n = 20, button = 'left') {
  await m.move(x, y)
  await m.down({ button })
  await m.move(u, v, { steps: n })
  await m.up({ button })
  await wait(265)
}
async function adjust(key, dx, dy) {
  const { x, y, width, height } = await p.locator('[data-grip="' + key + '"]').boundingBox()
  await drag(x + width * 0.5, y + height * 0.5, x + width * 0.5 + dx, y + height * 0.5 + dy)
}
const esc = () => p.keyboard.press('Escape')
async function joineryTour() {
  const load = async (name) => {
    await click('Worlds')
    const [dialog] = await Promise.all([p.waitForEvent('filechooser'), click('Import')])
    await dialog.setFiles('docs/joinery/worlds/' + name + '.json')
    await m.move(30, 270)
    await wait(1250)
  }
  const photo = async (name) => {
    const output = process.env.ART_DIR ?? 'docs/joinery'
    mkdirSync(output, { recursive: true })
    await p.screenshot({ path: join(output, name + '.jpg'), quality: 94 })
  }
  await load('seam')
  await drag(540, 340, 374, 405, 27)
  await click('Deselect')
  await wait(750)
  await m.move(374, 405)
  await m.down()
  await m.move(533, 345, { steps: 37 })
  await wait(790)
  await photo('ridge')
  await m.up()
  await click('Roof controls')
  await adjust('pitch', 0, -44)
  await wait(685)
  await photo('shared')
  await click('Deselect')
  await wait(690)
  await load('corner')
  await drag(490, 325, 368, 257, 29, 'right')
  await wait(1020)
  await click('Worlds')
  await click('New meadow')
  await click('Cottage')
  await m.move(640, 425)
  await wait(640)
  await m.click(640, 425)
  await wait(530)
  await photo('tools')
  await click('Move or place windows')
  await drag(558, 395, 572, 382, 20)
  await wait(580)
  await click('Done')
  await click('Carve wall')
  await drag(617, 423, 662, 409, 33)
  await wait(590)
  await click('Details')
  await p.getByLabel('Recessed gate').check()
  await wait(950)
  await click('Details')
  await click('Paint building')
  await click('roof')
  const box = await p.getByLabel('Colour wheel').boundingBox()
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2
  await drag(x + 31, y - 48, x - 33, y + 19, 36)
  await wait(850)
  await photo('paint')
  await click('Close')
  await click('Deselect')
  await m.move(0, 0)
  await wait(820)
  await load('crowns')
  await drag(400, 360, 469, 353, 17, 'right')
  await wait(710)
  await load('dunes')
  await click('Daylight')
  await click('Golden hour')
  await click('Close')
  await m.move(0, 0)
  await wait(2350)
}
async function cottageTour() {
  await click('Cottage')
  for (const name of ['Rose house', 'Mill house', 'Orchard cottage']) {
    await click(name)
    await m.move(640, 425)
    await wait(1050)
  }
  await m.click(640, 425)
  await wait(510)
  await click('Deselect')
  await p.keyboard.down('Alt')
  await m.click(558, 395)
  await p.keyboard.up('Alt')
  await wait(520)
  await p.getByLabel('Style', { exact: true }).selectOption('Cross')
  const size = async (key, dx, dy) => {
    const box = await p.locator('[data-size="' + key + '"]').boundingBox()
    const x = box.x + box.width / 2,
      y = box.y + box.height / 2
    await drag(x, y, x + dx, y + dy, 27)
  }
  await size('width', 9, 0)
  await size('height', 0, -8)
  await drag(558, 395, 570, 388, 24)
  await click('Done')
  await click('Deselect')
  await p.keyboard.down('Alt')
  await m.click(617, 423)
  await p.keyboard.up('Alt')
  await wait(430)
  await size('height', 0, -6)
  await drag(617, 423, 624, 424, 18)
  await click('Done')
  await adjust('w', 67, 0)
  await click('Roof controls')
  await adjust('pitch', 0, -26)
  await click('Extend')
  await m.move(869, 442, { steps: 22 })
  await m.click(869, 442)
  await wait(560)
  await click('Deselect')
  await click('Dirt')
  await drag(636, 454, 571, 637, 44)
  await esc()
  await click('Undo')
  await click('Redo')
  await drag(420, 380, 366, 348, 37, 'right')
  await m.move(735, 435)
  await m.wheel(0, -135)
  await wait(530)
  await m.wheel(0, -126)
  await m.move(0, 0)
  await wait(1250)
  await click('Worlds')
  const [file] = await Promise.all([p.waitForEvent('download'), click('Export')])
  const worlds = join(process.env.ART_DIR ?? 'docs/construction', 'worlds')
  mkdirSync(worlds, { recursive: true })
  await file.saveAs(join(worlds, 'joinery.json'))
  await click('Close')
  await click('Focus')
  await click('Start')
  await m.move(0, 0)
  await wait(8400)
}
async function workshopTour() {
  await click('Worlds')
  await click('New meadow')
  await drag(450, 340, 483, 412, 22, 'right')
  await wait(430)
  await click('Cottage')
  await drag(449, 418, 664, 545, 27)
  await adjust('w', 42, 0)
  await adjust('d', -5, 30)
  await adjust('h', 0, -69)
  await adjust('angle', 25, -10)
  await click('Roof controls')
  await adjust('pitch', 0, -38)
  await adjust('curve', 0, 12)
  await click('Extend')
  await m.move(731, 477)
  await drag(734, 481, 850, 465, 20)
  await click('Delete')
  await wait(260)
  await click('Undo')
  await click('Redo')
  await click('Undo')
  await click('Raise')
  await drag(314, 416, 425, 400, 17)
  await esc()
  await click('Tower')
  await m.click(448, 416)
  await esc()
  await click('Daylight')
  await click('Golden hour')
  await click('Close')
  await drag(654, 411, 562, 369, 21, 'right')
  await click('Focus')
  await click('Start')
  await m.move(0, 0)
  await wait(17400)
  await click('Build')
  await click('Worlds')
  await click('New meadow')
  await click('Dirt')
  await drag(633, 377, 656, 628, 24)
  await esc()
  await click('Cottage')
  await drag(525, 446, 754, 499, 21)
  await click('Details')
  await p.getByLabel('Archway').check()
  await wait(340)
  await p.getByLabel('Roof', { exact: true }).first().selectOption('Hip')
  await p.getByLabel('Chimney').uncheck()
  await click('Deselect')
  await click('Fence')
  await click('Wall')
  await drag(277, 507, 550, 483)
  await esc()
  await click('Fence')
  await click('Wall')
  await drag(741, 451, 997, 443)
  await esc()
  await drag(633, 331, 610, 313, 24, 'right')
  await m.move(0, 0)
  await wait(1850)
  if (process.argv.includes('--workshop') || process.env.ART_DIR === 'docs/workshop') {
    await click('Worlds')
    await p.getByLabel('Landscape').selectOption('Snowy Forest')
    await click('Create world')
    await click('Cottage')
    await m.click(470, 475)
    await click('Deselect')
    await wait(550)
    await p.keyboard.down('Alt')
    await m.click(454, 448)
    await p.keyboard.up('Alt')
    await p.getByLabel('Opening', { exact: true }).selectOption('Window')
    await p.getByLabel('Style', { exact: true }).selectOption('Cross')
    await wait(580)
    await p.getByLabel('Opening width', { exact: true }).press('ArrowLeft')
    await click('Done')
    await click('Tower')
    await m.click(795, 470)
    await wait(550)
    await p.keyboard.down('Control')
    await m.click(470, 431)
    await p.keyboard.up('Control')
    await p.keyboard.press('r')
    await wait(700)
    await click('Duplicate')
    await m.move(307, 570, { steps: 22 })
    await m.click(307, 570)
    await wait(780)
    await click('Undo')
    await click('Worlds')
    await p.getByLabel('Landscape').selectOption('Autumn Grove')
    await click('Create world')
    await click('Pond')
    await m.click(640, 499)
    await esc()
    await click('Dirt')
    await p.getByLabel('Crossing').selectOption('Bridge')
    await drag(351, 499, 930, 499, 34)
    await click('Deselect')
    await m.move(0, 0)
    await wait(2200)
  }
}
try {
  await p.goto(server.resolvedUrls.local[0])
  if (process.argv.includes('--joins')) await joineryTour()
  else if (process.argv.includes('--cottage')) await cottageTour()
  else await workshopTour()
  const { data, offset } = await p.evaluate(async () => {
    await new Promise((resolve) => {
      window.cap.onstop = resolve
      window.cap.stop()
    })
    return {
      data: Array.from(new Uint8Array(await new Blob(window.audioData).arrayBuffer())),
      offset: window.audioStart,
    }
  })
  writeFileSync(join(dir, 'sound.webm'), Buffer.from(data))
  await p.close()
  await p.video().saveAs(join(dir, 'tour.webm'))
  const output = process.env.ART_DIR ?? 'docs/construction'
  mkdirSync(output, { recursive: true })
  execFileSync('ffmpeg', [
    '-loglevel',
    'error',
    '-y',
    '-i',
    join(dir, 'tour.webm'),
    '-itsoffset',
    String(offset),
    '-i',
    join(dir, 'sound.webm'),
    '-map',
    '0:v',
    '-map',
    '1:a',
    '-c:v',
    'libx264',
    '-threads',
    '4',
    '-crf',
    '23',
    '-preset',
    'fast',
    '-pix_fmt',
    'yuv420p',
    '-c:a',
    'aac',
    '-b:a',
    '96k',
    '-movflags',
    '+faststart',
    join(output, 'build.mp4'),
  ])
} finally {
  await b.close()
  await server.close()
  rmSync(dir, { recursive: true, force: true })
}
