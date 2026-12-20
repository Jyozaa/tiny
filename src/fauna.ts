import * as T from 'three'
import { Batch, V, tone, type Tint } from './mesh'
import { sweep } from './shape'
import { fleece } from './light'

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
    const mesh = wing.mesh(fleece)
    mesh.position.set(0.039 * s, 0.013, 0)
    wings.push(mesh)
    g.add(mesh)
  }
  const feet = toes.mesh(fleece)
  g.add(body.mesh(fleece), feet)
  return { g, wings, feet }
}

export function mallard(drake: boolean) {
  const g = new T.Group(),
    b = new Batch(),
    h = new Batch(),
    chest = drake ? '#985734' : '#b68a54',
    crown = drake ? '#246454' : '#805237'
  sweep(
    b,
    [
      [new V(0, 0.126, -0.469), 0.027],
      [new V(0, 0.067, -0.32), 0.142, 0.107],
      [new V(0, 0.037, -0.116), 0.209, 0.173],
      [new V(0, 0.036, 0.112), 0.21, 0.176],
      [new V(0, 0.058, 0.255), 0.16, 0.14],
      [new V(0, 0.074, 0.316), 0.041],
    ],
    drake ? '#cabfb1' : '#a07851',
    14,
    0.03,
  )
  sweep(
    b,
    [
      [new V(0, -0.04, 0.14), 0.113],
      [new V(0, 0.065, 0.177), 0.184],
      [new V(0, 0.152, 0.197), 0.148],
      [new V(0, 0.233, 0.191), 0.093],
    ],
    chest,
    12,
  )
  for (const s of [-1, 1]) {
    const x = s * 0.167,
      first = b.xyz.length / 3
    sweep(
      b,
      [
        [new V(x * 0.57, 0.125, -0.372), 0.013],
        [new V(x * 0.97, 0.109, -0.246), 0.05, 0.067],
        [new V(x, 0.094, -0.202), 0.064, 0.088],
        [new V(x, 0.095, -0.141), 0.068, 0.094],
        [new V(x, 0.097, -0.034), 0.067, 0.101],
        [new V(x, 0.091, 0.124), 0.043],
      ],
      drake ? '#807a71' : '#77523c',
      16,
    )
    for (let j = 0; j < 5; j++) {
      const dx = x * (0.43 + 0.136 * j),
        y = 0.19 - 0.0026 * j * j
      sweep(
        b,
        [
          [new V(dx * 0.81, y - 0.027, -0.326 + 0.015 * j), 0.006],
          [new V(dx, y, -0.21), 0.026, 0.017],
          [new V(dx, y + 0.008, -0.13), 0.031, 0.022],
          [new V(dx * 0.92, y - 0.014, 0.047), 0.015],
        ],
        drake ? ['#69655f', '#7c7368', '#938980'][j % 3] : ['#765138', '#966846', '#b18459'][j % 3],
        7,
      )
    }
    // Colour the feathers on the wing itself so that the blue patch and
    // cream bars follow its contour from every camera angle.
    for (const row of [2, 3])
      for (let k = -2; k <= 2; k++) {
        const n = (k + (s < 0 ? 8 : 0) + 16) % 16
        tone(Math.abs(k) === 2 ? '#f4e3cd' : '#405889', 1).toArray(b.rgb, (first + row * 16 + n) * 3)
      }
  }
  sweep(
    h,
    [
      [new V(0, -0.071, 0), 0.098],
      [new V(0, 0.023, 0), 0.095],
      [new V(0, 0.058, 0.012), 0.084],
    ],
    drake ? '#fff6e6' : chest,
    12,
  )
  sweep(
    h,
    [
      [new V(0, 0.03, 0), 0.091],
      [new V(0, 0.13, 0), 0.125],
      [new V(0, 0.197, 0.032), 0.117],
      [new V(0, 0.242, 0.036), 0.089],
      [new V(0, 0.269, 0.032), 0.033],
    ],
    crown,
    14,
  )
  sweep(
    h,
    [
      [new V(0, 0.124, 0.081), 0.073, 0.044],
      [new V(0, 0.106, 0.19), 0.063, 0.026],
      [new V(0, 0.098, 0.262), 0.069, 0.018],
      [new V(0, 0.099, 0.281), 0.042, 0.013],
    ],
    drake ? '#e7ac38' : '#d7813d',
    12,
  )
  eyes(h, 0.092, 0.177, 0.087, 0.022)
  const head = h.mesh(fleece)
  head.position.set(0, 0.208, 0.182)
  g.add(head, b.mesh(fleece))
  return { g, head }
}

