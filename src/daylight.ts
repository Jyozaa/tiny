import { Color, Vector3 } from 'three'

export const periods = [
  ['Morning', 7],
  ['Midday', 12],
  ['Afternoon', 15],
  ['Golden hour', 17],
  ['Sunset', 18],
  ['Blue hour', 19],
  ['Night', 23],
] as const

// Azimuth is measured from the front of the scene. Colours here are sRGB
// swatches. All blending and illumination calculations take place in linear light.
function key(
  hour: number,
  az: number,
  alt: number,
  beam: number,
  energy: number,
  sky: number,
  earth: number,
  fill: number,
  horizon: number,
  mist: number,
  lamps: number,
  exposure: number,
) {
  const rad = Math.PI / 180
  return {
    hour,
    direction: new Vector3(
      Math.sin(az * rad) * Math.cos(alt * rad),
      Math.sin(alt * rad),
      Math.cos(az * rad) * Math.cos(alt * rad),
    ),
    beam: new Color(beam),
    energy,
    sky: new Color(sky),
    earth: new Color(earth),
    fill,
    horizon: new Color(horizon),
    mist,
    lamps,
    exposure,
  }
}
const keys = [
  key(0, 146, 42, 0xc6ddff, 1.71, 0x9ab7e5, 0x847695, 1.08, 0x46588d, 0.44, 1, 1),
  key(4, 113, 27, 0xa5bfff, 0.87, 0x94adff, 0x675682, 0.89, 0x565ea5, 0.56, 0.92, 1),
  key(5.8, 97, 9, 0xffc69e, 1.24, 0xb5bbff, 0xa48098, 1.33, 0xf4b8bf, 1.17, 0.46, 1.04),
  key(7, 78, 23, 0xffd4a5, 3.64, 0xbacefc, 0xb9a1a4, 1.57, 0xf9d8cd, 0.98, 0.06, 1.07),
  key(9, 50, 40, 0xffe6bb, 3.38, 0xb2d7ff, 0xbdb79c, 1.53, 0xcceaf1, 0.52, 0, 1.02),
  key(12, -24, 53, 0xffefcf, 3.37, 0xbad8fc, 0xc9be99, 1.61, 0xbadcde, 0.44, 0, 1),
  key(15, -58, 34, 0xffe5b9, 3.78, 0xb6d7f3, 0xbeb094, 1.58, 0xcddbd9, 0.46, 0, 1.01),
  key(17, -139, 21, 0xffbe74, 4.86, 0xbbd1ff, 0xc7a387, 1.5, 0xffbf68, 0.81, 0.1, 1.07),
  key(18, -148, 10, 0xffab72, 3.69, 0xadcbf7, 0xaf9792, 1.35, 0xfab88e, 0.72, 0.55, 1.04),
  key(19, -154, 19, 0x8c99ff, 1.13, 0x9babff, 0x966ea0, 1.33, 0xaf8bdb, 0.68, 0.89, 1.04),
  key(21, -184, 36, 0xb2cbff, 1.68, 0x94b1e9, 0x807193, 1.14, 0x485a9d, 0.48, 1, 1),
]
export type Daylight = ReturnType<typeof key>
export function mixLight(out: Daylight, a: Daylight, b: Daylight, t: number) {
  out.hour = (a.hour + (((b.hour - a.hour + 36) % 24) - 12) * t + 24) % 24
  for (const k of ['energy', 'fill', 'mist', 'lamps', 'exposure'] as const)
    out[k] = a[k] + (b[k] - a[k]) * t
  for (const k of ['beam', 'sky', 'earth', 'horizon'] as const) out[k].lerpColors(a[k], b[k], t)
  out.direction.lerpVectors(a.direction, b.direction, t).normalize()
  return out
}
export function sampleLight(hour: number) {
  const h = hour >= 0 ? hour % 24 : ((hour % 24) + 24) % 24
  const a = keys.findLast((v) => v.hour <= h)!,
    b = keys.find((v) => v.hour > h) ?? keys[0]
  const t = (h - a.hour) / ((b.hour || 24) - a.hour)
  const out = {
    ...a,
    hour: h,
    beam: new Color(),
    sky: new Color(),
    earth: new Color(),
    horizon: new Color(),
    direction: new Vector3(),
  }
  mixLight(out, a, b, t * t * (3 - 2 * t))
  out.hour = h
  return out
}
