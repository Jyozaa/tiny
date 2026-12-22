import * as T from 'three'
import { Batch, V, tone } from './mesh'
import { sweep } from './shape'
import { plumage } from './light'

function eyes(b: Batch, x: number, y: number, z: number, r: number) {
  for (const s of [-1, 1]) {
    b.blob(s * x, y, z, r, r * 1.1, r, '#251e22')
    b.blob(s * (x + r * 0.8), y + r * 0.4, z + r * 0.4, r * 0.28, r * 0.28, r * 0.28, '#fff7d7')
  }
}
export function swallow() {
  const toes = new Batch(),
    body = new Batch(),
    wings: T.Mesh[] = [],
    ink = '#344358',
    cream = '#f6e4c5'
  sweep(
    body,
    [
      [new V(0, 0.021, -0.204), 0.019],
      [new V(0, 0, -0.086), 0.064],
      [new V(0, 0, 0.042), 0.083, 0.093],
      [new V(0, 0.047, 0.106), 0.061],
      [new V(0, 0.07, 0.133), 0.032],
    ],
    ink,
    10,
  )
  sweep(
    body,
    [
      [new V(0, -0.024, -0.102), 0.024],
      [new V(0, -0.043, 0.03), 0.067, 0.061],
      [new V(0, -0.019, 0.088), 0.063],
      [new V(0, 0.032, 0.124), 0.037],
    ],
    cream,
    10,
  )
  body.blob(0, 0.071, 0.113, 0.076, 0.072, 0.079, ink)
  body.blob(0, 0.042, 0.159, 0.054, 0.048, 0.035, '#b76743')
  sweep(
    body,
    [
      [new V(0, 0.07, 0.17), 0.044, 0.022],
      [new V(0, 0.069, 0.239), 0.003],
    ],
    '#332728',
  )
  eyes(body, 0.063, 0.084, 0.149, 0.014)
  const g = new T.Group()
  for (const s of [-1, 1]) {
    sweep(
      body,
      [
        [new V(0, 0.02, -0.11), 0.041, 0.015],
        [new V(s * 0.046, 0.029, -0.2), 0.032, 0.009],
        [new V(s * 0.09, 0.043, -0.33), 0.003],
      ],
      ink,
      5,
    )
    toes.beam(new V(s * 0.033, -0.055, 0), new V(s * 0.039, -0.133, -0.015), 0.011, 0.012, '#805340')
    toes.beam(new V(s * 0.039, -0.133, -0.015), new V(s * 0.04, -0.133, 0.04), 0.01, 0.013, '#805340')
    const wing = new Batch()
    for (let i = 0; i < 8; i++) {
      const u = i / 7
      const tip = new V(s * (0.236 + 0.297 * u), 0.01 + 0.056 * Math.sin(u * 3), -0.214 + 0.123 * u)
      const joint = new V(s * (0.103 + u * 0.15), 0.057, -0.072 + u * 0.151)
      sweep(
        wing,
        [
          [new V(0, 0, -0.078 + 0.142 * u), 0.034, 0.024],
          [joint, 0.035, 0.021],
          [tip.clone().lerp(joint, 0.35), 0.031, 0.012],
          [tip, 0.005, 0.003],
        ],
        tone(ink, 0.75 + 0.06 * i),
        5,
      )
    }
    const mesh = wing.mesh(plumage)
    mesh.position.set(0.039 * s, 0.013, 0)
    wings.push(mesh)
    g.add(mesh)
  }
  const feet = toes.mesh(plumage)
  g.add(body.mesh(plumage), feet)
  return { g, wings, feet }
}