export function hare() {
  const b = new Batch(),
    ears: T.Mesh[] = [],
    paws: T.Mesh[] = [],
    fur = '#ad835e'
  sweep(
    b,
    [
      [new V(0, 0.14, -0.243), 0.06],
      [new V(0, 0.165, -0.143), 0.158, 0.174],
      [new V(0, 0.154, -0.026), 0.153, 0.168],
      [new V(0, 0.141, 0.101), 0.123, 0.136],
      [new V(0, 0.223, 0.172), 0.085],
    ],
    fur,
    12,
    0.038,
  )
  b.blob(0, 0.172, -0.242, 0.076, 0.077, 0.073, '#f7e5c6')
  sweep(
    b,
    [
      [new V(0, 0.288, 0.081), 0.045],
      [new V(0, 0.309, 0.159), 0.113, 0.123],
      [new V(0, 0.292, 0.235), 0.105, 0.109],
      [new V(0, 0.269, 0.323), 0.059, 0.051],
    ],
    fur,
    12,
  )
  b.blob(0, 0.25, 0.296, 0.071, 0.051, 0.045, '#f3d5b0')
  b.blob(0, 0.275, 0.337, 0.022, 0.017, 0.012, '#5f3d37')
  eyes(b, 0.092, 0.318, 0.25, 0.022)
  for (const s of [-1, 1]) {
    b.blob(s * 0.107, 0.126, -0.113, 0.076, 0.128, 0.123, '#9f7356')
    for (const z of [-0.068, 0.169]) {
      const leg = new Batch()
      sweep(
        leg,
        [
          [new V(), 0.041],
          [new V(0, -0.05, -0.015), 0.036],
          [new V(0, -0.094, 0), 0.032],
        ],
        fur,
        8,
      )
      leg.blob(0, -0.089, 0.022, 0.044, 0.04, 0.09, '#dac19e')
      const paw = leg.mesh(fleece)
      paw.position.set(s * (z < 0 ? 0.114 : 0.067), 0.13, z - 0.022)
      paws.push(paw)
    }
    const e = new Batch()
    sweep(
      e,
      [
        [new V(), 0.027],
        [new V(0, 0.103, -0.039), 0.049, 0.032],
        [new V(0, 0.197, -0.079), 0.041, 0.028],
        [new V(0, 0.239, -0.09), 0.012],
      ],
      fur,
      9,
    )
    sweep(
      e,
      [
        [new V(0, 0.051, 0.006), 0.017],
        [new V(0, 0.126, -0.021), 0.03, 0.009],
        [new V(0, 0.202, -0.052), 0.012],
      ],
      '#d99985',
    )
    const m = e.mesh(fleece)
    m.position.set(s * 0.046, 0.37, 0.144)
    ears.push(m)
  }
  const g = b.mesh(fleece)
  g.add(...ears, ...paws)
  return { g, ears, paws }
}

export function butterfly(c: Tint) {
  const b = new Batch(),
    wings: T.Mesh[] = []
  sweep(
    b,
    [
      [new V(0, 0, -0.063), 0.004],
      [new V(), 0.011],
      [new V(0, 0.006, 0.044), 0.007],
    ],
    '#51362b',
    5,
  )
  for (const s of [-1, 1]) {
    const w = new Batch()
    const pts = [
      [0.03, 0.048],
      [0.095, 0.095],
      [0.137, 0.098],
      [0.145, 0.079],
      [0.125, 0.021],
      [0.092, 0],
      [0.105, -0.041],
      [0.078, -0.086],
      [0.038, -0.079],
      [0.012, -0.031],
    ].map(([x, z]) => new V(x * s, 0.017 * x, z))
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1],
        d = pts[i],
        l = a.clone().multiplyScalar(0.82),
        r = d.clone().multiplyScalar(0.82)
      const n = new V(0, 1, 0)
      w.face(new V(), l, r, tone(c, 0.85 + 0.18 * Math.cos(i * 2)), undefined, n)
      w.face(l, a, d, i === 1 || i === 9 ? c : '#62453c', r, n)
    }
    const m = w.mesh(fleece, false)
    wings.push(m)
    b.beam(new V(0, 0, 0.03), new V(0.026 * s, 0.024, 0.071), 0.003, 0.003, '#433027')
  }
  const g = b.mesh(fleece, false)
  g.add(...wings)
  return { g, wings }
}
