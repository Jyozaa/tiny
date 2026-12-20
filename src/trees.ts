import { blossom } from './flower'
import * as T from 'three'
import { Batch, V, tone, type Vec, type Tint } from './mesh'
import { building, inside, random, tau, type Item } from './world'
import type { Field } from './field'
import { sweep, type Ring } from './shape'
import { canopy, trunkMaterial } from './light'

// A small cutout of paired lanceolate leaves. Mipmaps combine the fine
// tips at distance. Both the beauty and shadow passes use this coverage.
function spray() {
  const size = 128,
    pixels = new Uint8Array(size * size * 4)
  function leaf(x: number, y: number, angle: number, len: number, width: number, tint: number) {
    const c = Math.cos(angle),
      s = Math.sin(angle)
    for (let j = 0; j < size; j++)
      for (let i = 0; i < size; i++) {
        const dx = i / size - x,
          dy = j / size - y
        const t = (dx * c + dy * s) / len,
          u = (dy * c - dx * s) / width
        if (t < 0 || t > 1 || Math.abs(u - 0.21 * Math.sin(t * 3.14)) > Math.sin(t * Math.PI) ** 0.76)
          continue
        const k = (i + j * size) * 4
        const value = 255 * tint * (0.86 + 0.14 * t + (u < 0 ? 0.04 : 0))
        pixels[k] = pixels[k + 1] = pixels[k + 2] = Math.min(255, value)
        pixels[k + 3] = 255
      }
  }
  for (const sign of [-1, 0, 1]) {
    const dir = 1.57 + sign * 0.55
    const len = sign === 0 ? 0.81 : 0.63
    leaf(0.5, 0, dir, len, 0.012, 0.73)
    for (const k of [-1, 1])
      for (let j = 0; j < 4; j++) {
        const t = (0.12 + j * 0.21 + (k > 0 ? 0.047 : 0)) * len
        leaf(
          0.5 + Math.cos(dir) * t,
          Math.sin(dir) * t,
          dir + k * (0.94 - j * 0.095),
          0.215 - j * 0.012,
          0.048,
          0.9 + j * 0.03,
        )
      }
    leaf(0.5 + Math.cos(dir) * len * 0.81, Math.sin(dir) * len * 0.81, dir, 0.32, 0.055, 1)
  }
  const map = new T.DataTexture(pixels, size, size)
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}
canopy.map = spray()
canopy.alphaTest = 0.34
canopy.alphaToCoverage = true

