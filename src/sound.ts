import type { Settings } from './storage'
import type { Kind } from './world'
type Material = 'soil' | 'stone' | 'wood' | 'leaf' | 'water' | 'gravel'
// Modes measured in Hz and decay in seconds. A short random excitation
// followed by smaller impacts forms each sample, generated once per variant.
function strike(ctx: AudioContext, material: Material) {
  const modes = {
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
  breeze?: GainNode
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
    const noise = c.createBuffer(1, c.sampleRate * 8, c.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    const breeze = (this.breeze = c.createGain())
    breeze.connect(this.bus)
    const wind = c.createBufferSource()
    wind.buffer = noise
    wind.loop = true
    const filter = c.createBiquadFilter()
    filter.frequency.value = 338
    const swell = c.createOscillator(),
      depth = c.createGain()
    swell.frequency.value = 0.052
    depth.gain.value = 121
    swell.connect(depth).connect(filter.frequency)
    swell.start()
    wind.connect(filter).connect(breeze)
    wind.start()
    this.adjust()
    setInterval(() => {
      if (document.hidden || !this.options.nature || Math.random() > 0.56) return
      const pitch = 1660 + Math.random() * 650,
        pan = Math.random() * 2 - 1
      for (let i = 0; i < 1 + Math.random() * 3; i++)
        this.note(
          pitch * (0.86 + 0.26 * Math.random()),
          0.18 + Math.random() * 0.12,
          this.options.nature * 0.031,
          i * 0.237,
          0.82 + Math.random() * 0.58,
          pan,
        )
    }, 7100)
  }
  adjust() {
    if (!this.ctx) return
    this.bus!.gain.setTargetAtTime(this.options.mute ? 0 : this.options.master, this.ctx.currentTime, 0.04)
    this.breeze!.gain.setTargetAtTime(this.options.nature * 0.098, this.ctx.currentTime, 0.1)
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
  sample(type: Material, volume: number, delay = 0) {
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
    pan.pan.value = Math.random() * 0.25 - 0.125
    node.connect(gain).connect(pan).connect(this.bus)
    node.start(c.currentTime + delay)
  }
  play(kind?: Kind, drag = false) {
    if (!this.ctx || this.options.mute || !this.options.build) return
    if (drag && this.ctx.currentTime - this.last < 0.209) return
    this.last = this.ctx.currentTime
    const gain = this.options.build * (drag ? 0.052 : 0.24)
    if (!kind) {
      this.sample('wood', gain * 0.23)
      return
    }
    const type: Material =
      kind === 'Pond'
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
