// Four planetary clocks. Each full revolution of the shared clock divides
// into 2, 3, 5 or 7 equal beats, marked on the tilted orbital paths.
function drawOrbits(c, w, h, s, m, t, dt, eco) {
  const x = w * (0.5 + 0.21 * (s.x - 0.5)),
    y = h * (0.524 + 0.054 * (s.y - 0.5))
  const R = Math.min(w * 0.46, h * 0.72),
    r = Math.min(R * 0.165, h * 0.091)
  const orange = '255,125,34',
    yellow = '255,217,141'
  const inks = ['255,150,66', '82,236,236', '251,108,149', '133,160,255']
  const pulse = m.orbits.reduce((sum, a) => sum + exp(-a.phase * 10), 0)
  c.globalCompositeOperation = 'lighter'
  glow(c, x, y, w * 0.65, h * 0.37, '140,65,51', 0.23)
  glow(c, x, y, R * 0.88, r * 3.4, orange, 0.31)
  glow(c, x, y, r * 4, r * 4, orange, 0.48)
  glow(c, x, y, r * 2.1, r * 2.1, yellow, 0.46)
  // The corona flows around the dark disc and swells with coincident beats.
  for (let k = 0; k < (eco ? 21 : 37); k++) {
    const v = k / (eco ? 21 : 37)
    c.beginPath()
    for (let i = 0; i <= 180; i++) {
      const a = (TAU * i) / 180
      const turbulence =
        0.36 +
        0.18 * sin(a * 9 - t * 1.5) +
        0.17 * sin(a * 21 + t * 2 + v * 6) +
        0.12 * sin(a * 37 - t + v * 4)
      const rr = r * (1 + v * turbulence + 0.035 * pulse)
      c.lineTo(x + rr * cos(a), y + rr * sin(a))
    }
    c.lineWidth = 1.3
    c.strokeStyle = 'rgba(255,151,54,' + 0.56 * (1 - v) ** 2 + ')'
    c.stroke()
  }
  const systems = m.orbits.map(({ beats, phase, hz, offset, angle: pos }, i) => {
    const radius = R * (0.34 + i * 0.215) * clamp(1 + (beats - [2, 3, 5, 7][i]) * 0.084, 0.64, 1.34)
    const angle =
      [-0.38, 0.24, -0.14, 0.11][i] * (1.06 + 0.4 * (s.x - 0.5)) * Math.min(1, (1.3 * h) / w)
    const tilt = (0.87 - i * 0.204) * clamp(h / w, 0.48, 0.97) + 0.075
    const ct = cos(angle),
      st = sin(angle)
    function project(a, k = 1) {
      const z = sin(a),
        depth = 1 / (1 - ((z * radius) / R) * 0.16)
      const px = cos(a) * radius * depth * k,
        py = z * radius * tilt * k * depth
      return [x + ct * px - st * py, y + st * px + ct * py, z, depth]
    }
    const ink = inks[i],
      bright = exp(-phase * 6)

    return { radius, ink, bright, project, offset, beats, pos, phase, i }
  })
  s.planetPoints = systems.map((sys) => sys.project(sys.pos))
  s.sun = [x, y, R]
  function orbitPart(front) {
    for (const { radius, ink, bright, project, offset, beats, pos, phase, i } of systems) {
      const start = front ? 0 : Math.PI
      c.lineWidth = 0.8
      for (let k = -2; k <= 2; k++) {
        c.beginPath()
        for (let j = 0; j <= 108; j++) {
          const a = start + (Math.PI * j) / 108
          const [u, v] = project(a, 1 + k * 0.014 + 0.009 * sin(a * beats * 3 + t + i + k * 0.28))
          c.lineTo(u, v)
        }
        c.strokeStyle = 'rgba(' + ink + ',' + ((k === 0 ? 0.56 : 0.14) + bright * 0.13) + ')'
        c.stroke()
      }
      // Annular dust and a bright wake behind each planet.
      c.fillStyle = 'rgb(' + ink + ')'
      for (let j = 0; j < (eco ? 440 : 930); j++) {
        const [a, b, d, e] = dust[i * 990 + j]
        const angle = start + Math.PI * ((a + t * 0.017) % 1)
        const [u, v] = project(angle, 1 + (b - 0.5) * (0.045 + 0.14 * d ** 3))
        const size = 0.48 + 1.28 * e * e
        c.globalAlpha = 0.14 + 0.61 * d
        c.fillRect(u, v + e * 2, size, size)
      }
      c.globalAlpha = 1
      for (let j = 0; j < beats; j++) {
        const [u, v, z] = project(offset + (j * TAU) / beats)
        if (z >= 0 !== front) continue
        disc(c, u, v, 2.7, '#fff6dc')
        disc(c, u, v, 5, 'rgba(' + ink + ',.62)', 1)
        glow(c, u, v, 24, 24, ink, 0.59)
      }
      for (let j = 0; j < 46; j++) {
        const [u, v, z] = project(pos - j * 0.013)
        if (z >= 0 !== front) continue
        glow(c, u, v, 11, 11, ink, 0.26 * (1 - j / 46) ** 2)
      }
      const [u, v, z, scale] = s.grab === i && s.hand ? [...s.hand, 1, 1.25] : project(pos)
      if (s.grab === i && front) {
        glow(c, u, v, 105, 105, ink, 0.48)
        const [a, b] = project(pos)
        stroke(c, a, b, u, v, '#ffe8cbaa', 1.3)
        for (let j = 0; j < beats; j++) {
          const angle = (TAU * j) / beats + t * 0.71
          disc(c, u + 40 * cos(angle), v + 40 * sin(angle), 3, '#ffe9c2')
        }
      }
      if (z >= 0 !== front) continue
      const rr = clamp(r * (0.18 + 0.038 * i) * scale, 5, 32)
      glow(c, u, v, rr * 5, rr * 5, ink, 0.51 + 0.36 * bright)
      stroke(c, x, y, u, v, 'rgba(' + ink + ',' + (0.09 + 0.47 * bright) + ')', 1)
      disc(c, u, v, rr * (1.7 + phase * 3), 'rgba(' + ink + ',' + 0.7 * (1 - phase) ** 2 + ')', 1.2)
      c.globalCompositeOperation = 'source-over'
      const sun = Math.atan2(y - v, x - u)
      const g = c.createRadialGradient(
        u + cos(sun) * rr * 0.79,
        v + sin(sun) * rr * 0.79,
        0,
        u,
        v,
        rr * 1.07,
      )
      g.addColorStop(0, '#fffbed')
      g.addColorStop(0.28, 'rgb(' + ink + ')')
      g.addColorStop(0.81, '#101126')
      g.addColorStop(1, '#070716')
      disc(c, u, v, rr, g)
      disc(c, u, v, rr, 'rgba(' + ink + ',.94)', 1.1)
      c.globalCompositeOperation = 'lighter'
      glow(c, u, v, rr * 4.8, rr * 0.24, ink, bright * 0.94)
    }
  }
  orbitPart(false)
  c.globalCompositeOperation = 'source-over'
  disc(c, x, y, r, '#040513')
  disc(c, x, y, r, '#fffad4', 2)
  c.globalCompositeOperation = 'lighter'
  glow(c, x, y, r * 7, 3 + pulse * 1.4, orange, 0.55)
  const a = t * 0.28 + TAU * s.x
  glow(c, x + r * cos(a), y + r * sin(a), r * 0.68, r * 0.68, yellow, 0.92)
  glow(c, x + r * cos(a), y + r * sin(a), r * 1.8, 3, yellow, 0.87)
  orbitPart(true)
}
