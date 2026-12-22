import { breeze } from './weather'
import { dist, type Point } from './world'
import type { Stage } from './scene'
import type { Settings } from './storage'
import type { Kind } from './world'
type Material = 'soil' | 'stone' | 'wood' | 'leaf' | 'water' | 'gravel' | 'tile'
// Modes measured in Hz and decay in seconds. A short random excitation
// followed by smaller impacts forms each sample, generated once per variant.
function strike(ctx: AudioContext, material: Material) {
  const modes = {
    tile: [394, 899, 1682, 2250],
    soil: [88, 145, 242],
    stone: [184, 472, 839, 1570],
    wood: [196, 478, 760, 1125],
    leaf: [700, 1542, 2430],
    water: [435, 721, 893],
    gravel: [436, 872, 1265, 1977],
  }[material]
  const rate = ctx.sampleRate
  const buffer = ctx.createBuffer(1, Math.round(rate * 0.52), rate)
  const data = buffer.getChannelData(0)
  const wet = material === 'water',
    soft = ['soil', 'leaf', 'gravel'].includes(material)
  const spread = material === 'leaf' ? 0.27 : soft || wet ? 0.18 : 0.073
  const hits = soft ? 28 : wet ? 9 : 6
  for (let n = 0; n < hits; n++) {
    const start = n ? Math.round(rate * spread * Math.random()) : 0
    const volume = (n ? 0.21 + Math.random() * 0.24 : 1) * (soft ? 0.43 : 1)
    const scale = 0.76 + Math.random() * 0.45
    const tail = (0.75 + Math.random() * 0.4) * (material === 'leaf' ? 0.044 : wet ? 0.042 : 0.027)
    let air = 0,
      slow = 0
    const speed = soft ? 0.27 : wet ? 0.07 : 0.18
    for (let i = 0; i < rate * tail * 5 && i + start < data.length; i++) {
      const t = i / rate
      air += speed * (Math.random() * 2 - 1 - air)
      slow += 0.17 * (air - slow)
      let value =
        (material === 'leaf' ? air - slow : material === 'soil' ? slow : air) * Math.exp(-t / tail)
      for (let k = 0; k < modes.length; k++) {
        const phase = t * modes[k] * scale * (wet ? 1 + 3.2 * t : 1)
        value +=
          (Math.sin(phase * Math.PI * 2) * Math.exp((-t / tail) * (1 + k * 0.58)) * (soft ? 0.034 : 0.49)) /
          (1 + k * 0.42)
      }
      data[start + i] += value * volume * Math.min(1, t / (soft ? 0.006 : 0.0016))
    }
  }
  return buffer
}
export class Sound {
  ctx?: AudioContext
  bus?: GainNode
  ambience?: GainNode
  gusts: { gain: GainNode; filter: BiquadFilterNode; pan: StereoPannerNode }[] = []
  bird = 3
  tick = 0
  bank = new Map<Material, AudioBuffer[]>()
  last = -1
  constructor(public options: Settings) {}
  start() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume()
      return
    }
    const c = (this.ctx = new AudioContext())
    this.bus = c.createGain()
    this.bus.connect(c.destination)
    this.ambience = c.createGain()
    this.ambience.connect(this.bus)
    for (const [i, length] of [7.17, 11.41, 9.34].entries()) {
      const noise = c.createBuffer(1, Math.round(c.sampleRate * length), c.sampleRate)
      const data = noise.getChannelData(0)
      for (let j = 0; j < data.length; j++) data[j] = Math.random() * 2 - 1
      const wind = c.createBufferSource(),
        filter = c.createBiquadFilter(),
        gain = c.createGain(),
        pan = c.createStereoPanner()
      wind.loop = true
      wind.buffer = noise
      filter.type = i ? 'bandpass' : 'lowpass'
      filter.frequency.value = [300, 2300, 640][i]
      filter.Q.value = i ? 0.84 : 0.42
      gain.gain.value = 0
      wind.connect(filter).connect(gain).connect(pan).connect(this.ambience)
      wind.start()
      this.gusts.push({ gain, filter, pan })
    }
    this.adjust()
  }
  environment(dt: number, s: Stage) {
    if (!this.ctx || this.options.mute || !this.options.nature) return
    this.tick += dt
    if (this.tick < 0.11) return
    this.bird -= this.tick
    this.tick = 0
    const now = this.ctx.currentTime,
      { life, aim, camera } = s,
      { wildlife, t } = life
    const wind = breeze(aim.x, aim.z, t),
      quiet = (s.director.active ? 0.47 : 1) * (s.world.environment === 'Snowy Forest' ? 0.57 : 1)
    const right = camera.matrixWorld.elements
    const spatial = (p: Point) => {
      const gap = dist(p, aim),
        depth = dist(p, camera.position)
      return {
        pan: Math.tanh(((p.x - aim.x) * right[0] + (p.z - aim.z) * right[2]) * 0.12) * 0.73,
        level: quiet / (1 + gap * 0.143 + depth * 0.041),
      }
    }
    const closest = s.field.items
      .filter((a) => a.kind === 'Pond')
      .reduce<Point | undefined>((a, v) => (a && dist(a, aim) < dist(v, aim) ? a : v), undefined)
    const pond = closest ? spatial(closest) : { level: 0, pan: 0 }
    for (const [i, { gain, filter, pan }] of this.gusts.entries()) {
      gain.gain.setTargetAtTime(
        [
          quiet * (0.066 + 0.093 * wind),
          quiet *
            (0.004 + 0.018 * wind ** 2) *
            (['Autumn Grove', 'Woodland'].includes(s.world.environment ?? '') ? 1.46 : 1),
          pond.level * (0.036 + 0.009 * Math.sin(t * 1.47) + 0.014 * wind),
        ][i],
        now,
        0.31,
      )
      filter.frequency.setTargetAtTime(
        [214 + 274 * wind, 1550 + 1510 * wind, 723 + 176 * Math.sin(t * 2.12)][i],
        now,
        0.29,
      )
      pan.pan.setTargetAtTime(i === 2 ? pond.pan : 0.24 * Math.sin(0.23 * t + i), now, 0.47)
    }
    const nature = this.options.nature
    if (this.bird <= 0) {
      const birds = wildlife.birds.filter((a) => a.state === 'perched')
      const b = birds[Math.floor(Math.random() * birds.length)]
      if (b && s.light.state.lamps < 0.56) {
        const { level, pan } = spatial(b.g.position)
        const pitch = 1860 + Math.random() * 890
        for (let j = 0; j < 2 + Math.random() * 3; j++) {
          const rise = j % 2 === 0
          this.note(
            pitch * (rise ? 0.84 : 1.19),
            0.112 + 0.092 * Math.random(),
            nature * 0.046 * level,
            j * 0.173,
            rise ? 1.57 : 0.65,
            pan,
          )
        }
        this.bird = (s.director.active ? 28 : 13) + Math.random() * 31
      } else this.bird = 3
    }
  }
  adjust() {
    if (!this.ctx) return
    this.bus!.gain.setTargetAtTime(this.options.mute ? 0 : this.options.master, this.ctx.currentTime, 0.04)
    this.ambience!.gain.setTargetAtTime(this.options.nature, this.ctx.currentTime, 0.1)
  }
  note(freq: number, length: number, volume: number, delay = 0, ratio = 1, pan = 0) {
    const c = this.ctx
    if (!c || !this.bus) return
    const t = c.currentTime + delay,
      amp = c.createGain(),
      stereo = c.createStereoPanner()
    stereo.pan.value = pan
    amp.gain.setValueAtTime(0.00001, t)
    amp.gain.exponentialRampToValueAtTime(Math.max(0.0001, volume), t + 0.009)
    amp.gain.exponentialRampToValueAtTime(0.00001, t + length)
    amp.connect(stereo).connect(this.bus)
    const osc = c.createOscillator()
    osc.frequency.setValueAtTime(freq, t)
    osc.frequency.exponentialRampToValueAtTime(freq * ratio, t + length * 0.65)
    osc.connect(amp)
    osc.start(t)
    osc.stop(t + length)
  }
  sample(type: Material, volume: number, delay = 0, stereo?: number) {
    if (!this.ctx || !this.bus || !volume) return
    const c = this.ctx
    const bank = this.bank.get(type) ?? []
    if (bank.length < 4) bank.push(strike(c, type))
    this.bank.set(type, bank)
    const node = c.createBufferSource(),
      gain = c.createGain(),
      pan = c.createStereoPanner()
    node.buffer = bank[Math.floor(Math.random() * bank.length)]
    node.playbackRate.value = 0.88 + 0.24 * Math.random()
    gain.gain.value = volume
    pan.pan.value = stereo ?? Math.random() * 0.25 - 0.125
    node.connect(gain).connect(pan).connect(this.bus)
    node.start(c.currentTime + delay)
  }
  play(kind?: Kind | 'Tile', drag = false) {
    if (!this.ctx || this.options.mute || !this.options.build) return
    if (drag && this.ctx.currentTime - this.last < 0.209) return
    this.last = this.ctx.currentTime
    const gain = this.options.build * (drag ? 0.036 : 0.211)
    if (!kind) {
      this.sample('wood', gain * 0.23)
      return
    }
    const type: Material =
      kind === 'Tile'
        ? 'tile'
        : kind === 'Pond'
          ? 'water'
          : ['Tree', 'Blossom', 'Rose', 'Flowers', 'Erase'].includes(kind)
            ? 'leaf'
            : kind === 'Fence' || kind === 'Cottage'
              ? 'wood'
              : kind === 'Stone'
                ? 'gravel'
                : ['Wall', 'Rock', 'Tower'].includes(kind)
                  ? 'stone'
                  : 'soil'
    this.sample(type, gain)
    if (!drag && type === 'stone') this.sample('gravel', gain * 0.68, 0.064)
    if (!drag && kind === 'Cottage') this.sample('gravel', gain * 0.23, 0.151)
  }
  bell() {
    for (const [i, f] of [659, 988, 1318].entries()) this.note(f, 2.6, 0.2 * this.options.timer, i * 0.28)
  }
}
