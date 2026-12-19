import { z } from 'zod'
const minutes = z.number().int().min(1).max(180)
export const clockSchema = z.object({
  Focus: minutes,
  Short: minutes,
  Long: minutes,
  every: z.int().min(1).max(12),
  auto: z.boolean(),
  chime: z.boolean(),
  phase: z.enum(['Focus', 'Short', 'Long']),
  done: z.int().nonnegative(),
  left: z.number().min(0).max(10800000),
  end: z.number().nullable(),
})
export type Clock = z.infer<typeof clockSchema>
export function fresh(): Clock {
  return {
    Focus: 25,
    Short: 5,
    Long: 15,
    every: 4,
    auto: false,
    chime: true,
    phase: 'Focus',
    done: 0,
    left: 1500000,
    end: null,
  }
}
export function reset(c: Clock) {
  c.end = null
  c.left = c[c.phase] * 60000
}
function advance(c: Clock, completed: boolean) {
  if (c.phase === 'Focus') {
    if (completed) c.done++
    c.phase = completed && c.done % c.every === 0 ? 'Long' : 'Short'
  } else c.phase = 'Focus'
  reset(c)
}
export function reconcile(c: Clock, now = Date.now()) {
  let changed = false
  while (c.end !== null && now >= c.end) {
    const anchor = c.end
    advance(c, true)
    changed = true
    if (c.auto) {
      c.end = anchor + c.left
      // Whole cycles have the same duration starting anywhere in the sequence.
      const duration = ((c.Focus + c.Short) * c.every + c.Long - c.Short) * 60000
      const cycles = Math.max(0, Math.floor((now - c.end) / duration))
      if (cycles) {
        c.end += cycles * duration
        c.done += cycles * c.every
      }
    }
  }
  return changed
}
export function command(c: Clock, action: 'toggle' | 'skip' | 'reset', now = Date.now()) {
  if (reconcile(c, now) && action === 'toggle') return
  if (action === 'reset') reset(c)
  else if (action === 'skip') {
    const run = c.end !== null && c.auto
    advance(c, false)
    if (run) c.end = now + c.left
  } else if (c.end === null) c.end = now + c.left
  else {
    c.left = c.end - now
    c.end = null
  }
}
export function display(c: Clock, now = Date.now()) {
  const s = Math.max(0, Math.ceil((c.end === null ? c.left : c.end - now) / 1000))
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0')
}
