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
try {
  await p.goto(server.resolvedUrls.local[0])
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
