import { cell, type Field } from './field'
import { building, inside, boundary, dist, type Point } from './world'

// Conservative envelope for the entire wingspan, including roof peaks and flags.
export function skyline(f: Field, p: Point, perch = false) {
  let h = f.height(p)
  for (const { a, p: line } of f.bins.get(cell(p.x, p.z)) ?? []) {
    if (building(a) && inside(a, p, a.eaves + 0.75)) {
      const onRidge = perch && a.kind === 'Cottage' && !a.flat && a.profile !== 'Lean-to'
      h = Math.max(h, f.base(a).y + a.h + a.pitch + (onRidge ? 0 : 2))
    }
    if ((a.kind === 'Tree' || a.kind === 'Blossom') && dist(a, p) < a.w * 0.87 + 0.69)
      h = Math.max(h, f.height(a) + a.w * 1.83)
    if ((a.kind === 'Rose' || a.kind === 'Rock') && dist(a, p) < a.w * 0.64 + 0.55)
      h = Math.max(h, f.height(a) + a.w * 0.82)
    if (!perch && boundary(a) && line.some((v) => dist(v, p) < 1))
      h = Math.max(h, f.height(p) + a.h * 1.1 + 0.56)
  }
  return h
}
