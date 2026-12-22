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
    this.posts = perches.filter((q) => q.y > skyline(f, q, true) + 0.255)
    if (fresh) this.birds.forEach((b) => b.reset(f, this.posts))
  }
  step(f: Field, dt: number, t: number, dark: number, perches: () => Vec[]) {
    const edited = this.field !== f
    if (edited) this.refresh(f, perches())
    for (const b of this.birds) b.step(dt, f, this.posts, this.birds, t, dark, edited)
  }
}
