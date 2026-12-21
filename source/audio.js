// Shared score for the visuals, readouts and synthesizer. No audio context is
// created until a gesture calls start(). All pitches below are in hertz.
;(() => {
  'use strict'
  const { PI, sin, cos, hypot, exp } = Math
  const pitch = (x) => 110 * 4 ** x
  const speakers = [
    [-4, -1, 196],
    [0, -5, 293.66],
    [4, -1, 392],
  ]
  const stages = ['Rise', 'Drift', 'Crest', 'Return']
  const arc = [220, 330, 275, 440, 220]
  const branches = [
    { name: 'Glass', notes: [1, 1.5, 2, 2.5, 2.25, 2, 1.5, 1.125] },
    { name: 'Tide', notes: [1.125, 1.5, 2, 1] },
    { name: 'Ember', notes: [1, 1, 1.5, 2, 1, 2.5, 2.25, 1.5, 2, 1.5, 1, 1.125] },
  ]
  const orbitCounts = [2, 3, 5, 7]
  const orbitRatios = [1, 1.5, 2, 2.5]
  const scale = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2, 9 / 4, 5 / 2, 3, 10 / 3, 4]
  const memoryPitch = (x) => 110 * scale[Math.round(10 * x)]
  const bands = [1, 2, 3, 5]

  // Short musical portraits of the first ten galleries. Their clocks stay
  // aligned even while a gallery is out of earshot.
  function galleryScore(s) {
    const fusion = s.room === 12
    const mix = fusion ? (s.fusion?.mix ?? 0) : 0
    const t = s.time % 1
    const transpose = fusion ? 2 ** (s.x - 0.5) : 1
    const brightness = fusion ? 1 - s.y : 0.58
    const root = 165 * transpose
    const beat = t * 16
    const bar = Math.floor(t * 4)
    const memory = s.memories?.length
      ? s.memories[Math.floor(t * s.memories.length)]
      : { x: 0.5, y: 0.5 }
    const pitches = [
      0,
      220,
      275,
      speakers[0][2],
      describe({ room: 4, time: t, y: 0.5 }).hz,
      220 * branches[0].notes[Math.floor(t * 8)],
      330,
      165,
      247.5,
      110,
      memoryPitch(memory.x),
    ]
    const links = s.links || []
    const selected =
      fusion && s.pair
        ? s.pair.map(
            (id, i) => links.find((link) => link.id === id) || { id, gain: 1, pan: i ? 0.7 : -0.7 },
          )
        : links.slice(0, 3)
    // A soft floor lets distant worlds fall away instead of bringing a lone
    // whisper up to full volume. The total voice weight never exceeds one.
    const total = selected.reduce((sum, link) => sum + link.gain, 0)
    const norm = hypot(0.26, total)
    const parts = selected.map(({ id, gain, pan }, i) => {
      const native = pitches[id] * transpose
      const locked = root * (i === 0 ? [1, 1.25, 1.125, 1][bar] : [1.5, 5 / 3, 1.5, 1.5][bar])
      const hz = native * (locked / native) ** mix
      return { id, hz, native, pan, gain: gain / norm }
    })
    return {
      hz: parts[0]?.hz ?? 0,
      hz2: parts[1]?.hz ?? 0,
      root,
      mix,
      parts,
      brightness,
      beat,
      phase: beat % 1,
      accent: 1 - memory.y,
      level: total / norm,
    }
  }

  function describe(s) {
    const { room, x, y, z, yaw, time, branch } = s
    if (room >= 13) return JourneyScore.describe(s, galleryScore, memoryPitch)
    if (room === 11 || room === 12) return galleryScore(s)
    if (room === 1) return { hz: pitch(x) }
    if (room === 2) return { hz: pitch(x), hz2: pitch(1 - y) }
    if (room === 3) {
      const sources = speakers.map(([sx, sz, hz]) => {
        const dx = sx - x,
          dz = sz - z,
          d = hypot(dx, dz)
        // Right and forward components in the listener's frame. Softening
        // the distance near zero keeps a walk through a source continuous.
        const norm = hypot(d, 0.65)
        const pan = (dx * cos(yaw) + dz * sin(yaw)) / norm
        const front = (dx * sin(yaw) - dz * cos(yaw)) / norm
        return { x: sx, z: sz, hz, pan, front, gain: 1 / (1 + (d / 3.4) ** 2) }
      })
      const closest = sources.reduce((a, b) => (a.gain >= b.gain ? a : b))
      return { hz: closest.hz, sources }
    }
    if (room === 4) {
      const t = Math.min(3.999999, time * 4)
      const k = Math.floor(t)
      const ease = (1 - cos(PI * (t - k))) / 2
      const hz = arc[k] * (arc[k + 1] / arc[k]) ** ease
      const energy = 0.4 + 0.48 * sin(PI * time) ** 2 + 0.12 * sin(3 * PI * time) ** 2
      return { hz, stage: stages[k], brightness: 1 - y, energy }
    }
    if (room === 6) {
      return { hz: pitch(1 - y), delay: 0.09 + 0.46 * x, phase: (s.travel / 1.6) % 1 }
    }
    if (room === 7) {
      const hz = 82.5 * 4 ** x
      const orbits = (s.gravity || orbitCounts).map((beats, i) => ({
        beats,
        hz: hz * orbitRatios[i],
        phase: ((((s.travel + (s.spin?.[i] || 0) / (2 * PI)) * beats) % 1) + 1) % 1,
        offset: i * 1.9 + 0.23,
        angle: s.travel * 2 * PI + i * 1.9 + 0.23 + (s.spin?.[i] || 0),
      }))
      return { hz, orbits }
    }
    if (room === 8) {
      return {
        hz: pitch(x),
        speed: s.warp?.speed ?? 1 + 7 * (1 - y),
        phase: (s.warp?.phase ?? s.travel) % 1,
      }
    }
    if (room === 9) {
      // A split pair for each of four true harmonics. The two sides trade
      // places as the rotation passes through the exactly tuned midpoint.
      const hz = 110
      const cents = (x - 0.5) * 164
      const tones = bands.flatMap((ratio, i) => {
        const offset = 2 ** ((cents * (0.34 + i * 0.22)) / 1200)
        return [(hz * ratio) / offset, hz * ratio * offset]
      })
      return { hz, tones, detune: Math.abs(cents), spread: 0.25 + (1 - y) * 0.68 }
    }
    if (room === 10) {
      const memories = s.memories?.length ? s.memories : [{ x, y }]
      const phrase = memories.map((p) => memoryPitch(p.x))
      const progress = (time % 1) * phrase.length
      const step = Math.floor(progress)
      return {
        hz: 2 * memoryPitch(x),
        phrase,
        step,
        phase: progress - step,
        note: phrase[step],
        accent: 1 - memories[step].y,
      }
    }
    const { name, notes } = branches[branch]
    const root = pitch(x) * [1, 0.75, 0.5][branch]
    const phrase = notes.map((ratio) => root * ratio)
    const t = (time % 1) * notes.length
    const step = Math.floor(t)
    return { hz: phrase[step], name, step, phase: t - step, phrase, root }
  }

  // All voices share a gently diffused stereo return. The master comes last
  // so that even the previous room's reflections are silenced by mute.
  let ctx, bus, send, master, left, right, fold, wind
  let reference, referenceLevel
  const voices = new Map()
  const targets = new WeakMap()
  function smooth(param, value, seconds) {
    if (targets.get(param) === value) return
    targets.set(param, value)
    param.setTargetAtTime(value, ctx.currentTime, seconds)
  }

  // Finite ramps land exactly on silence or the requested pitch. Interrupt
  // from the current value when a slider is moving faster than the ramp.
  function ramp(param, value, seconds) {
    if (targets.get(param) === value) return
    targets.set(param, value)
    const now = ctx.currentTime
    const current = param.value
    param.cancelScheduledValues(now)
    param.setValueAtTime(seconds ? current : value, now)
    if (seconds) param.linearRampToValueAtTime(value, now + seconds)
  }

  function tune(tuner) {
    const pure = tuner?.mode === 'pure'
    const gain = pure ? 0.14 : tuner?.mode === 'blend' ? 0.055 : 0
    if (gain) {
      const hz = Number.isFinite(tuner.hz) ? Math.max(20, Math.min(2000, tuner.hz)) : 963
      ramp(reference.frequency, hz, referenceLevel.gain.value === 0 ? 0 : 0.035)
    }
    ramp(bus.gain, pure ? 0 : 1, 0.065)
    ramp(referenceLevel.gain, gain, 0.065)
  }

  function buildGraph() {
    fold = wind = undefined
    bus = ctx.createGain()
    send = ctx.createGain()
    master = ctx.createGain()
    master.gain.value = 0
    bus.connect(master)
    // Every room and effect returns through bus. The reference joins only
    // at the master, downstream of those effects and upstream of both meters.
    reference = ctx.createOscillator()
    reference.type = 'sine'
    reference.frequency.value = 963
    referenceLevel = ctx.createGain()
    referenceLevel.gain.value = 0
    reference.connect(referenceLevel).connect(master)
    reference.start()
    master.connect(ctx.destination)
    const split = ctx.createChannelSplitter(2)
    master.connect(split)
    left = ctx.createAnalyser()
    right = ctx.createAnalyser()
    left.fftSize = right.fftSize = 8192
    split.connect(left, 0)
    split.connect(right, 1)

    // Staggered, darkening echoes. No audio files or impulse downloads.
    for (const [delay, pan] of [
      [0.163, -0.6],
      [0.241, 0.6],
      [0.359, 0.15],
    ]) {
      const echo = ctx.createDelay(0.5)
      echo.delayTime.value = delay
      const damp = ctx.createBiquadFilter()
      damp.type = 'lowpass'
      damp.frequency.value = 1750
      damp.Q.value = -3
      const feedback = ctx.createGain()
      feedback.gain.value = 0.39
      const level = ctx.createGain()
      level.gain.value = 0.105
      const spread = ctx.createStereoPanner()
      spread.pan.value = pan
      send.connect(echo).connect(damp).connect(feedback).connect(echo)
      damp.connect(level).connect(spread).connect(bus)
    }
  }

  function voice(id, hz, amp, pan = 0, wet = 0.45, glide = 0.024, attack = 0.028) {
    let v = voices.get(id)
    if (!v) {
      const osc = ctx.createOscillator()
      const env = ctx.createGain()
      const stereo = ctx.createStereoPanner()
      const room = ctx.createGain()
      osc.frequency.value = hz
      env.gain.value = 0
      stereo.pan.value = pan
      room.gain.value = wet
      osc.connect(env).connect(stereo).connect(bus)
      stereo.connect(room).connect(send)
      osc.start()
      v = { osc, env, stereo, room }
      voices.set(id, v)
    }
    if (!v.active && ctx.currentTime - v.released > 0.35) {
      // Previous note has faded. Retune before the new attack.
      smooth(v.osc.frequency, hz, 0.002)
    } else smooth(v.osc.frequency, hz, glide)
    smooth(v.env.gain, amp, attack)
    smooth(v.stereo.pan, pan, 0.032)
    smooth(v.room.gain, wet, 0.055)
    v.active = v.used = true
    return v
  }

  // Stereo ping-pong delay. The signal crosses the room on every repeat.
  // Successive echoes lose high frequencies as well as amplitude.
  function makeFold(seconds) {
    const input = ctx.createGain(),
      output = ctx.createGain()
    const taps = [-0.88, 0.88].map((pan) => {
      const delay = ctx.createDelay(0.65)
      delay.delayTime.value = seconds
      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = 2400
      filter.Q.value = -3
      const stereo = ctx.createStereoPanner()
      stereo.pan.value = pan
      const feedback = ctx.createGain()
      feedback.gain.value = 0.61
      delay.connect(filter).connect(stereo).connect(output)
      filter.connect(feedback)
      return { delay, feedback }
    })
    input.connect(taps[0].delay)
    taps[0].feedback.connect(taps[1].delay)
    taps[1].feedback.connect(taps[0].delay)
    output.gain.value = 0
    output.connect(bus)
    return { input, output, taps }
  }

  function folded(id, hz, amp) {
    const v = voice(id, hz, amp, 0, 0.18, 0.025, 0.011)
    if (!v.echo) {
      v.env.connect(fold.input)
      v.echo = true
    }
  }

  // An independently filtered bed of stereo air, generated entirely here.
  function makeWind() {
    const samples = ctx.createBuffer(2, ctx.sampleRate * 2, ctx.sampleRate)
    for (let side = 0; side < 2; side++) {
      const data = samples.getChannelData(side)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    }
    const noise = ctx.createBufferSource()
    noise.buffer = samples
    noise.loop = true
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = 0.65
    const output = ctx.createGain()
    output.gain.value = 0
    noise.connect(filter).connect(output).connect(bus)
    noise.start()
    return { noise, filter, output }
  }

  function playGallery(s, m, emit = voice) {
    const { root, brightness, mix, phase, beat } = m
    const t = s.travel
    const swing = sin(2 * PI * s.time)
    const shine = 0.22 + 0.78 * brightness
    m.parts.forEach(({ id, hz, native, gain, pan }, index) => {
      if (!gain) return
      // Key by world so that crossing a distance boundary does not swap
      // oscillators, reverse a pan or interrupt a decaying note.
      const key = 'gallery-' + id + (s.room === 12 ? '-' + index : '') + ':'
      const accent = (Math.floor(beat) + index) % 2 === 0 ? exp(-4 * phase) : 0
      const level = gain * (1 - mix * (0.48 - 0.45 * accent))
      function tone(name, ratio, amp, offset = 0, attack = 0.052, wet = 0.56) {
        const position = pan + offset * (1 - Math.abs(pan))
        emit(key + name, hz * ratio, amp * level, position, wet, 0.045, attack)
      }
      switch (id) {
        case 1:
          tone('sine', 1, 0.27, 0, 0.065, 0.08)
          break
        case 2:
          tone('gold', 1, 0.155, 0.5)
          tone('blue', 1.008 + 0.004 * swing, 0.132, -0.5)
          tone('octave', 2, 0.04 * shine)
          break
        case 3:
          speakers.forEach((source, i) => {
            const angle = t * 0.87 + (i * 2 * PI) / 3
            tone(
              'lamp' + i,
              source[2] / speakers[0][2],
              0.098 + 0.057 * cos(angle),
              0.66 * sin(angle),
              0.08,
              0.85,
            )
          })
          break
        case 4: {
          const bow = 0.12 + 0.1 * sin(PI * s.time) ** 2
          tone('bow', 1, bow, 0.4 * swing)
          tone('string', 2, bow * 0.43 * shine, -0.4 * swing)
          tone('light', 5, bow * 0.13 * shine ** 2)
          break
        }
        case 5: {
          const slot = Math.floor(t) % 2
          const bell = exp(-2.3 * (t % 1))
          tone('bell' + slot, 1, 0.054 + 0.208 * bell, slot ? 0.36 : -0.36, 0.014, 1)
          tone('metal' + slot, 2.01, 0.087 * shine * bell ** 2, 0, 0.014, 1)
          tone('glass' + slot, 3.97, 0.037 * shine * bell ** 3, 0, 0.012, 1)
          break
        }
        case 6: {
          const answer = (t / 0.32) % 5
          const pluck = 0.64 ** Math.floor(answer) * exp(-3 * (answer % 1))
          const side = [0, -0.86, 0.86, -0.86, 0.86][Math.floor(answer)]
          tone('echo', 1, 0.05 + 0.22 * pluck, side, 0.015)
          tone('prism', 3.002, 0.072 * shine * pluck, side, 0.012)
          break
        }
        case 7:
          orbitCounts.forEach((n, i) => {
            const cycle = (s.time * n) % 1
            tone(
              'orbit' + i,
              orbitRatios[i],
              (0.17 + exp(-5.5 * cycle)) * (0.124 - i * 0.018),
              0.64 * sin(2 * PI * cycle + i),
              0.017,
            )
          })
          break
        case 8: {
          const pass = (t * 4) % 1
          tone('flight', 1, 0.16)
          tone('motor', 0.5, 0.045 + 0.105 * exp(-4 * pass), 0, 0.015)
          tone(
            'gate',
            2.04 - 0.08 * pass,
            0.07 * shine * sin(PI * pass) ** 2,
            0.86 * sin(4 * PI * t),
            0.018,
          )
          break
        }
        case 9: {
          const split = 0.014 * swing * (1 - mix)
          tone('center', 1, 0.115)
          for (const i of [-1, 1]) {
            tone('choir' + i, 2 + i * split, 0.062, 0.76 * i)
            tone('air' + i, 5 + 3 * i * split, 0.04 * shine, -0.77 * i)
          }
          break
        }
        case 10: {
          const slot = Math.floor(beat) % 2
          const pluck = (0.155 + 0.085 * m.accent) * exp(-2.2 * phase)
          tone('memory' + slot, 1, 0.047 + pluck, 0.45 * swing, 0.018, 0.84)
          // The painted melody still rings above the harmonized lead.
          tone('lyre' + slot, (2 * native) / hz, pluck * 0.5 * shine, -0.45 * swing, 0.018, 0.95)
          tone('strings', root / hz, 0.066, 0, 0.1, 0.91)
          break
        }
      }
      if (mix) tone('glow', 2, mix * 0.042 * shine * (0.45 + accent), 0.38 * swing)
    })
    if (!mix) return
    // A new shared bass and answering arpeggio emerge as the two rhythmic
    // patterns begin to trade accents on alternate half-second pulses.
    const strength = mix ** 1.5 * m.level
    const slot = Math.floor(beat) % 2
    const step = [2, 3, 2.5, 3, 10 / 3, 2.5, 3, 2.25][Math.floor(beat) % 8]
    const ring = exp(-2.9 * phase)
    const pan = (slot ? 0.67 : -0.67) + 0.19 * swing
    emit('joined-bass', root / 2, 0.082 * strength, 0, 0.63, 0.055, 0.14)
    emit('joined-fifth', root * 1.5, 0.046 * strength, -0.53 * swing, 0.85, 0.062, 0.12)
    emit(
      'joined-bell' + slot,
      root * step,
      strength * ring * (0.05 + 0.047 * shine),
      pan,
      1,
      0.03,
      0.016,
    )
    emit(
      'joined-spark' + slot,
      root * step * 2.002,
      strength * ring ** 2 * 0.039 * shine,
      -pan,
      1,
      0.03,
      0.015,
    )
  }

  function perform(s, m) {
    const { hz, hz2, brightness, energy } = m
    if (fold && s.room !== 6) smooth(fold.output.gain, 0, 0.066)
    if (wind && s.room !== 8) {
      smooth(wind.output.gain, 0, 0.036)
      wind.noise.stop(ctx.currentTime + 0.4)
      wind = undefined
    }
    // The traveling score shares the original master, mute and pure tone
    // crossfade. Its delay lines and grain queue are local to one room.
    if (s.room >= 13) return JourneyScore.perform(s, m, ctx, bus, playGallery)
    window.JourneyScore?.leave()
    switch (s.room) {
      case 11:
      case 12:
        playGallery(s, m)
        break
      case 1:
        voice('sine', hz, 0.3, 0, 0)
        break
      case 2: {
        // Gold moves across 8%–92% of the canvas. Cyan stays at 32%.
        const gold = 1.68 * s.x - 0.84,
          gain = s.waveGain ?? 1
        voice('x', hz, 0.19 * gain, gold)
        voice('y', hz2, 0.19 * gain, -0.36)
        voice('x-oct', 2 * hz, 0.026 * gain, gold)
        voice('y-oct', 2 * hz2, 0.026 * gain, -0.36)
        break
      }
      case 3:
        m.sources.forEach(({ hz, gain, pan, front }, i) => {
          const level = 0.32 * gain
          voice('beacon' + i, hz, level, pan, 0.36)
          voice('glint' + i, hz * 2, level * (0.14 + 0.12 * front), pan, 0.6)
          voice('air' + i, hz * 3, level * (0.07 + 0.06 * front), pan, 0.6)
        })
        break
      case 4: {
        const amp = 0.26 * energy,
          bright = amp * brightness
        const pan = 0.48 * sin(2 * PI * s.time)
        voice('bow', hz, amp, pan, 0.65)
        voice('string', hz * 2, bright * 0.43, -pan, 0.85)
        voice('edge', hz * 3, bright * 0.25, pan, 0.85)
        voice('light', hz * 5, bright * brightness * 0.13, -pan, 0.85)
        voice('halo', hz * 7, bright * brightness * 0.06, 0, 0.85)
        break
      }
      case 5: {
        const t = m.phase
        const slot = m.step % 2
        const pan = slot ? 0.37 : -0.37
        // Alternate note slots so each attack overlaps the previous release.
        if (s.branch === 0) {
          voice('bell' + slot, hz, 0.27 * exp(-2.3 * t), pan, 1, 0.026, 0.012)
          voice('metal' + slot, hz * 2.01, 0.075 * exp(-5 * t), -pan, 1, 0.026, 0.01)
          voice('chime' + slot, hz * 3.97, 0.035 * exp(-8 * t), pan, 1, 0.026, 0.01)
          voice('glass-bed', m.root * 0.5, 0.056, 0, 0.6)
        } else if (s.branch === 1) {
          const swell = 0.11 + 0.09 * sin(t * PI)
          voice('swell' + slot, hz, swell, pan, 0.83, 0.024, 0.15)
          voice('fifth' + slot, hz * 1.5, swell * 0.56, -pan, 0.85, 0.024, 0.17)
          voice('drone', m.root * 0.5, 0.085, 0, 0.7)
        } else {
          const offbeat = m.step % 3 === 1
          const beat = offbeat ? 0.14 * exp(-3 * t) : 0.3 * exp(-1.65 * t)
          voice('pulse' + slot, hz, beat, pan * 0.44, 0.4, 0.024, 0.014)
          voice('reed' + slot, hz * 2, beat * 0.42, -pan, 0.42, 0.024, 0.017)
          voice('wood' + slot, hz * 3, beat * 0.23 * exp(-3 * t), pan, 0.55, 0.024, 0.012)
        }
        break
      }
      case 6: {
        if (!fold) fold = makeFold(m.delay)
        for (const { delay } of fold.taps) smooth(delay.delayTime, m.delay, 0.075)
        smooth(fold.output.gain, 0.56, 0.025)
        const mix = 1 - 0.38 * (s.refraction?.open || 0),
          pluck = exp(-14 * m.phase)
        folded('fold-root', hz, ((s.active ? 0.1 : 0.043) + 0.204 * pluck) * mix)
        folded('fold-wood', hz * 2, 0.087 * mix * pluck ** 1.5)
        folded('fold-crystal', hz * 3.002, 0.047 * mix * pluck ** 2)
        break
      }
      case 7: {
        // The four independent downbeats coincide every complete orbit.
        m.orbits.forEach(({ phase, hz, angle }, i) => {
          const swing = (0.49 + 0.135 * i) * cos(angle)
          const strike = exp(-5.5 * phase)
          const amp = [0.17, 0.135, 0.11, 0.087][i]
          voice('planet' + i, hz, amp * (0.105 + strike), swing, 0.72, 0.04, 0.013)
          voice('rim' + i, hz * (2 + i * 0.002), amp * 0.36 * strike ** 2, swing, 0.77, 0.04, 0.011)
        })
        break
      }
      case 8: {
        if (!wind) wind = makeWind()
        const speed = 1 - s.y,
          pan = (s.x - 0.5) * 1.65
        // Only the visual distance reaches 100 gates/s. The slower sound clock
        // dissolves into sustained voices instead of rattling at frame rate.
        const b = s.warp?.blend ?? 0
        const warp = b * b * (3 - 2 * b)
        const age = s.warp?.age ?? 0
        const pulse = exp(-4 * m.phase) * (1 - warp)
        const pass = sin(PI * m.phase) ** 2 * (1 - warp)
        const breath = 0.5 + 0.5 * sin(age * 0.83 + 2 * pan)
        smooth(wind.filter.frequency, 300 + speed * 1200 + 400 * pass + warp * 540 * breath, 0.07)
        smooth(wind.output.gain, (0.026 + speed * 0.1 + pass * 0.047) * (1 - 0.48 * warp), 0.032)
        voice('horizon', hz, (0.135 + 0.042 * speed) * (1 - 0.29 * warp), pan, 0.35)
        voice('motor', hz / 2, 0.054 + 0.13 * pulse, 0, 0.25, 0.027, 0.011)
        voice(
          'gate',
          hz * (2.04 - 0.08 * m.phase),
          pass * (0.024 + 0.05 * speed),
          0.91 * sin(PI * (s.warp?.phase ?? s.travel)),
          0.66,
          0.016,
          0.016,
        )
        voice('edge-light', hz * 3, 0.055 * speed * pulse, -pan, 0.42, 0.02, 0.012)
        if (warp > 0) {
          // A stable fifth anchors changing upper voices. The route tones
          // crossfade at fixed ratios to avoid sliding between unrelated notes.
          const route = s.passage?.index ?? 1
          const inside = s.passage?.inside ?? 0
          const arc = 0.7 * sin(0.52 * age + 2.3 * pan)
          const swell = 0.5 + 0.5 * cos(age * 0.61 - pan)
          voice('wake-fifth', hz * 1.5, warp * (0.063 + 0.031 * breath), -0.78 * pan, 0.82, 0.04, 0.1)
          voice('wake-octave', hz * 2, warp * (0.022 + 0.028 * swell), arc, 0.89, 0.04, 0.11)
          voice('wake-halo', hz * 2.003, warp * 0.023 * breath, -arc, 0.91, 0.05, 0.16)
          const ratio = [2.25, 5 / 3, 1.25][route]
          const color = warp * inside * (0.036 + 0.035 * (1 - swell))
          voice('wake-route' + route, hz * ratio, color, -arc, 0.85, 0.04, 0.12)
          voice(
            'wake-light',
            hz * 3,
            warp * (0.011 + 0.015 * swell),
            0.87 * cos(age * 0.4),
            1,
            0.06,
            0.14,
          )
        }
        break
      }
      case 9: {
        const light = 1 - s.y,
          mix = 1 - 0.8 * (s.refraction?.open || 0)
        voice('prism-core', hz, 0.092 * mix, 0, 0.75)
        m.tones.forEach((freq, i) => {
          const k = Math.floor(i / 2)
          const amp =
            [0.096 - 0.047 * light, 0.071, 0.03 + 0.032 * light, 0.014 + 0.037 * light][k] * mix
          const pan = (i % 2 ? 1 : -1) * m.spread * (k % 2 ? -1 : 1)
          voice('prism' + i, freq, amp, pan, 0.96, 0.055, 0.082)
          voice('vowel' + i, freq * 2, amp * (0.11 + 0.17 * light), pan, 0.87, 0.058, 0.09)
        })
        break
      }
      case 10: {
        // A pentatonic melody keeps every painted gesture consonant with
        // a changing bass, alternating suspended chords and the live lead.
        const { step, phase, note, accent } = m
        const slot = step % 2
        const a = 2 * PI * s.time
        const pan = 0.71 * sin(a * 2 + 0.5)
        const pluck = (0.11 + 0.085 * accent) * exp(-2.2 * phase)
        voice('memory' + slot, note, pluck + 0.025, pan, 0.85, 0.042, 0.017)
        voice('lyre' + slot, note * 2, pluck * (0.17 + 0.34 * accent), -pan, 1, 0.032, 0.014)
        voice('spark' + slot, note * 3.002, pluck * 0.18 * accent, -pan, 1, 0.024, 0.01)
        const bar = Math.floor((s.time % 1) * 4)
        const swell = 0.78 + 0.22 * sin(2 * a)
        const bass = [110, 82.5, 91.6667, 82.5][bar]
        voice('cello' + (bar % 2), bass, 0.105, 0, 0.65, 0.04, 0.09)
        voice('strings', 165, 0.065 * swell, 0.67 * cos(a), 0.95, 0.15, 0.18)
        voice('alto', bar % 2 ? 247.5 : 275, 0.05 * swell, -0.68 * cos(a), 1, 0.16, 0.18)
        const breath = 1 - s.y
        const live = (s.active ? 0.143 : 0.058) * (0.71 + 0.29 * breath)
        const direction = (s.x - 0.5) * 1.42
        voice('solo', hz, live, direction, 0.92, 0.056, 0.041)
        voice('shine', hz * 2.003, live * 0.34 * breath, -direction, 1, 0.062, 0.063)
        voice('nova', hz * 3, live * 0.16 * breath, pan, 1, 0.052, 0.038)
        break
      }
    }
  }

  function start() {
    if (!ctx || ctx.state === 'closed') {
      voices.clear()
      ctx = new (window.AudioContext || window.webkitAudioContext)()
      buildGraph()
    }
    return ctx.resume()
  }

  function update(s, m = describe(s)) {
    if (!master) return
    smooth(master.gain, s.muted || !s.playing ? 0 : s.volume, 0.015)
    tune(s.tuner)
    for (const v of voices.values()) v.used = false
    perform(s, m)
    Depth.play(s, m, voice)
    for (const [id, v] of voices) {
      if (v.active && !v.used) {
        smooth(v.env.gain, 0, 0.052)
        v.active = false
        v.released = ctx.currentTime
      } else if (!v.active && ctx.currentTime - v.released > 2.2) {
        // Reuse alternating note slots within a phrase, but reclaim voices
        // once the listener has moved on to another room or branch.
        v.osc.stop()
        v.osc.disconnect()
        v.env.disconnect()
        v.stereo.disconnect()
        v.room.disconnect()
        voices.delete(id)
      }
    }
  }

  window.Music = {
    describe,
    start,
    update,
    get ctx() {
      return ctx
    },
    get left() {
      return left
    },
    get right() {
      return right
    },
  }
})()
