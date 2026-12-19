// Reversible thresholds in the two navigable galleries. No timers survive a
// reset: the same state drives position, sound envelopes, and the view.
;(() => {
  const worlds = ['Reef', 'Halo', 'Bloom']
  const routes = ['Helix', 'Zenith', 'Petal']
  const curve = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
  function enter(s) {
    if (s.room === 8) Warp.enter(s)
    s.passage = {
      name: '',
      target: 'Zenith',
      inside: 0,
      choice: 1,
      index: 1,
      dive: 0,
      returning: 0,
      elapsed: 0,
      velocity: 0,
      spin: 0,
      clock: 0,
      lastX: s.x,
      lastZ: s.z,
      harmonic: 2,
      arm: false,
    }
  }
  function pointer(s, type) {
    if (s.room === 8 && type === 'down') s.passage.arm = true
    if (s.room === 8 && type === 'strike') Warp.toggle(s)
  }
  function walk(s, p, dt) {
    const sources = Music.describe(s).sources
    let nearest = 0,
      distance = Infinity
    sources.forEach(({ x, z }, i) => {
      const d = Math.hypot(x - s.x, z - s.z)
      if (d < distance) {
        distance = d
        nearest = i
      }
    })
    // The light dilates the last few steps. On the way out, return
    // continuously to the room's ordinary walking speed.
    const dx = s.x - p.lastX,
      dz = s.z - p.lastZ
    const moved = Math.hypot(dx, dz)
    const scale = 1 - 0.89 * curve(p.inside)
    if (moved < 0.5) {
      s.x = p.lastX + dx * scale
      s.z = p.lastZ + dz * scale
    }
    p.lastX = s.x
    p.lastZ = s.z
    const src = sources[nearest]
    const radius = nearest === 1 ? 1.47 : 1.13
    p.u = (s.x - src.x) / radius
    p.v = (s.z - src.z) / radius
    p.radius = Math.hypot(p.u, p.v)
    p.inside = curve((1.21 - p.radius) / 0.54)
    p.index = nearest
    p.name = p.inside > 0.36 ? worlds[nearest] : ''
    p.velocity += (clamp(moved / (4 * dt + 0.0001)) - p.velocity) * (1 - exp(-dt * 6))
    p.spin = s.yaw + p.u * 1.84 - p.v * 0.83
    p.clock += dt * (0.77 + p.velocity * 0.78)
    p.harmonic = 2 + Math.round(1.5 + 1.5 * sin(p.spin))
  }
  function dive(s, p, dt) {
    const lane = Math.min(2, Math.floor(s.x * 3))
    p.target = routes[lane]
    p.arm ||= s.active
    if (!p.name) {
      // Withdraw the opening before crossing lanes mid-dive.
      if (lane !== p.choice && p.dive > 0.2) p.dive = clamp(p.dive - 3.35 * dt)
      else {
        p.choice = p.index = lane
        p.dive = clamp(p.dive + dt * (p.arm && s.y < 0.36 ? 1.38 : -2.7))
      }
      if (p.dive >= 1) {
        p.name = routes[lane]
        p.returning = 0
      }
    } else {
      p.returning = clamp(p.returning + dt * (s.y > 0.94 ? 2.4 : -3))
      if (p.returning >= 1) {
        p.name = ''
        p.dive = 0
        p.returning = 0
      }
    }
    const velocity = Math.min(8 + 2 * s.warp.blend, s.warp.speed)
    const multiplier = [
      1 + 0.35 * sin(s.warp.phase * 0.27),
      0.74 + 0.33 * (1 - s.y),
      1.18 + 0.17 * cos(s.warp.phase * 0.52),
    ][p.index]
    p.clock += dt * velocity * multiplier
    p.inside = curve((p.name ? 1 - p.returning : p.dive) * 1.34 - 0.34)
    p.spin += dt * ((s.x - 0.5) * 1.6 + [0.59, -0.12, -0.42][p.index])
  }
  function tick(s, dt) {
    const p = s.passage
    p.elapsed += dt
    if (s.room === 3) walk(s, p, dt)
    if (s.room === 8) dive(s, p, dt)
  }
  function play(s, m, voice) {
    const p = s.passage
    if (!p || p.inside < 0.001) return
    const { index: i, spin: a, clock: k } = p
    const mix = s.room === 8 ? p.inside * (1 - curve(s.warp.blend)) : p.inside
    if (mix < 0.001) return
    if (s.room === 3) {
      const root = m.sources[i].hz
      // Crossfade integer partials rather than sweeping through dissonance.
      const focus = 3.5 + 1.5 * sin(a)
      for (let n = 2; n <= 5; n++) {
        const amount = Math.max(0, 1 - abs(n - focus))
        if (amount > 0)
          voice(
            'light-partial' + n,
            root * n,
            0.092 * amount * mix,
            0.8 * sin(a + n),
            0.85,
            0.045,
            0.055,
          )
      }
      voice(
        'inner-ground',
        root * 0.5,
        0.067 * mix * (1 - 0.3 * p.radius),
        -0.48 * cos(a),
        0.72,
        0.055,
        0.075,
      )
      const pulse = [
        0.55 + 0.45 * cos(k * 1.1),
        0.5 + 0.5 * cos(k * 2.4) ** 4,
        0.5 + 0.5 * sin(k * 5.3),
      ][i]
      voice(
        'inner-motion',
        root * [1.5, 1.25, 2.5][i],
        mix * 0.048 * pulse * (0.5 + 0.5 * p.velocity),
        0.81 * cos(a + k),
        0.9,
        0.045,
        0.07,
      )
    } else if (s.room === 8) {
      const q = k / [1.8, 3.2, 1.22][i]
      const phase = q % 1
      const ratio = [
        [1.5, 2, 3, 2.5, 2, 1.5],
        [0.75, 1, 1.5, 1.25, 1.5, 2],
        [3, 2, 2.5, 1.5, 2.5, 2],
      ][i][Math.floor(q) % 6]
      const env = [sin(Math.PI * phase) ** 2, 0.6 + 0.4 * sin(Math.PI * phase), exp(-3.8 * phase)][i]
      const pan = 0.82 * sin([a + k * 0.36, a + 0.32 * k, a + k * 0.82][i])
      voice('passage-song' + i, m.hz * ratio, 0.108 * mix * env, pan, 0.88, 0.025, 0.026)
      voice('passage-halo' + i, m.hz * [1.5, 0.75, 1.25][i], 0.066 * mix, -pan, 0.62, 0.072, 0.085)
      voice(
        'passage-air' + i,
        m.hz * [3, 2.5, 2][i],
        0.038 * mix * (1 - env),
        0.72 * cos(a),
        0.9,
        0.04,
        0.052,
      )
    }
  }
  window.Passage = { enter, pointer, tick, play }
})()
