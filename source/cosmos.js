// A spiral galaxy with a score written in its stars. Swirls of dust are
// drawn once in the galaxy's local plane. The view tilts under the player's
// hand, and foreground stars, bursts and orbiting notes move independently.
;(() => {
  const gold = '255,165,80',
    ice = '91,188,255',
    rose = '255,81,123',
    violet = '148,82,255'
  const colors = [ice, violet, rose, gold]
  let galaxy
  function makeField() {
    const map = document.createElement('canvas')
    map.width = map.height = 1420
    const b = map.getContext('2d'),
      rand = randomSeed(31252)
    b.translate(710, 710)
    b.globalCompositeOperation = 'lighter'
    for (let i = 0; i < 47000; i++) {
      const arm = i % 4,
        r = rand() ** 1.16,
        angle = (arm * TAU) / 4 + 5.5 * r
      const dispersion = (0.038 + r * 0.114) * rand() ** 2
      const px = 590 * (cos(angle) * r + dispersion * (rand() + rand() - 1))
      const py = 590 * (sin(angle) * r + dispersion * (rand() + rand() - 1))
      const col = r < 0.28 ? gold : colors[arm],
        v = 1 - r ** 3
      if (i < 2200) {
        const R = (4 + rand() * 49) * (0.45 + r)
        glow(b, px, py, R, R, col, 0.12 * v)
      }
      b.fillStyle = 'rgb(' + col + ')'
      b.globalAlpha = (0.18 + rand() * 0.67) * v
      const q = 0.5 + rand() ** 6 * 2
      b.fillRect(px, py, q, q)
    }
    b.globalAlpha = 1
    return map
  }
  window.drawCosmos = (c, w, h, s, m, t, dt, eco) => {
    if (s.diveDepth > 0.997) return drawInside(c, w, h, s, m, t, dt, eco)
    if (!galaxy) galaxy = makeField()
    c.save()
    if (s.diveDepth > 0.001 && s.starPoints[s.visited]) {
      const [sx, sy] = s.starPoints[s.visited],
        u = s.diveDepth
      c.translate((w * 0.5 - sx) * u + sx, (h * 0.5 - sy) * u + sy)
      c.scale(1 + u * u * 4, 1 + u * u * 4)
      c.translate(-sx, -sy)
    }
    const cx = w * 0.5,
      cy = h * 0.521,
      L = Math.min(w * 0.53, h * 0.79)
    const tx = w * (0.08 + 0.84 * s.x),
      ty = h * (0.37 + 0.34 * s.y)
    const turn = t * 0.063 + (s.x - 0.5) * 1.45
    const tilt = clamp((h / w) * 0.52, 0.32, 0.9) * (0.72 + 0.55 * s.y)
    const roll = 0.15 * sin(0.15 * t) + 0.31 * (s.y - 0.5)
    const fire = exp(-4 * m.phase),
      heart = 0.5 + 0.5 * cos(s.time * TAU * 4)
    const span = 2.45 * L
    c.globalCompositeOperation = 'lighter'
    glow(c, cx, cy, w * 0.66, h * 0.37, '78,55,157', 0.48)
    c.save()
    c.translate(cx, cy)
    c.rotate(roll)
    c.scale(1, tilt)
    c.rotate(turn)
    c.globalAlpha = 0.84
    c.drawImage(galaxy, -span / 2, -span / 2, span, span)
    c.rotate(-0.18 - 0.012 * t)
    c.globalAlpha = 0.27
    c.drawImage(galaxy, -span * 0.47, -span * 0.47, span * 0.94, span * 0.94)
    c.restore()
    const co = cos(roll),
      si = sin(roll)
    function project(a, r, z = 0) {
      const x = L * r * cos(a),
        y = L * (r * sin(a) * tilt + z)
      return [cx + x * co - y * si, cy + x * si + y * co]
    }
    for (let j = 0; j < (eco ? 1500 : 3400); j++) {
      const [r, b, d, g] = dust[j],
        angle = ((j % 4) * TAU) / 4 + turn + r * 5.5 + (t * 0.058) / (r + 0.26)
      const [x, y] = project(angle + d * 0.31, r, (b - 0.5) * d * d * 0.27)
      c.globalAlpha = (0.5 + 0.44 * cos(t * 1.8 + j)) * (1 - r ** 4)
      c.fillStyle = j % 4 === 0 ? '#ffe199' : '#a4eeff'
      c.fillRect(x, y, 1.6 * g + 0.38, 1.6 * g + 0.38)
    }
    c.globalAlpha = 1
    // Trace the full melody as one unbroken constellation. Movement edits
    // the star currently sounding, and the next pass plays the edited phrase.
    const points = s.memories.map(({ x, y }, i) => {
      const a = (i / 16) * TAU + t * 0.094 - 0.6
      return project(a, 0.51 + 0.29 * x, (y - 0.5) * 0.21)
    })
    if (s.dive < 0) s.starPoints = points
    const [ax, ay] = points[m.step]
    for (let i = 0; i < points.length; i++) {
      const [x, y] = points[i],
        [u, v] = points[(i + 1) % 16]
      const strength = 1 - ((m.step + 16 - i) % 16) / 16
      const rgb = colors[i % 4],
        size = clamp(L * 0.007, 2.8, 7) * (0.67 + s.memories[i].x)
      stroke(c, x, y, u, v, 'rgba(253,223,172,' + (0.13 + strength * 0.46) + ')', 1.02)
      stroke(c, cx, cy, x, y, 'rgba(' + rgb + ',' + (0.04 + 0.16 * strength) + ')', 0.85)
      glow(c, x, y, size * 7, size * 7, rgb, 0.58 + 0.34 * strength)
      disc(c, x, y, size, '#fffae6')
      disc(c, x, y, size * 1.8, 'rgba(' + rgb + ',.8)', 0.8)
      if (strength > 0.8) {
        const age = (1 - strength) * 16 + m.phase
        const radius = L * (0.025 + 0.107 * age)
        for (let j = 0; j < (eco ? 74 : 160); j++) {
          const [p, q, d, e] = dust[180 * i + j],
            a = p * TAU
          const u = x + radius * (0.36 + 0.61 * q) * cos(a),
            v = y + radius * (0.36 + 0.61 * q) * sin(a)
          c.globalAlpha = clamp(1 - age * 0.37) * (0.43 + 0.56 * e)
          c.fillStyle = 'rgb(' + rgb + ')'
          c.fillRect(u, v, d + 1, d + 1)
        }
        c.globalAlpha = 1
        disc(c, x, y, radius, 'rgba(' + rgb + ',' + clamp(0.48 - age * 0.26) + ')', 0.86)
      }
    }
    glow(c, cx, cy, L * 0.48, L * 0.32, gold, 0.46 + heart * 0.22)
    glow(c, cx, cy, L * 0.3, L * 0.097, gold, 0.67)
    glow(c, cx, cy, L * 0.61, L * 0.013, gold, 0.74)
    glow(c, cx, cy, L * 0.04, L * 0.26, '255,219,158', 0.28)
    glow(c, cx, cy, L * 0.11, L * 0.087, '255,208,127', 0.85)
    glow(c, ax, ay, L * 0.18, L * 0.18, colors[m.step % 4], 0.52 + 0.42 * fire)
    glow(c, ax, ay, L * 0.15, L * 0.012, '255,250,184', 0.79)
    // A hand-drawn arc carries the live high voice to its place in the loop.
    const g = gradient(c, tx, ty, ax, ay, ['#ffd08a', '#f48eff', '#b0fbff'])
    c.strokeStyle = g
    for (let j = 0; j < 14; j++) {
      c.globalAlpha = s.active ? 0.44 : 0.16
      c.beginPath()
      for (let q = 0; q <= 75; q++) {
        const u = q / 75,
          v = sin(u * Math.PI)
        const bend = sin(6 * u + t + (1.4 * j) / 14) * 0.12 + sin(20 * u - 2 * t + j * 0.22) * 0.022
        c.lineTo(
          tx + u * (ax - tx) + v * L * 0.032 * cos(u * 13 + t + j * 0.25),
          ty + u * (ay - ty) + L * v * bend,
        )
      }
      c.stroke()
    }
    c.globalAlpha = 1
    beacon(c, tx, ty, clamp(w * 0.008, 7, 13), t, s.active)
    c.restore()
    if (s.diveDepth > 0.001) drawInside(c, w, h, s, m, t, dt, eco)
  }
})()
