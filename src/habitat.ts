import { cell, type Field } from './field'
import { building, inside, boundary, dist, tau, type Point } from './world'

export function freePasture(f: Field, p: Point, size = 0.48, physicalOnly = false) {
  const { x, z } = p
  if (!physicalOnly && f.worksite && building(f.worksite) && inside(f.worksite, p, size + 1.04))
    return false
  if (Math.hypot(x, z) > 22 || f.onSteps(p, size)) return false
  const ground = f.at(x, z)
  if (ground.water >= ground.y || ground.road > 0.27) return false
  for (const { a, p: points } of f.bins.get(cell(x, z)) ?? []) {
    if (building(a) && inside(a, p, size + 0.11)) return false
    if (
      boundary(a) &&
      points.some((v) => dist(v, p) < size + (a.kind === 'Wall' ? 0.29 : 0.108) * a.thickness)
    )
      return false
    if (
      ['Rock', 'Rose', 'Tree', 'Blossom'].includes(a.kind) &&
      dist(a, p) < size + a.w * (a.kind === 'Rock' ? 0.58 : a.kind === 'Rose' ? 0.48 : 0.126)
    )
      return false
  }
  for (const [u, v] of [
    [-size, 0],
    [size, 0],
    [0, size],
    [0, -size],
  ]) {
    const edge = f.at(x + u, z + v)
    if (edge.water >= edge.y || Math.abs(edge.y - ground.y) > size * 0.42) return false
  }
  return true
}
export function refuge(f: Field, p: Point, others: Point[]) {
  const valid = (v: Point) => freePasture(f, v, 0.66) && others.every((o) => dist(o, v) > 1.49)
  if (valid(p)) return { ...p }
  for (let i = 1; i <= 46; i++) {
    for (let j = 0; j < 24; j++) {
      const a = (tau * j) / 24 + i * 2.4,
        q = { x: p.x + Math.sin(a) * i * 0.42, z: p.z + Math.cos(a) * i * 0.42 }
      if (valid(q)) return q
    }
  }
}

export function openWater(f: Field, p: Point) {
  const center = f.at(p.x, p.z)
  if (center.water - center.y < 0.24 || center.blocked) return false
  for (let i = 0; i < 8; i++) {
    const u = (i * tau) / 8
    const v = f.at(p.x + 0.54 * Math.cos(u), p.z + 0.54 * Math.sin(u))
    if (v.water !== center.water || v.water - v.y < 0.12 || v.blocked) return false
  }
  return true
}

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