const palette = ['#7fa560', '#739954', '#769e66', '#92ac5e', '#65906a', '#879f53']
export function tree(a: Item, f: Field) {
  const g = new T.Group(),
    wood = new Batch(),
    leaves = new Batch(),
    uv: number[] = []
  const r = random(a.seed),
    s = a.w,
    y = f.height(a)
  const pink = a.kind === 'Blossom',
    rose = a.kind === 'Rose',
    type = Math.abs(a.seed) % 7
  const slender = !pink && !rose && type === 1,
    drape = !pink && !rose && type === 4,
    young = !rose && !pink && type === 5
  const far = Math.hypot(a.x, a.z) > 22
  const height =
    s * (rose ? 0.48 : pink ? 0.98 : slender ? 1.42 : young ? 1.05 : 1.14) * (0.94 + r() * 0.12)
  const width = s * (slender ? 0.219 : young ? 0.31 : rose ? 0.43 : 0.47)
  const bark = slender ? '#938275' : '#73523d'
  const tint = pink ? '#e6b8af' : rose ? '#6f924e' : palette[Math.floor(r() * palette.length)]
  g.userData.tree = !rose
  g.position.set(a.x, y, a.z)
  const near = f.near(a.x, a.z, s).filter(building)
  const collides = (v: Vec, pad: number) =>
    near.some(
      (h) =>
        y + v.y < f.base(h).y + h.h + h.pitch + 0.45 &&
        inside(h, { x: v.x + a.x, z: v.z + a.z }, pad + h.eaves),
    )
  const angle = r() * tau
  const lean = new V(Math.sin(angle), 0, Math.cos(angle)).multiplyScalar(s * (0.045 + r() * 0.077))
  const spine = (t: number) =>
    lean
      .clone()
      .multiplyScalar(t)
      .add(new V(0.022 * s * Math.sin(8 * t), height * t, 0.018 * s * Math.sin(12 * t)))
  const radius = s * (rose ? 0.034 : young ? 0.027 : slender ? 0.033 : 0.046)
  wood.part('roots', 'leaf')
  const stem: Ring[] = []
  for (const t of [-0.055, 0.009, 0.074, 0.2, 0.32, 0.43, 0.55, 0.68, 0.8, 0.86]) {
    stem.push([spine(t), radius * (t < 0.03 ? 1.67 : 1.05 - t * 1.15)])
  }
  sweep(wood, stem, bark, far ? 6 : 10, 0.135)
  if (!rose && !far)
    for (let j = 0; j < 6; j++) {
      const dir = angle + j * 1.048 + r() * 0.32
      const tip = new V(Math.sin(dir), 0, Math.cos(dir)).multiplyScalar(s * (0.1 + r() * 0.082))
      const mid = tip.clone().multiplyScalar(0.55)
      for (const v of [mid, tip]) v.y = f.at(a.x + v.x, a.z + v.z).y - y
      tip.y -= 0.035
      sweep(
        wood,
        [
          [spine(0.115), radius * 0.58],
          [mid, radius * 0.41],
          [tip, 0.012],
        ],
        bark,
        5,
        0.12,
      )
    }
  const blooms = new Batch()
  const count = rose ? 9 : young ? 8 : slender ? 14 : 13
  const sprays = (origin: Vec, axis: Vec, base: Tint, scale: number, full: boolean) => {
    const many = far ? 9 : rose ? 11 : full ? 21 : 14
    for (let i = 0; i < many; i++) {
      const t = i * 2.4 + r() * 0.7,
        lift = r() * 1.9 - 0.85
      const out = new V(Math.cos(t), lift, Math.sin(t)).normalize()
      const reach = scale * (0.03 + r() * 0.11)
      const root = origin.clone().addScaledVector(out, reach * 0.31)
      const shoot = out.clone().addScaledVector(axis, 0.55)
      shoot.y += drape ? -0.71 : 0.23
      shoot.normalize()
      const len = scale * (1.04 + 0.51 * r()) * (far ? 1.38 : 1)
      const top = root.clone().addScaledVector(shoot, len)
      if (collides(top, len * 0.45) || collides(root, len * 0.45)) continue
      if (((rose && i < 2) || (pink && !far && i < 4)) && shoot.y > -0.22) {
        const bud = root.clone().lerp(top, 0.91)
        blossom(
          blooms,
          bud.x,
          bud.y,
          bud.z,
          rose ? 0.079 : 0.085,
          i % 2 ? '#ffc9aa' : rose ? '#e58178' : '#ffebd6',
        )
      }
      const side = new V()
        .crossVectors(shoot, new V(r() - 0.5, 0.5 + r(), r() - 0.5))
        .normalize()
        .multiplyScalar(len * (drape ? 0.34 : 0.56))
      const normal = out.clone().multiplyScalar(0.57).addScaledVector(axis, 0.41)
      normal.y += 0.83
      normal.normalize()
      const c = tone(base, (0.81 + r() * 0.35 + 0.14 * out.y) * (full ? 1 : 0.87))
      leaves.face(
        root.clone().sub(side),
        root.clone().add(side),
        top.clone().add(side),
        c,
        top.clone().sub(side),
        normal,
      )
      uv.push(0, 0, 1, 0, 1, 1, 0, 1)
    }
  }
  for (let j = 0; j < count; j++) {
    const t = (j + 0.2) / count,
      phi = j * 2.399 + angle + r() * 0.57
    const lateral = new V(Math.cos(phi), 0, Math.sin(phi)),
      across = new V(-lateral.z, 0, lateral.x)
    const fork = spine((rose ? 0.06 : pink ? 0.19 : 0.24) + t * (rose ? 0.52 : 0.54))
    const reach =
      width *
      (0.69 + 0.32 * r()) *
      (slender ? 1 - 0.6 * t : Math.sqrt(1 - t * t)) *
      (0.92 + 0.14 * Math.sin(phi + angle))
    const tip = fork.clone().addScaledVector(lateral, reach)
    tip.y =
      height *
      ((rose ? 0.38 : slender ? 0.43 : 0.58) +
        t * (rose ? 0.55 : slender ? 0.54 : 0.36) +
        (r() - 0.5) * 0.145)
    if (collides(tip, 0.09 * s)) tip.lerp(fork, 0.66)
    const elbow = fork
      .clone()
      .lerp(tip, 0.44)
      .addScaledVector(across, (r() - 0.5) * s * 0.11)
    elbow.y += height * (drape ? 0.084 : -0.046)
    const joint = elbow
      .clone()
      .lerp(tip, 0.62)
      .addScaledVector(lateral, 0.022 * s)
    const thick = radius * (0.58 - 0.27 * t)
    wood.part('arm' + j, 'leaf', 0.05 + t * 0.07)
    sweep(
      wood,
      [
        [fork, thick],
        [elbow.clone().lerp(fork, 0.25), thick * 0.8],
        [elbow.clone().lerp(joint, 0.3), thick * 0.63],
        [joint, thick * 0.42],
        [tip, 0.004],
      ],
      tone(bark, 0.9 + r() * 0.21),
      far ? 4 : 6,
      0.08,
    )
    leaves.part('sprays' + j, 'leaf', 0.11 + t * 0.14)
    const base = tone(tint, 0.79 + 0.32 * t + r() * 0.18)
    const scale = width * (slender ? 0.49 : rose ? 0.39 : 0.307) * (0.82 + r() * 0.3)
    sprays(tip, lateral, base, scale, true)
    for (const sign of [-1, 1]) {
      const b = sign < 0 ? elbow.clone().lerp(joint, 0.3) : joint
      const offset = across.clone().multiplyScalar(sign * (0.21 + 0.16 * r()) * width)
      const v = b.clone().lerp(tip, 0.44).add(offset)
      v.y += height * (drape ? -0.085 : 0.055 + r() * 0.105)
      if (collides(v, 0.06 * s)) continue
      const bud = b
        .clone()
        .lerp(v, 0.51)
        .addScaledVector(lateral, scale * 0.24)
      sweep(
        wood,
        [
          [b, thick * 0.52],
          [bud, thick * 0.32],
          [v, 0.003],
        ],
        bark,
        4,
        0.085,
      )
      sprays(v, offset.normalize(), base, scale * 0.9, false)
    }
  }
  sprays(spine(0.86), new V(0, 1, 0), tint, width * 0.45, true)
  if (blooms.xyz.length) g.add(blooms.mesh(trunkMaterial))
  g.add(wood.mesh(trunkMaterial))
  const foliage = leaves.mesh(canopy)
  foliage.geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.add(foliage)
  return g
}
