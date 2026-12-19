// Three related scores on one clock. Every pearl is a note. The gold light
// follows the listener's horizontal pitch control independently of that clock.
function drawBranches(c, w, h, s, m, t, dt, eco) {
  const start = w < 620 ? w * 0.205 : w * 0.128,
    end = w * 0.925,
    len = end - start,
    center = h * 0.54
  const step = h * 0.136,
    rate = 2 + 3.5 * s.x
  c.globalCompositeOperation = 'lighter'
  glow(c, start, center, w * 0.35, h * 0.34, '117,72,170', 0.37)
  for (let i = 0; i < 3; i++) {
    const a = Music.describe({ ...s, branch: i }),
      count = a.phrase.length
    const rgb = ['73,207,255', '168,117,255', '255,114,62'][i]
    const color = (alpha) => 'rgba(' + rgb + ',' + alpha + ')'
    const selected = i === s.branch || i === s.duet,
      baseY = center + (i - 1) * step
    // The glass path is finely fluted, the tide swells, the embers pulse.
    const pulse = [exp(-a.phase * 3), sin(Math.PI * a.phase), exp(-a.phase * 1.6)][i]
    function curve(u, v = 0) {
      const opening = Math.min(1, u * 5)
      const rise = (i - 1) * step * opening * opening * (3 - 2 * opening)
      const k = u * TAU,
        p = k * rate - t
      const swell = sin(Math.PI * u) ** 0.6
      const osc = 0.017 * sin(k * 1.72 + i * 2 - t * 0.48) + 0.007 * cos(k * 2 + i + t * 0.51)
      let twine
      if (i === 0) twine = 0.025 * cos(2 * v + p) * sin(v + p * 0.64 + t * 0.4)
      if (i === 1) twine = 0.029 * sin(v * 1.5 + p * 0.7) * sin(v * 0.71 + k - t * 0.39)
      if (i === 2) twine = 0.022 * sin(1.6 * v + p * 0.73) * cos(p * 1.12 + v * 0.21)
      const join = s.braid && s.other !== s.branch && (i === s.branch || i === s.other) ? s.braid : 0
      const midpoint = (s.other + s.branch - 2) * step * 0.5
      const offset = join
        ? join *
          (midpoint - rise + step * 0.47 * sin(12 * u - t * 1.4) * (i === s.branch ? 1 : -1)) *
          sin(Math.PI * u) ** 1.2
        : 0
      return center + rise + offset + h * swell * (osc + twine * (1 + 0.23 * pulse))
    }
    glow(c, w * 0.61, baseY, w * 0.58, h * 0.106, rgb, selected ? 0.29 : 0.12)
    const lines = eco ? 20 : 36,
      N = eco ? 120 : 215
    c.strokeStyle = color(0.26)
    for (let l = 0; l < lines; l++) {
      const v = cos((l * Math.PI) / lines) * 1.65
      c.beginPath()
      for (let j = 0; j <= N; j++) c.lineTo(start + (len * j) / N, curve(j / N, v))
      c.globalAlpha = (selected ? 1 : 0.58) * (1 - 0.49 * abs(v / 1.65))
      c.lineWidth = eco ? 1.08 : 0.72
      c.stroke()
      if (l % 6 === 0) {
        c.lineWidth = 5
        c.globalAlpha = 0.16
        c.stroke()
      }
    }
    c.fillStyle = 'rgb(' + rgb + ')'
    for (let j = 0; j < (eco ? 390 : 950); j++) {
      const [p, v, d, r] = dust[i * 1000 + j],
        u = (p + t * 0.027 * r) % 1
      c.globalAlpha = d * (selected ? 0.92 : 0.67)
      c.fillRect(start + len * u, curve(u, v * 3 - 1.5) + (d - 0.5) * step * r * r, 0.7 + v, 0.7 + v)
    }
    c.globalAlpha = 1
    for (let j = 0; j < count; j++) {
      const u = 0.12 + (0.84 * (j + 0.45)) / count,
        x = start + len * u,
        y = curve(u)
      const r = clamp(w * 0.003, 1.7, 5) * sqrt(a.phrase[j] / a.root)
      const on = a.step === j
      glow(c, x, y, r * 6, r * 6, rgb, on ? 0.96 : 0.33)
      disc(c, x, y, r, color(selected ? 0.92 : 0.77))
      if (on || selected) disc(c, x, y, r * 0.62, '#fff4dc')
      if (on) {
        glow(c, x, y, r * 9, r * 1.4, rgb, 0.8)
        disc(c, x, y, r * (2 + 4 * a.phase), color(1 - a.phase), 1)
      }
    }
    // Each portal blooms to its own phrasing, even when the voice is silent.
    const size = Math.min(w * 0.043, h * 0.05) * (0.78 + 0.22 * pulse)
    glow(c, end, baseY, size * 3, size * 3, rgb, selected ? 0.43 : 0.25)
    const petals = [6, 3, 5][i]
    for (let q = 0; q < 16; q++) {
      c.beginPath()
      for (let j = 0; j <= 84; j++) {
        const a = (j / 84) * TAU,
          spin = t * 0.32 + i
        const r = size * (0.67 + 0.3 * cos(petals * a + spin + q * 0.15)) * cos(0.09 * q)
        c.lineTo(end + r * cos(a + spin + q * 0.057), baseY + r * sin(a + spin + q * 0.057))
      }
      c.strokeStyle = color(selected ? 0.56 : 0.38)
      c.lineWidth = 0.86
      c.stroke()
    }
    disc(c, end, baseY, size * 1.09, color(0.36), 0.8)
    if (selected) {
      const u = 0.14 + 0.81 * s.x
      beacon(c, start + len * u, curve(u), clamp(w * 0.0075, 6, 12), t, s.active)
    }
  }
  glow(c, start, center, 42, 42, '212,161,255', 0.75)
  disc(c, start, center, 4, '#ffebff')
  disc(c, start, center, 9, '#e5bcffac', 1)
}
