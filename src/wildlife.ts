import { type Vec } from './mesh'
import { Bird } from './flight'
import { skyline } from './habitat'
import type { Field } from './field'

export class Wildlife {
  birds = Array.from({ length: 4 }, (_, i) => new Bird(i))
  posts: Vec[] = []
  field?: Field
  refresh(f: Field, perches: Vec[]) {
    const fresh = !this.field
    this.field = f
    this.posts = perches.filter(
      (q) =>
        q.y > skyline(f, q, true) + 0.252 &&
        !f
          .near(q.x, q.z, 0.46)
          .some(
            (a) =>
              (a.kind === 'Wall' || a.kind === 'Fence') &&
              a.points.some(
                (p) => Math.hypot(p.x - q.x, p.z - q.z) < 0.38 && f.height(p) + a.h > q.y + 0.07,
              ),
          ),
    )
    if (fresh) this.birds.forEach((b) => b.reset(f, this.posts))
  }
  step(f: Field, dt: number, t: number, dark: number, perches: () => Vec[]) {
    const edited = this.field !== f
    if (edited) this.refresh(f, perches())
    for (const b of this.birds) b.step(dt, f, this.posts, this.birds, t, dark, edited)
  }
}
