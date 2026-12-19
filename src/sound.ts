import type { Settings } from './storage'
import type { Kind } from './world'
export class Sound {
  ctx?: AudioContext
  bus?: GainNode
  breeze?: GainNode
  noise?: AudioBuffer
  constructor(public options: Settings) {}
  start() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume()
      return
    }
    const c = (this.ctx = new AudioContext())
    this.bus = c.createGain()
    this.bus.connect(c.destination)
    const noise = (this.noise = c.createBuffer(1, c.sampleRate * 4, c.sampleRate))
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    const breeze = (this.breeze = c.createGain())
    breeze.connect(this.bus)
    const wind = c.createBufferSource()
    wind.buffer = noise
    wind.loop = true
    const filter = c.createBiquadFilter()
    filter.frequency.value = 490
    const swell = c.createOscillator(),
      depth = c.createGain()
    swell.frequency.value = 0.084
    depth.gain.value = 205
    swell.connect(depth).connect(filter.frequency)
    swell.start()
    wind.connect(filter).connect(breeze)
    wind.start()
    this.adjust()
    setInterval(() => {
      if (document.hidden || !this.options.nature || Math.random() > 0.56) return
      const pitch = 1660 + Math.random() * 650,
        pan = Math.random() * 2 - 1
      for (let i = 0; i < 3; i++)
        this.note(pitch + i * 92, 0.13, this.options.nature * 0.054, i * 0.18, 1.32, false, pan)
    }, 4900)
  }
  adjust() {
    if (!this.ctx) return
    this.bus!.gain.setTargetAtTime(this.options.mute ? 0 : this.options.master, this.ctx.currentTime, 0.04)
    this.breeze!.gain.setTargetAtTime(this.options.nature * 0.23, this.ctx.currentTime, 0.1)
  }
  note(freq: number, length: number, volume: number, delay = 0, ratio = 1, noise = false, pan = 0) {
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
    if (noise) {
      const src = c.createBufferSource(),
        filter = c.createBiquadFilter()
      src.buffer = this.noise!
      filter.type = 'bandpass'
      filter.frequency.value = freq
      src.connect(filter).connect(amp)
      src.start(t, Math.random())
      src.stop(t + length)
    } else {
      const osc = c.createOscillator()
      osc.frequency.setValueAtTime(freq, t)
      osc.frequency.exponentialRampToValueAtTime(freq * ratio, t + length * 0.65)
      osc.connect(amp)
      osc.start(t)
      osc.stop(t + length)
    }
  }
  play(kind?: Kind) {
    const gain = this.options.build
    if (!kind) {
      this.note(510, 0.094, 0.087 * gain, 0, 0.8)
      return
    }
    const leaf = ['Tree', 'Rose', 'Flowers', 'Blossom', 'Erase'].includes(kind),
      wood = kind === 'Fence' || kind === 'Cottage',
      water = kind === 'Pond'
    for (let i = 0; i < 3; i++) {
      const offset = i * 0.069,
        pitch = (water ? 360 : leaf ? 1400 : wood ? 213 : 106) * (0.83 + Math.random() * 0.34)
      this.note(pitch * 2.7, 0.31, gain * 0.32, offset, 1, true)
      if (!leaf) this.note(pitch, 0.16, gain * 0.18, offset, water ? 1.92 : 0.67)
    }
  }
  bell() {
    for (const [i, f] of [659, 988, 1318].entries()) this.note(f, 2.6, 0.2 * this.options.timer, i * 0.28)
  }
}
