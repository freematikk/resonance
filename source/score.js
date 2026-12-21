// Rooms 13–20. Each copy of the traveling score owns its filters and scheduled
// sources. Closing a door silences future echoes as well as the current notes.
;(() => {
  'use strict'
  const { PI, sin, cos, floor, log2, abs, max, min } = Math
  const clip = (x) => max(0, min(1, x))
  const pan = (x) => max(-1, min(1, x))
  const mix = (a, b, t) => a + (b - a) * t
  const mod = (x, n) => ((x % n) + n) % n
  const ease = (a, b, t) => {
    const x = clip((t - a) / (b - a))
    return x * x * (3 - 2 * x)
  }
  // Harmonic fingerprints for small excerpts of the ten original worlds.
  // The first world is a pure sine. The last is the lyre from Genesis.
  const colors = [
    [],
    [1],
    [1, 0.13],
    [1, 0.21, 0.1],
    [1, 0.43, 0.25, 0, 0.13, 0, 0.06],
    [1, 0.29, 0, 0.16],
    [1, 0.33, 0.21],
    [1, 0.36],
    [1, 0.18, 0.31],
    [1, 0.51, 0.28, 0, 0.19],
    [1, 0.48, 0.18],
  ]
  const names = ['Echo', 'Veil', 'Stardust', 'Choir', 'Flyby']
  const chapters = ['Canyon', 'Passage', 'Stardust', 'Choir', 'Eclipse', 'City', 'Home']
  const stages = [0, 4, 8, 12, 20, 24, 28]

  // Home follows the same arrangement each time. Anchoring its clock to
  // release keeps the melody, eclipse and grain sequence independent of
  // how long the listener stayed in a previous gallery.
  function describe(s, galleryScore, memoryPitch) {
    const j = s.journey
    const home = s.room === 20,
      age = home ? j.home.age : -1
    const playing = home && age >= 0
    const beat = playing ? age * 2 - 24 : j.beat
    const phase = beat - floor(beat),
      step = mod(floor(beat), 16)
    const time = mod(beat, 16) / 16
    const pair = j.pair,
      light = j.light,
      blend = j.blend
    const pitches = s.memories.map((p) => memoryPitch(p.x) * j.transpose)
    // Reserve an audible share for the source under the veil or in transit.
    const balance = s.room === 14 || s.room === 15 ? min(0.76, blend) : blend
    const links = pair.map((id, i) => ({
      id,
      pan: i ? 0.52 : -0.52,
      gain: i ? balance : 1 - balance,
    }))
    const song = {
      room: 12,
      pair,
      links,
      memories: s.memories,
      time,
      travel: time * 8,
      x: 0.5 + log2(j.transpose),
      y: 1 - light,
      fusion: { mix: j.merge },
    }
    const gallery = galleryScore(song)
    const portrait =
      balance > 0.76 && (home || s.room === 19)
        ? galleryScore({ ...song, links: links.map((v, i) => ({ ...v, gain: i ? 0.76 : 0.24 })) })
        : gallery
    const [first, second] = gallery.parts
    // A weighted pitch center, using each star's intensity and each partner's
    // place in the scale. It holds steady when the phrase wraps.
    let sum = 0,
      weight = 0
    pitches.forEach((hz, i) => {
      const w = 1.5 - s.memories[i].y
      sum += log2(hz) * w
      weight += w
    })
    const profile = mix(pair[0], pair[1], blend)
    const homeHz = 2 ** (sum / weight + (profile - 5.5) / 36 + (j.merge - 0.5) / 12)
    const category = playing ? stages.filter((t) => t <= age).length - 1 : 6
    const singers = j.singers.map((v, i) => {
      const n = mod(step - i * j.lag, 16)
      // Inside Home the entire round is introduced first, then the
      // listener's saved eclipse occludes its voices in succession.
      const shade = playing ? ease(20 + i * 0.46, 21 + i * 0.46, age) : 1
      const level = mix(1, v.level, shade)
      const path =
        playing && j.path?.length ? j.path[floor(((n + phase) / 16) * (j.path.length - 1))] : v
      return {
        step: n,
        hz: pitches[n],
        pan: pan(1.85 * (path.x - 0.5)),
        level,
        accent: 1 - s.memories[n].y,
        height: path.y,
      }
    })
    const leader = singers.reduce((a, b) => (b.level > a.level ? b : a))
    const delay = (2 * j.gap) / 343
    let veil = j.veil,
      scatter = j.scatter,
      fly = j.fly
    if (playing) {
      const pass = clip((age - 4) / 4)
      const dir = j.lastDirection || j.fly.dir || 1
      const x = (pass * 2 - 1) * 1.12 * dir
      const speed = (j.speed * dir * x) / Math.hypot(x, j.fly.y)
      fly = { x, y: j.fly.y, ratio: 343 / (343 + speed) }
      if (age < 9) veil = mix(0.6 + 0.4 * j.veil, 0, ease(4, 7, age))
      if (age < 13) scatter = (0.78 + 0.22 * j.scatter) * ease(7.5, 10, age)
    }
    const cutoff = Math.round(16000 * (124 / 16000) ** veil)
    const movingHz = first.hz * fly.ratio
    const foreground = blend > 0.5 ? second.hz : first.hz
    const lead = [foreground, first.hz, foreground, leader.hz, movingHz]
    let hz =
      s.room === 15 ? movingHz : s.room === 14 ? first.hz : s.room >= 17 ? leader.hz : foreground
    const layers = j.city.layers || []
    const district = layers.reduce((best, a, i) => (a.gain > layers[best].gain ? i : best), 0)
    if (s.room === 19) hz = lead[district]
    if (home)
      hz = [
        foreground,
        age > 5.2 ? movingHz : first.hz,
        foreground,
        leader.hz,
        leader.hz,
        lead[district],
        homeHz,
      ][category]
    return {
      hz,
      hz2: second.hz,
      baseHz: first.hz,
      movingHz,
      delay,
      cutoff,
      scatter,
      fly,
      phase,
      step,
      beat,
      phrase: pitches,
      singers,
      homeHz,
      section: chapters[category],
      song,
      gallery,
      portrait,
      age,
      playing,
      light,
      blend,
    }
  }

  // A short looping recording of one modeled oscillator. Real buffer slices
  // with independent windows, start points and playback rates make the dust.
  const tables = new Map()
  function table(ctx, id) {
    if (!tables.has(id)) {
      const n = 512,
        b = ctx.createBuffer(1, n, ctx.sampleRate)
      const data = b.getChannelData(0),
        coefficients = colors[id]
      const norm = coefficients.reduce((a, b) => a + b, 0)
      for (let k = 0; k < n; k++)
        for (let h = 0; h < coefficients.length; h++) {
          data[k] += (coefficients[h] * sin((2 * PI * (h + 1) * k) / n)) / norm
        }
      tables.set(id, b)
    }
    return tables.get(id)
  }
  const windowCurve = Float32Array.from({ length: 65 }, (_, i) => sin((PI * i) / 64) ** 2)
  // Deterministic pitch and pan scatter; resetting Home replays the same dust.
  function random(k) {
    let n = Math.imul(k + 43287, 0x45d9f3b)
    n = Math.imul(n ^ (n >>> 16), 0x45d9f3b)
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296
  }

  class Instrument {
    constructor(ctx, bus, s, m) {
      this.ctx = ctx
      this.start = ctx.currentTime
      this.levels = []
      this.positions = []
      this.room = s.room
      this.reset = s.journey.reset
      this.tones = new Map()
      this.clips = new Set()
      this.seen = new WeakSet()
      this.nextGrain = null
      this.nextEcho = null
      this.output = ctx.createGain()
      this.output.gain.value = 0
      this.output.connect(bus)
      this.output.gain.setTargetAtTime(1, ctx.currentTime, 0.008)
      this.routes = names.map(() => {
        const gain = ctx.createGain(),
          stereo = ctx.createStereoPanner()
        gain.gain.value = 0
        gain.connect(stereo).connect(this.output)
        return { gain, stereo }
      })
      this.filter = ctx.createBiquadFilter()
      this.filter.type = 'lowpass'
      this.filter.frequency.value = m.cutoff
      this.filter.Q.value = -3
      this.filter.connect(this.routes[1].gain)
    }
    close() {
      const now = this.ctx.currentTime
      this.output.gain.setTargetAtTime(0, now, 0.008)
      for (const { osc } of this.tones.values()) osc.stop(now + 0.09)
      for (const source of this.clips) source.stop(now + 0.09)
      // No self-sustaining feedback loops. All sources have finite lifetimes.
      const sink = this.output
      setTimeout(() => sink.disconnect(), 160)
    }
    // Sustained portions share anti-click envelopes. A singer gets two
    // slots so its previous vowel releases while the next note begins.
    tone(id, target, hz, amp, position, attack = 0.035, glide = 0.027) {
      const ctx = this.ctx,
        now = ctx.currentTime
      let v = this.tones.get(id)
      if (!v) {
        const osc = ctx.createOscillator(),
          env = ctx.createGain(),
          stereo = ctx.createStereoPanner()
        osc.frequency.value = hz
        env.gain.value = 0
        stereo.pan.value = pan(position)
        osc.connect(env).connect(stereo).connect(target)
        osc.start()
        this.tones.set(id, (v = { osc, env, stereo }))
      }
      if (v.pitch !== hz) {
        v.osc.frequency.setTargetAtTime(
          hz,
          now,
          v.release != null && now - v.release > 0.1 ? 0.002 : glide,
        )
        v.pitch = hz
      }
      if (v.amp !== amp || v.release != null) {
        v.env.gain.setTargetAtTime(amp, now, attack)
        v.amp = amp
      }
      if (v.pan !== position) v.stereo.pan.setTargetAtTime(pan(position), now, 0.023)
      v.pan = position
      v.release = null
      v.used = true
    }
    clip(target, id, when, hz, level, position, duration, offset = 0, grain = false) {
      const c = this.ctx
      const src = c.createBufferSource(),
        gain = c.createGain(),
        stereo = c.createStereoPanner()
      src.buffer = table(c, id)
      src.loop = true
      src.playbackRate.value = hz * src.buffer.duration
      stereo.pan.value = pan(position)
      const shape = c.createGain()
      gain.gain.value = level
      shape.gain.value = 0
      if (grain) shape.gain.setValueCurveAtTime(windowCurve, when, duration)
      else {
        shape.gain.setValueAtTime(0, when)
        shape.gain.linearRampToValueAtTime(1, when + 0.008)
        shape.gain.exponentialRampToValueAtTime(0.0001, when + duration)
      }
      src.connect(shape).connect(gain).connect(stereo).connect(target)
      this.clips.add(src)
      src.onended = () => {
        this.clips.delete(src)
        src.disconnect()
        shape.disconnect()
        gain.disconnect()
        stereo.disconnect()
      }
      src.start(when, offset * src.buffer.duration)
      src.stop(when + duration + 0.002)
    }
    echo(m, when, delay, power) {
      // Both starts use one Web Audio timestamp. Neither the display frame
      // rate nor a later change of cliff distance can move a scheduled return.
      const target = this.routes[0].gain
      m.gallery.parts.forEach(({ id, hz, gain }, i) => {
        if (!gain) return
        const side = i ? 0.28 : -0.28
        this.clip(target, id, when, hz, power * gain, side, 0.185)
        this.clip(target, id, when + delay, hz, power * gain * 0.66, -side * 2.45, 0.185)
      })
    }
    grains(s, m, time) {
      const j = s.journey,
        amount = m.scatter
      if (amount < 0.01) {
        this.nextGrain = null
        return
      }
      const c = this.ctx,
        rate = 36
      if (this.nextGrain == null || this.nextGrain < time * rate - 2)
        this.nextGrain = Math.ceil(time * rate)
      while (this.nextGrain < rate * (time + 0.1)) {
        const k = this.nextGrain++
        const onset = c.currentTime + 0.012 + max(0, k / rate - time)
        const part = m.gallery.parts[random(7 * k) < m.blend ? 1 : 0]
        const spread = (random(7 * k + 1) - 0.5) * 1.66
        const pitch = random(7 * k + 2)
        const ratio = pitch < 0.49 ? 1 : pitch < 0.68 ? 1.5 : pitch < 0.88 ? 2 : 0.5
        const cents = amount * ((random(7 * k + 3) - 0.5) * 58 + (0.5 - j.focus.y) * 84)
        const hz = part.hz * ratio * 2 ** (cents / 1200)
        const duration = 0.05 + 0.062 * random(7 * k + 4)
        const level =
          0.16 *
          amount *
          (0.52 + 0.48 * random(7 * k + 5)) *
          (ratio > 1 ? 0.54 + 0.46 * m.light : 1)
        const position = (j.focus.x - 0.5) * 1.35 + spread * amount
        this.clip(
          this.routes[2].gain,
          part.id,
          onset,
          hz,
          level,
          position,
          duration,
          random(7 * k + 6),
          true,
        )
      }
    }
    choir(s, m) {
      const j = s.journey
      const dest = this.routes[3].gain
      for (const [i, v] of m.singers.entries()) {
        if (!v.level) continue
        const key = 'choir' + i + '-' + (v.step % 2) + '-'
        const p = i % 2 ? m.blend : 1 - m.blend
        const color = colors[j.pair[i % 2]]
        const intensity = (0.67 + 0.33 * v.accent) * (0.69 + 0.31 * p)
        const env = 0.63 + 0.37 * sin(PI * (m.phase + 0.22)) ** 2
        const amp = 0.109 * v.level * intensity * env
        const bright = (0.21 + 0.79 * m.light) * (0.45 + 0.55 * (1 - v.height))
        this.tone(key + 'vowel', dest, v.hz, amp, v.pan, 0.023)
        this.tone(
          key + 'formant',
          dest,
          v.hz * 2,
          amp * bright * (0.19 + (color[1] || 0)),
          v.pan,
          0.047,
        )
        this.tone(
          key + 'air',
          dest,
          v.hz * 3,
          amp * bright * (0.13 + 0.17 * j.merge + (color[2] || 0)),
          v.pan,
          0.034,
        )
      }
    }
    portraits(m, index, playGallery) {
      const fly = index === 4
      const { x, y, ratio } = m.fly
      const crossing = pan(x * 0.96)
      const distance = Math.hypot(x, y)
      const presence = fly ? 0.55 + 0.62 / (1 + distance * distance * 4) : 1
      const route = this.routes[index].gain
      const first = fly ? route : this.filter
      if (!fly && this.lastCutoff !== m.cutoff) {
        this.filter.frequency.setTargetAtTime(m.cutoff, this.ctx.currentTime, 0.019)
        this.lastCutoff = m.cutoff
      }
      // Use the actual Observatory portraits. In Flyby the approaching
      // instrument moves as a unit, including each of its partials.
      playGallery(m.song, m.portrait, (id, hz, amp, position, wet, glide, attack) => {
        if (id.startsWith('joined-')) return
        const moving = id.includes('-0:')
        const out = moving ? first : route
        if (moving && fly) {
          position = crossing + 0.21 * (position + 0.52) * (1 - abs(crossing))
          hz *= ratio
          glide = 0.012
        }
        this.tone(index + id, out, hz, amp * (moving ? presence : 0.78), position, attack, glide)
      })
      // A thin bright rim on the first source makes the action of the
      // lowpass audible even for a world whose portrait is a single sine.
      const a = m.portrait.parts[0]
      const envelope = (0.4 + 0.6 * m.light) * (0.7 + 0.3 * cos((m.beat * PI) / 2))
      const hz = fly ? m.movingHz : a.hz,
        location = fly ? crossing : a.pan
      const lift = 0.05 * a.gain * presence * envelope
      this.tone(index + '-rim', first, 3 * hz, lift, location, 0.026, fly ? 0.012 : 0.028)
      this.tone(index + '-halo', first, 5 * hz, lift * 0.52, location, 0.036, fly ? 0.012 : 0.028)
    }
    canyon(s, m, time) {
      const now = this.ctx.currentTime
      const j = s.journey,
        manual = s.room === 13
      const target = this.routes[0].gain
      for (const [i, a] of m.gallery.parts.entries()) {
        // Quiet sustained glass beneath the sharply separated transients.
        const gain = (manual ? 0.031 : 0.071) * a.gain * (0.86 + 0.14 * cos((m.beat * PI) / 4 + i))
        this.tone('wall' + i, target, a.hz, gain, a.pan)
        this.tone('wall-h' + i, target, a.hz * 2.002, gain * m.light * 0.44, -a.pan)
      }
      if (manual) {
        for (const pulse of j.pulses)
          if (!this.seen.has(pulse)) {
            this.seen.add(pulse)
            pulse.audioAt = now + 0.012
            this.echo(m, pulse.audioAt, (2 * pulse.gap) / 343, 0.29)
          }
      } else {
        // The City sounds its own call every four beats of the Home score.
        if (this.nextEcho == null || this.nextEcho < time - 0.15)
          this.nextEcho = Math.ceil((time - 0.1) / 2) * 2
        if (this.nextEcho <= time + 0.11 && (!m.playing || this.nextEcho !== 4)) {
          this.echo(m, now + 0.012 + max(0, this.nextEcho - time), m.delay, 0.24)
          this.nextEcho += 2
        }
      }
    }
    dust(s, m, time) {
      const { focus } = s.journey
      for (const [i, a] of m.gallery.parts.entries()) {
        const dest = this.routes[2].gain
        // At the centre the stronger partner sings one clear pitch.
        // Its companion comes into focus in the cloud as the hand moves.
        const lead = i === (m.blend > 0.5 ? 1 : 0)
        const strength = mix(lead ? 1 : 0, a.gain, ease(0, 0.38, m.scatter))
        const level = 0.212 * strength * (1 - m.scatter)
        const location = 1.48 * (focus.x - 0.5) + 0.28 * a.pan * m.scatter
        this.tone('focus' + i, dest, a.hz, level, location)
        this.tone(
          'focus-h' + i,
          dest,
          a.hz * 2,
          level * m.light * (colors[a.id][1] || 0.04),
          location,
        )
      }
      this.grains(s, m, time)
    }
    resolve(s, m) {
      const charge = s.journey.home.charge
      const age = m.age
      const tail = m.playing ? ease(27.65, 30.65, age) : 1
      const glow = m.playing ? ease(25.5, 28, age) * (1 - tail) : charge
      const base = m.homeHz
      this.tone('home', this.output, base, 0.186 * tail, 0, 0.072)
      if (glow > 0) {
        const sweep = sin(PI * glow) * 0.43
        this.tone('home-low', this.output, base / 2, 0.076 * glow, -sweep, 0.11)
        this.tone('home-left', this.output, base * 1.5, 0.047 * glow, sweep, 0.08)
        this.tone('home-high', this.output, base * 2, 0.033 * glow * m.light, -0.67, 0.13)
        this.tone('home-right', this.output, base * 3.002, 0.023 * glow, 0.67, 0.09)
      }
    }
    play(s, m, playGallery) {
      const j = s.journey,
        now = this.ctx.currentTime
      const time = m.playing ? m.age : now - this.start
      // Crossfade between the same four instruments that can be approached
      // individually in the City. Only the last pass uses the saved street mix.
      const gains = [0, 0, 0, 0, 0]
      const pans = [0, 0, 0, 0, 0]
      let city = 0
      if (s.room === 20) {
        this.resolve(s, m)
        if (m.playing) {
          const veil = ease(3.35, 4.65, time)
          const fly = ease(4.65, 5.78, time)
          const dust = ease(7.55, 8.64, time)
          const choir = ease(11.52, 12.42, time)
          const street = ease(23.4, 24.6, time)
          gains[0] = 1 - veil
          gains[1] = veil * (1 - fly)
          gains[4] = fly * (1 - dust)
          gains[2] = dust * (1 - choir)
          gains[3] = choir * (1 - street)
          city = street * (1 - ease(27.62, 29.75, time))
        }
      } else if (s.room === 19) city = 1
      else gains[[0, 1, 4, 2, 3, 3][s.room - 13]] = 1
      if (city > 0) {
        const layers = j.city.layers
        const total = layers.reduce((sum, a) => sum + a.gain, 0)
        const weight = city / max(0.88, total * 0.84)
        layers.forEach(({ gain, pan }, i) => {
          gains[i] += gain * weight
          pans[i] = pan * city
        })
      }
      this.routes.forEach(({ gain, stereo }, i) => {
        if (this.levels[i] !== gains[i])
          gain.gain.setTargetAtTime(gains[i], now, this.levels[i] == null ? 0.004 : 0.035)
        if (this.positions[i] !== pans[i]) stereo.pan.setTargetAtTime(pan(pans[i]), now, 0.036)
      })
      this.levels = gains
      this.positions = pans
      if (gains[0] > 0) this.canyon(s, m, time)
      else this.nextEcho = null
      if (gains[1] > 0) this.portraits(m, 1, playGallery)
      if (gains[4] > 0) this.portraits(m, 4, playGallery)
      if (gains[2] > 0) this.dust(s, m, time)
      else this.nextGrain = null
      if (gains[3] > 0) this.choir(s, m)
      for (const [key, v] of this.tones) {
        if (v.used) v.used = false
        else if (v.release == null) {
          v.env.gain.setTargetAtTime(0, now, 0.027)
          v.release = now
        } else if (now - v.release > 0.93) {
          v.osc.stop()
          v.osc.disconnect()
          v.env.disconnect()
          v.stereo.disconnect()
          this.tones.delete(key)
        }
      }
    }
  }
  let active
  function leave() {
    if (active) active.close()
    active = null
  }
  function perform(s, m, ctx, bus, playGallery) {
    if (
      !active ||
      active.ctx !== ctx ||
      active.reset !== s.journey.reset ||
      active.room !== s.room
    ) {
      leave()
      active = new Instrument(ctx, bus, s, m)
    }
    active.play(s, m, playGallery)
  }
  window.JourneyScore = { describe, perform, leave }
})()
