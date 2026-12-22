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
    const w = 3.26 + rng() * (woods ? 4.9 : 3.54)
    if (items.some((a) => a.kind === 'Tree' && dist(a, { x, z }) < (a.w + w) * 0.29)) continue
    add(!snow && !autumn && rng() < 0.055 ? 'Blossom' : 'Tree', x, z, w)
  }
  for (let i = 0; i < (castle ? 92 : 55); i++) {
    const t = i * 2.38,
      d = (meadow ? 12 : castle ? 7.4 : 6.7) + rng() * 16
    const x = Math.cos(t) * d,
      z = Math.sin(t) * d
    if (z > 2 && Math.abs(x) < 6 && d < 14) continue
    add(snow || castle || rng() < 0.45 ? 'Rock' : 'Rose', x, z, 0.54 + rng() * (castle ? 2.5 : 1.4))
  }
  if (!snow && !meadow)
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
    hour: snow ? 10 : autumn ? 16 : hill ? 8 : 14,
    auto: false,
    camera: {
      ...home,
      tilt: castle ? 0.46 : lake ? 0.47 : hill ? 0.39 : 0.37,
      yaw: hill ? -0.51 : lake ? 0.46 : 0.25,
      distance: forest ? 26 : 32,
    },
  }
}
