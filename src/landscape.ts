import {
  landscapes,
  type Landscape,
  make,
  random,
  home,
  dist,
  type World,
  type Kind,
  type Item,
} from './world'

export function blank(
  environment: Landscape,
  seed = 7139 + landscapes.indexOf(environment) * 983,
  name: string = environment,
): World {
  const rng = random(seed)
  const items: Item[] = []
  const add = (kind: Kind, x: number, z: number, w: number, extra: Partial<Item> = {}) => {
    items.push(
      make(kind, x, z, {
        w,
        seed: Math.floor(rng() * 1e7),
        id: 'land-' + seed + '-' + items.length,
        ...extra,
      }),
    )
  }
  const snow = environment === 'Snowy Forest',
    autumn = environment === 'Autumn Grove',
    woods = environment === 'Woodland'
  const forest = woods || snow || autumn
  const hill = environment === 'Hillside',
    castle = environment === 'Castle Grounds',
    lake = environment === 'Lakeside'
  const dunes = environment === 'Sand Hills'
  const meadow = environment === 'Open Meadow'
  if (lake)
    add('Pond', 8, 6, 5.2, {
      level: 0.19,
      points: [
        { x: -2, z: 11 },
        { x: 5, z: 8.5 },
        { x: 11, z: 4 },
        { x: 10, z: -3 },
        { x: 14, z: -8 },
      ],
    })
  if (environment === 'Village Outskirts') {
    for (let i = -11; i <= 11; i++) {
      const x = i * 1.46,
        z = -7.6 + 0.32 * Math.sin(i)
      if (i > -1 && i < 3) continue
      add('Rose', x, z, 1.47 + rng() * 0.66)
      if (i % 5 === 0) add('Tree', x, z - 1.14, 4 + rng() * 2)
    }
  }
  // Keep a broad opening to the south and a staggered tree line on the far bank.
  for (let i = 0; i < (forest ? 190 : 126); i++) {
    const t = i * 2.399 + seed * 0.03
    const inner = forest ? 7.9 : castle || meadow ? 13 : 9.8
    const d = inner + rng() * (42 - inner)
    const x = Math.sin(t) * d,
      z = Math.cos(t) * d
    if (
      (z > 1 && Math.abs(x) < 7 + z * 0.3 && d < 28) ||
      (castle && x > 2 && d < 25) ||
      (hill && x < 0 && d < 17) ||
      (lake && x > 2 && d < 16)
    )
      continue
    if (dunes && (d < 14 || Math.sin(4 * t + 0.9) < 0.76 || rng() < 0.46)) continue
    // Leave deliberate vistas instead of planting a complete ring.
    if (meadow && (Math.sin(3 * t + 0.4) < -0.05 || d < 16)) continue
    if (woods && x > 2 && z < -3 && Math.abs(x + z * 0.59) < 3.1) continue
    if (snow && Math.abs(x + 0.34 * z) < 3.7) continue
    if (autumn && z < 0 && Math.abs(x + Math.sin(z * 0.23) * 3) < 2.7) continue
    const w = 3.26 + rng() * (woods ? 4.9 : snow ? 5.1 : 3.54)
    if (
      items.some(
        (a) => ['Tree', 'Blossom', 'Rose'].includes(a.kind) && dist(a, { x, z }) < (a.w + w) * 0.346,
      )
    )
      continue
    add(!snow && !autumn && rng() < 0.055 ? 'Blossom' : 'Tree', x, z, w)
  }
  for (let i = 0; i < (castle ? 92 : 55); i++) {
    const t = i * 2.38,
      d = (meadow ? 12 : castle ? 7.4 : 6.7) + rng() * 16
    const x = Math.cos(t) * d,
      z = Math.sin(t) * d
    if (z > 2 && Math.abs(x) < 6 && d < 14) continue
    if (items.some((o) => dist(o, { x, z }) < o.w * 0.32 + 0.75)) continue
    add(
      snow || castle || dunes || rng() < 0.45 ? 'Rock' : 'Rose',
      x,
      z,
      0.54 + rng() * (castle ? 2.5 : 1.4),
    )
  }
  if (castle)
    for (let i = 0; i < 17; i++) {
      const a = i * 0.139 - 0.34,
        d = 9.66 + 0.34 * Math.sin(i)
      add('Rock', Math.cos(a) * d, Math.sin(a) * d, 1.61 + rng() * 1.52)
    }
  if (lake)
    for (let i = 0; i < 11; i++) add('Rock', 4.1 + 0.24 * Math.sin(i), 2.3 - i * 0.71, 0.46 + rng() * 0.82)
  if (environment === 'Village Outskirts')
    add('Dirt', -13, 7, 1.36, {
      points: [
        { x: -13, z: 7 },
        { x: -8, z: 1 },
        { x: -7, z: -4.8 },
        { x: 2, z: -7.25 },
        { x: 2.7, z: -14 },
      ],
      connection: 'Ground',
    })
  if (meadow)
    for (const [x, z] of [
      [-8, 1],
      [8, -3],
      [-4, -8],
      [6, 6],
    ])
      add('Flowers', x, z, 1.53)
  if (!snow && !meadow && !dunes)
    for (let i = 0; i < (woods ? 12 : 5); i++) {
      const t = i * 2.47,
        d = 5.7 + rng() * 4
      add('Flowers', d * Math.cos(t), d * Math.sin(t), 0.69 + rng() * 0.77)
    }
  return {
    version: 1,
    id: crypto.randomUUID(),
    name,
    items,
    seed,
    environment,
    hour: dunes ? 15.8 : snow ? 10 : autumn ? 16 : hill ? 8 : woods ? 9 : lake ? 15.7 : castle ? 16.3 : 14,
    auto: false,
    camera: {
      ...home,
      tilt: castle ? 0.46 : lake ? 0.47 : hill ? 0.39 : 0.37,
      yaw: hill ? -0.51 : lake ? 0.46 : 0.25,
      distance: forest ? 26 : 32,
    },
  }
}
