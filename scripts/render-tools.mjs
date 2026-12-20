// Render the actual generators into a small independent transparent atlas.
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { writeFile } from 'node:fs/promises'
const server = await createServer({ server: { port: 5238, host: '127.0.0.1' } })
await server.listen()
const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  await page.goto(server.resolvedUrls.local[0])
  const data = await page.evaluate(async () => {
    const T = await import('/node_modules/three/build/three.module.js')
    const { make } = await import('/src/world.ts')
    const { Field } = await import('/src/field.ts')
    const { architecture } = await import('/src/architecture.ts')
    const { fence, vegetation, terrain } = await import('/src/garden.ts')
    const { range } = await import('/src/light.ts')
    range.value = 12
    const size = 156,
      out = document.createElement('canvas')
    out.width = size * 4
    out.height = size * 2
    const ctx = out.getContext('2d')
    const renderer = new T.WebGLRenderer({ alpha: true, antialias: true })
    renderer.setSize(2 * size, 2 * size)
    const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 100)
    camera.layers.enable(1)
    for (const [i, kind] of ['Cottage', 'Tower', 'Fence', 'Dirt', 'Raise', 'Tree', 'Pond'].entries()) {
      const scene = new T.Scene()
      const a = make(kind, 0, 0, { seed: 18781 })
      const patch = [3, 4, 6].includes(i)
      if (i === 2)
        a.points = [
          { x: -1.4, z: 0 },
          { x: 1.4, z: 0 },
        ]
      if (i === 3) {
        a.points = [
          { x: 0.35, z: -3 },
          { x: -0.45, z: -0.6 },
          { x: 0.38, z: 0.68 },
          { x: -0.17, z: 3 },
        ]
        a.w = 1.47
      }
      if (i === 4) a.w = 2.34
      if (i === 6) a.w = 2.06
      const field = new Field([a])
      const obj =
        i < 2
          ? architecture(a, field)
          : i === 2
            ? fence(a, field)
            : patch
              ? terrain(field, -2, -2, 4)
              : vegetation(a, field)
      if (patch)
        for (const m of obj.children) {
          const g = m.geometry,
            pos = g.attributes.position,
            index = g.index.array
          const kept = []
          for (let j = 0; j < index.length; j += 3)
            if (Math.hypot(pos.getX(index[j]), pos.getZ(index[j])) < 1.94)
              kept.push(index[j], index[j + 1], index[j + 2])
          g.setIndex(kept)
        }
      const sun = new T.DirectionalLight(0xffedd1, 2.56)
      sun.position.set(-3, 5, 4)
      scene.add(obj, sun, new T.HemisphereLight(0xfff7ef, 0xffd7ae, 1.95))
      const box = new T.Box3().setFromObject(obj),
        center = box.getCenter(new T.Vector3())
      if (patch) center.y = i === 4 ? 0.44 : 0.04
      camera.position.copy(center).add(new T.Vector3(i === 2 ? -5 : 4.5, patch ? 10 : 3, 10))
      camera.lookAt(center)
      camera.zoom = [0.288, 0.214, 0.627, 0.426, 0.424, 0.328, 0.42][i]
      camera.updateProjectionMatrix()
      renderer.render(scene, camera)
      ctx.drawImage(renderer.domElement, (i % 4) * size, Math.floor(i / 4) * size, size, size)
    }
    return out.toDataURL()
  })
  await writeFile('public/tools.png', Buffer.from(data.split(',')[1], 'base64'))
} finally {
  await browser.close()
  await server.close()
}
