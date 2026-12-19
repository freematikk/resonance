// A sustained touch or held motion key opens the two optical instruments.
// One set of angles and impact times drives both the light and the sound.
;(() => {
  const ratios = [1.5, 2, 1.25, 1.125, 1.5, 5 / 3, 2, 1.5]
  function enter(s) {
    s.refraction = {
      latched: false,
      charge: 0,
      inside: false,
      open: 0,
      clock: 0,
      step: 0,
      phase: 0,
      hz: 0,
      pending: 0,
      side: 'left',
      vertex: 1,
      voices: [],
      flash: 0,
    }
  }
  function pointer(s, type, p) {
    if (s.room !== 6 && s.room !== 9) return
    const r = s.refraction
    if (type === 'down' || type === 'cancel') r.latched = false
    if (type === 'strike') {
      // The keyboard action pins the opening, freeing both hands to steer.
      r.latched = !r.latched
      if (r.latched && s.room === 9 && !r.inside) s.x = 0.5
    }
  }
  function bounce(s, r) {
    // Each reflection recalls the pitch from the opposite wall, so a quick
    // sweep up or down answers itself one full delay interval later.
    r.hz = r.pending * ratios[r.step % ratios.length]
    r.pending = 110 * 4 ** (1 - s.y)
    r.side = r.step % 2 ? 'right' : 'left'
  }
  function orient(s, r) {
    const { tones } = Music.describe(s)
    let total = 0,
      nearest = 0,
      best = -1
    for (let i = 0; i < 8; i++) {
      const a = TAU * (i / 8 - (s.x - 0.5))
      const angle = Math.atan2(sin(a), cos(a))
      const focus = exp(-5.7 * (1 - cos(angle)))
      const gain = 0.009 + focus
      total += gain
      const pan = Math.tanh(sin(angle) * (3.8 - 2.5 * s.y))
      r.voices[i] = { angle, focus, gain, hz: tones[i], pan }
      if (focus > best) {
        nearest = i
        best = focus
      }
    }
    for (const v of r.voices) v.gain /= total
    if (r.vertex !== nearest + 1) r.flash = 1
    r.vertex = nearest + 1
    r.hz = tones[nearest]
  }
  function tick(s, dt) {
    if (s.room !== 6 && s.room !== 9) return
    const r = s.refraction,
      fold = s.room === 6
    r.clock += dt
    r.flash *= exp(-4.8 * dt)
    const held = s.active || r.latched
    if (!held) {
      r.charge = 0
      r.inside = false
    } else if (!r.inside) {
      r.charge = fold || abs(s.x - 0.5) < 0.06 ? clamp(r.charge + dt / (fold ? 0.45 : 0.35)) : 0
      if (r.charge >= 1) {
        r.inside = true
        r.flash = 1
        if (fold) {
          r.pending = 110 * 4 ** (1 - s.y)
          r.phase = 0
          r.step = 0
          bounce(s, r)
        }
      }
    }
    r.open = clamp(r.open + dt * (r.inside ? 1.6 : -2.4))
    if (!r.open) return
    if (fold) {
      r.phase += dt / (0.09 + 0.46 * s.x)
      while (r.phase >= 1) {
        r.phase--
        r.step++
        bounce(s, r)
      }
    } else orient(s, r)
  }
  function play(s, m, voice) {
    const r = s.refraction
    if (!r?.open) return
    if (s.room === 6) {
      const id = r.step % 2
      const pan = id ? 0.87 : -0.87
      const note = exp(-3.8 * r.phase)
      voice('ricochet' + id, r.hz, r.open * (0.026 + 0.132 * note), pan, 0.82, 0.009, 0.011)
      voice('reflected-glass' + id, r.hz * 2.004, r.open * 0.045 * note ** 2, pan, 0.88, 0.012, 0.01)
    } else if (s.room === 9) {
      r.voices.forEach(({ hz, gain, pan }, i) => {
        voice('inside' + i, hz, gain * r.open * 0.17, pan, 0.74, 0.03, 0.043)
      })
      // A bright attack marks each new vertex crossing the sight line.
      voice('crossing', r.hz * 3, r.open * (0.012 + 0.035 * r.flash), 0, 0.85, 0.015, 0.021)
    }
  }
  window.Refraction = { enter, pointer, tick, play }
})()
