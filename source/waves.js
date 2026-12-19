// Resonance in a finite string and on a two-dimensional sheet.
// All positions live in the same normalized playable region as the main controls.
;(() => {
  const pitches = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2, 9 / 4, 5 / 2, 3, 10 / 3, 4]
  const hues = ['157,255,184', '255,128,187', '196,164,255', '255,207,98']
  const fingers = new Map()

  function enter(s) {
    fingers.clear()
    s.pulses = []
    s.drops = []
    s.harmonic = 1
    s.waveGain = 1
    s.strikeIndex = 0
  }

  function pluck(s, x, force) {
    if (s.pulses.length === 3) s.pulses.shift()
    const mode = 2 + Math.round(force * 3)
    s.harmonic = mode
    s.pulses.push({
      slot: s.strikeIndex++ % 3,
      x,
      mode,
      age: 0,
      force,
      speed: 0.77 + force * 0.62,
      energy: 1,
      hit: 1,
      rays: [
        { x, dir: -1 },
        { x, dir: 1 },
      ],
    })
  }

  function plant(s, x, y) {
    // A repeated tap retunes this source instead of stacking identical notes.
    const same = s.drops.findIndex((p) => Math.hypot(p.x - x, p.y - y) < 0.035)
    const old = same >= 0 ? s.drops.splice(same, 1)[0] : s.drops.length === 4 ? s.drops.shift() : null
    const slot = old ? old.slot : [0, 1, 2, 3].find((k) => !s.drops.some((d) => d.slot === k))
    const hz = 110 * pitches[Math.round(10 * (1 - y))]
    const spacing = 0.16 / sqrt(hz / 220)
    s.drops.push({ x, y, slot, hz, spacing, age: 0, level: 1, fade: 1, color: hues[slot] })
  }

  function pointer(s, type, p) {
    const now = performance.now()
    if (type === 'strike') {
      if (s.room === 1) pluck(s, s.x, 0.45)
      if (s.room === 2) plant(s, s.x, s.y)
      return
    }
    if (type === 'down') {
      fingers.set(p.id, { start: now, x: p.x, y: p.y, lastX: p.x, last: now, moved: 0, speed: 0 })
      return
    }
    const f = fingers.get(p.id)
    if (!f) return
    f.moved = Math.max(f.moved, Math.hypot(p.x - f.x, (p.y - f.y) * 0.65))
    const elapsed = (now - f.last) / 1000
    const velocity = abs(p.x - f.lastX) / Math.max(0.014, elapsed)
    f.speed = Math.max(velocity, f.speed * exp(-elapsed * 7))
    f.last = now
    f.lastX = p.x
    if (type === 'move') return
    fingers.delete(p.id)
    if (type !== 'up') return
    const tap = f.moved < 0.042 && now - f.start < 550
    if (s.room === 1) pluck(s, p.x, tap ? 0.08 : clamp(f.speed / 3.5))
    if (s.room === 2 && tap) plant(s, p.x, p.y)
  }

  function string(s, dt) {
    s.pulses = s.pulses.filter((p) => p.age < 3.9)
    s.harmonic = s.pulses.at(-1)?.mode || 1
    for (const p of s.pulses) {
      const prev = p.age * p.speed
      p.age += dt
      const travel = p.age * p.speed
      p.energy = (0.72 + 0.28 * p.force) * exp(-0.77 * p.age)
      p.hit *= exp(-8 * dt)
      // Triangular propagation in the interval [0,1]. The two packets
      // born from one pluck meet after each complete string length.
      if (Math.floor(travel) > Math.floor(prev)) p.hit = 1
      for (let j = 0; j < 2; j++) {
        const d = j ? 1 : -1,
          z = p.x + d * travel,
          k = Math.floor(z)
        const ray = p.rays[j]
        if (Math.floor(p.x + d * prev) !== k) p.hit = Math.max(p.hit, 0.66)
        ray.x = k % 2 ? 1 - (z - k) : z - k
        ray.dir = k % 2 ? -d : d
      }
    }
  }

  function sheet(s, dt) {
    const unit = Math.min(innerWidth * 1.12, innerHeight)
    let strength = 0,
      loudness = 0
    s.drops = s.drops.filter((d) => d.age < 18)
    for (const d of s.drops) {
      d.age += dt
      d.fade = clamp((18 - d.age) / 6)
      const dx = (s.x - d.x) * 0.84 * innerWidth,
        dy = (s.y - d.y) * 0.34 * innerHeight
      const r = Math.hypot(dx, dy) / unit
      // A coherent reference plus a wave delayed by the distance travelled.
      // The squared half-phase cosine gives the relative intensity.
      const theta = (Math.PI * r) / d.spacing
      d.level = cos(theta) ** 2
      const weight = d.fade / (1 + (r / 0.34) ** 2)
      loudness += d.level * weight
      strength += weight
    }
    const mix = clamp(strength * 1.8)
    s.waveGain = strength > 0 ? 1 - 0.76 * mix * (1 - loudness / strength) : 1
  }

  function tick(s, dt) {
    if (s.room === 1) string(s, dt)
    if (s.room === 2) sheet(s, dt)
  }

  function play(s, m, voice) {
    if (s.room === 1) {
      const total = s.pulses.reduce((sum, p) => sum + p.energy, 0)
      for (const p of s.pulses) {
        const id = 'string-packet-' + p.slot
        const amp = p.energy / Math.max(1, total)
        const pan = (p.rays[1].x - 0.5) * 1.55
        const hz = m.hz * p.mode
        voice(id, hz, amp * (0.058 + 0.083 * p.hit), pan, 0.74, 0.023, 0.013)
        voice(id + '-edge', m.hz * (p.mode + 1), amp * 0.06 * p.hit, -pan, 0.86, 0.023, 0.011)
      }
    }
    if (s.room === 2) {
      const total = s.drops.reduce((sum, d) => sum + d.fade, 0)
      for (const d of s.drops) {
        const id = 'sheet-ripple-' + d.slot
        const pan = d.x * 1.68 - 0.84
        const amp = (d.fade / Math.max(1, total)) * (0.085 + 0.915 * d.level)
        const hit = exp(-d.age * 3.7)
        voice(id, d.hz, amp * (0.105 + 0.042 * hit), pan, 0.77, 0.018, 0.018)
        voice(id + '-glass', d.hz * 2.002, amp * (0.015 + 0.04 * hit), pan * 0.66, 0.97, 0.023, 0.016)
      }
    }
  }
  window.Waves = { enter, pointer, tick, play }
})()
