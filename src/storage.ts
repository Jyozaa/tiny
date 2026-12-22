import { z } from 'zod'
import { blank } from './landscape'
import { schema, type World } from './world'
import { clockSchema, fresh } from './clock'
const volume = z.number().min(0).max(1)
const options = z.object({
  master: volume,
  nature: volume,
  build: volume,
  timer: volume,
  mute: z.boolean(),
  power: z.boolean(),
  still: z.boolean().default(false),
  motion: z.number().min(0).max(2),
  quality: z.number().min(0.5).max(2),
  focus: z.boolean(),
  active: z.string(),
  clock: clockSchema,
})
export type Settings = z.infer<typeof options>
export const defaults = (): Settings => ({
  master: 0.55,
  nature: 0.45,
  build: 0.6,
  timer: 0.72,
  mute: false,
  power: false,
  still: false,
  motion: 1,
  quality: 1.3,
  focus: false,
  active: '',
  clock: fresh(),
})
export function restore() {
  try {
    return options.parse(JSON.parse(localStorage.getItem('briar.settings') || 'null'))
  } catch {
    return defaults()
  }
}
export class Library {
  worlds: World[] = []
  db?: IDBDatabase
  warning = ''
  settings = restore()
  async open() {
    try {
      const db = (this.db = await new Promise<IDBDatabase>((resolve, reject) => {
        const req = indexedDB.open('BriarGlen', 1)
        req.onupgradeneeded = () => req.result.createObjectStore('worlds', { keyPath: 'id' })
        req.onsuccess = () => resolve(req.result)
        req.onerror = () => reject(req.error)
      }))
      const list = await new Promise<unknown[]>((resolve, reject) => {
        const r = db.transaction('worlds').objectStore('worlds').getAll()
        r.onsuccess = () => resolve(r.result)
        r.onerror = () => reject(r.error)
      })
      for (const raw of list) {
        const result = schema.safeParse(raw)
        if (result.success) this.worlds.push(result.data)
        else this.warning = 'An incompatible save was skipped.'
      }
    } catch {
      this.fail()
    }
    if (!this.worlds.length) this.worlds.push(blank('Open Meadow', 7139, 'Briar Glen'))
    const w = this.worlds.find((a) => a.id === this.settings.active) ?? this.worlds[0]
    this.save(w)
    return w
  }
  fail() {
    this.warning = 'Storage unavailable. Export this world to keep changes.'
  }
  options() {
    try {
      localStorage.setItem('briar.settings', JSON.stringify(this.settings))
    } catch {
      this.fail()
    }
  }
  save(w: World) {
    this.settings.active = w.id
    this.options()
    try {
      if (!this.db) return
      const tx = this.db.transaction('worlds', 'readwrite')
      tx.onabort = () => this.fail()
      tx.objectStore('worlds').put(w)
      // Submit queued edits even when a reload interrupts the event loop.
      tx.commit?.()
    } catch {
      this.fail()
    }
  }
  remove(w: World) {
    this.worlds = this.worlds.filter((a) => a !== w)
    this.db?.transaction('worlds', 'readwrite').objectStore('worlds').delete(w.id)
  }
  import(json: string) {
    const w = schema.parse(JSON.parse(json))
    w.id = crypto.randomUUID()
    this.worlds.push(w)
    return w
  }
}
