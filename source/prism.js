// Rotate the eight vertices of a four-dimensional cross-polytope. Each
// antipodal pair is one axis. Edges join every pair except opposites.
function drawPrism(c, w, h, s, m, t, dt, eco) {
  const x = w * 0.5,
    y = h * 0.518,
    R = Math.min(h * 0.262, w * 0.35)
  const colors = [
    '255,140,80',
    '74,221,255',
    '255,99,182',
    '119,135,255',
    '255,214,114',
    '112,247,209',
    '174,101,255',
    '213,245,255',
  ]
  const r = s.refraction
  const depth = r?.open || 0
  if (depth < 1) {
    c.save()
    const magnify = 1 + depth * depth * 1.65
    c.translate(x, y)
    c.scale(magnify, magnify)
    c.translate(-x, -y)
    const spread = abs(s.x - 0.5) * 2
    const k = TAU * (s.x - 0.5),
      e = TAU * (s.y - 0.5)
    function project(i, offset = 0) {
      const a = [0, 0, 0, 0]
      a[i >> 1] = i % 2 ? 1 : -1
      function spin(j, k, q) {
        const p = a[j],
          b = a[k]
        a[j] = p * cos(q) - b * sin(q)
        a[k] = p * sin(q) + b * cos(q)
      }
      spin(0, 3, k + t * 0.175 + offset)
      spin(1, 2, e + 0.6 + t * 0.22 + offset * 0.8)
      spin(2, 3, 0.9 + t * 0.17 - e * 0.52)
      spin(0, 1, 0.63 + sin(0.24 * t) * 0.56)
      spin(0, 2, 0.54 + k * 0.44)
      spin(1, 3, 0.85 + offset)
      const depth = 1 / (1 - 0.35 * a[3] - 0.29 * a[2])
      return [x + a[0] * R * depth * 1.25, y + a[1] * R * depth, depth]
    }
    const vertices = m.tones.map((hz, i) => project(i))
    c.globalCompositeOperation = 'lighter'
    glow(c, x, y, w * 0.66, h * 0.47, '65,55,166', 0.46)
    glow(c, x, y, R * 1.5, R * 1.5, '58,106,246', 0.29)
    // At unison the detuning collapses into a single luminous standing wave.
    const alignment = exp(-spread * 9)
    if (alignment > 0.018) {
      for (let j = 0; j < (eco ? 22 : 34); j++) {
        const q = j / (eco ? 22 : 34)
        c.beginPath()
        for (let p = 0; p <= 150; p++) {
          const a = (p / 150) * TAU,
            r = R * (0.9 + 0.25 * cos(4 * a + t * 0.57 + q * 2.9) + 0.06 * sin(8 * a - t * 0.45))
          const u = r * cos(a),
            v = r * sin(a)
          const phi = q * 0.63 + t * 0.11
          c.lineTo(x + (u * cos(phi) - v * sin(phi)) * 1.65, y + (u * sin(phi) + v * cos(phi)) * 0.74)
        }
        c.lineWidth = 0.8
        c.strokeStyle = 'rgba(' + colors[j % 8] + ',' + 0.23 * alignment + ')'
        c.stroke()
      }
      glow(c, x, y, R * 0.94, R * 0.038, '132,212,255', 0.66 * alignment)
      glow(c, x, y, R * 0.12, R * 0.12, '235,229,255', 0.77 * alignment)
    }
    // In the center all overtones lock. As the chord diverges the laser
    // sheets split into eight independently vibrating spectral bands.
    for (let i = 0; i < 8; i++) {
      const [u, v, z] = vertices[i],
        ink = colors[i]
      const side = i % 2 ? w : 0,
        sy = y + (i - 3.5) * R * 0.157
      const turns = 1.5 + Math.log2(m.tones[i] / m.hz + 1) * 1.25
      const g = gradient(c, side, sy, u, v, [
        'rgba(' + ink + ',.15)',
        'rgba(' + ink + ',.56)',
        'rgba(' + ink + ',.82)',
      ])
      c.strokeStyle = g
      for (let j = -6; j <= 6; j++) {
        c.beginPath()
        for (let q = 0; q <= 85; q++) {
          const p = q / 85,
            r = sin(p * Math.PI)
          const band = sin(p * turns * TAU + t * (1 + i * spread * 0.17) + j * 0.18 + i * 0.62)
          c.lineTo(
            side + (u - side) * p,
            sy + (v - sy) * p + R * r * (band * (0.1 + spread * 0.15) + j * 0.012),
          )
        }
        c.lineWidth = j === 0 ? 1.2 : 0.68
        c.globalAlpha = j === 0 ? 0.8 : 0.29
        c.stroke()
      }
      c.globalAlpha = 1
      glow(c, u, v, R * 0.54, R * 0.54, ink, 0.31)
    }
    // Each edge sweeps a sheet through four-space. The bright boundaries
    // and moving glints preserve the depth ordering as the shape turns inside out.
    const layers = eco ? 9 : 15
    for (let n = layers; n >= 0; n--) {
      const f = n / layers,
        points = n === 0 ? vertices : vertices.map((_, i) => project(i, f * (0.38 + spread * 0.57)))
      for (let i = 0; i < 8; i++) {
        const [u, v, z] = points[i]
        for (let j = i + 1; j < 8; j++) {
          if (i >> 1 === j >> 1) continue
          const [a, b, d] = points[j]
          const alpha = clamp((n === 0 ? 0.65 : 0.096 * (1 - f * 0.78)) * (z + d) * 0.48)
          stroke(c, u, v, a, b, 'rgba(' + colors[i] + ',' + alpha + ')', n === 0 ? 1.14 : 0.72)
          if (n === 0) {
            const q = (t * 0.13 + i * 0.37 + j * 0.29) % 1
            const px = u + (a - u) * q,
              py = v + (b - v) * q
            disc(c, px, py, 1.3, '#fffddf')
            glow(c, px, py, 8, 8, colors[j], 0.8)
          }
        }
      }
    }
    for (let i = 0; i < 8; i++) {
      const [u, v, z] = vertices[i],
        ink = colors[i],
        r = clamp(R * 0.026 * z, 3, 12)
      const wave = 0.5 + 0.5 * cos(t * (1 + i * spread) + i * spread)
      glow(c, u, v, r * 7, r * 7, ink, 0.77)
      glow(c, u, v, r * 12, r * 0.4, ink, 0.79)
      disc(c, u, v, r * (2 + wave), 'rgba(' + ink + ',.77)', 0.9)
      disc(c, u, v, r, '#fffeef')
      c.fillStyle = 'rgb(' + ink + ')'
      for (let j = 0; j < (eco ? 115 : 235); j++) {
        const [a, b, d, l] = dust[i * 250 + j],
          q = TAU * a + 0.21 * t
        const radius = R * (0.067 + 0.59 * b * b) * (0.44 + 0.55 * wave)
        c.globalAlpha = d * 0.86
        c.fillRect(u + radius * cos(q), v + radius * sin(q), 0.6 + l, 0.6 + l)
      }
      c.globalAlpha = 1
    }
    glow(c, x, y, R * 0.24, R * 0.24, '206,241,255', 0.48 * (1 - spread))

    c.restore()
    if (r?.charge && !r.inside) {
      c.beginPath()
      c.arc(x, y, R * 0.26, -Math.PI / 2, TAU * r.charge - Math.PI / 2)
      c.lineWidth = 2.4
      c.strokeStyle = '#edfffc'
      c.stroke()
    }
    if (depth > 0) {
      c.save()
      c.globalCompositeOperation = 'source-over'
      c.globalAlpha = depth
      c.drawImage(sky, 0, 0, w, h)
      c.restore()
    }
  }
  if (depth > 0) drawVault(c, w, h, s, t, eco, colors)
}
// Step into the projection. Longitude around the listener selects the voice,
// and the eight projected vertices become resonators lining an inner sphere.
function drawVault(c, w, h, s, t, eco, colors) {
  const r = s.refraction
  const depth = r.open * r.open * (3 - 2 * r.open)
  const x = 0.5 * w,
    y = 0.53 * h
  const height = Math.min(h * 0.2, w * 0.31)
  const radius = Math.min(w * 0.116, h * 0.139)
  const tilt = (s.y - 0.5) * 0.36
  const lens = w < 660 ? 0.61 : 0.45
  const iris = height * (1 - depth) * 0.25
  const nodes = r.voices
    .map((v, i) => {
      const u = x + w * lens * Math.tan(v.angle / 2)
      const z = 0.55 + 0.45 * cos(v.angle)
      return {
        ...v,
        i,
        z,
        u,
        v: y + height * (0.25 * sin(i * 2.31 + t * 0.37) + tilt * cos(v.angle)),
        size: radius * (0.32 + 0.34 * z + 0.39 * v.focus),
      }
    })
    .filter((n) => n.u > -w * 0.3 && n.u < w * 1.3)
    .sort((a, b) => a.u - b.u)
  c.save()
  c.globalCompositeOperation = 'lighter'
  // Rotating bands form the upper and lower halves of a spherical shell.
  // The pattern wraps with longitude so the entire hall turns as one.
  const turns = eco ? 21 : 37
  const center = colors[r.vertex - 1]
  for (const sign of [-1, 1]) {
    const apex = sign * height * 1.03
    glow(c, x, y + apex, w * 0.57, 0.38 * height, center, 0.33 * depth)
    const shade = gradient(c, 0, y, w, y, ['#597cff', '#b273ff', '#e6fbff', '#39ffd2', '#5f7aff'])
    c.strokeStyle = shade
    for (let j = 0; j < turns; j++) {
      const u = (j / turns + t * 0.036) % 1
      c.beginPath()
      for (let i = 0; i <= 120; i++) {
        const q = i / 120 - 0.5,
          a = 2 * Math.atan(q / lens),
          b = a + TAU * (s.x - 0.5)
        const wave = sin(4 * b + 2.8 * u + sign * t * 0.44)
        const Y =
          height *
          (sign * (0.75 + 0.52 * u + wave * 0.151 + 0.12 * cos(a * 4 + u * 3)) + tilt * cos(a))
        c.lineTo(x + q * w, y + Y)
      }
      c.globalAlpha = depth * (0.13 + 0.25 * sin(u * Math.PI)) * (eco ? 1.2 : 0.84)
      c.lineWidth = j % 6 === 0 ? 1.28 : 0.62
      c.stroke()
    }
  }
  for (const node of nodes) {
    const { u, v, size, i, focus, z } = node,
      ink = colors[i]
    const shimmer = focus * r.flash
    c.globalAlpha = depth
    glow(c, u, v, size * 2.7, size * 2.7, ink, 0.22 + 0.38 * focus)
    glow(c, u, v, size * 0.21, height * 1.39, ink, 0.49)
    // Refracted strings rise to the dome and bend toward the neighbouring
    // crystal, carrying the changing pitch as a visible travelling pulse.
    for (const sign of [-1, 1]) {
      const end = v + height * sign * (1.07 + 0.14 * sin(i * 0.8))
      const g = gradient(c, u, v, u, end, ['#ffffec', 'rgb(' + ink + ')', 'rgba(' + ink + ',0)'])
      c.strokeStyle = g
      const count = eco ? 18 : 34
      for (let j = 0; j <= count; j++) {
        const d = (2 * j) / count - 1
        c.globalAlpha = depth * (0.35 - 0.17 * abs(d))
        c.lineWidth = j % 4 ? 0.68 : 1.19
        c.beginPath()
        c.moveTo(u, v)
        const sway = w * (0.035 * sin(t * 0.48 + i + 3 * d) - 0.19 * d)
        c.bezierCurveTo(
          u + size * d * 0.72,
          v + height * sign * 0.42,
          u - sway,
          v + height * sign * 0.83,
          u + sway * 1.3,
          end,
        )
        c.stroke()
      }
    }
    // Orbital filaments are projections of inclined rings. The narrow
    // colored caustic moves with pitch and brightens as the voice passes.
    const n = eco ? 18 : 30
    const hum = sin(t * 1.2 + i)
    for (let j = 0; j < n; j++) {
      const a = (j / n) * Math.PI
      const roll = a * 0.9 + t * 0.27 + i
      const flatten = 0.18 + 0.79 * abs(sin(a + t * 0.41 + i * 0.9))
      const b = size * (0.58 + 0.32 * cos(3 * a + i + t * 0.56) + 0.1 * hum)
      c.beginPath()
      c.ellipse(u, v, size * (0.96 + 0.15 * hum), b * flatten, roll, 0, TAU)
      c.strokeStyle = j % 5 ? 'rgb(' + ink + ')' : '#fff4d3'
      c.lineWidth = j % 5 ? 0.72 : 1
      c.globalAlpha = depth * (0.2 + 0.18 * focus + 0.1 * sin(a * 4))
      c.stroke()
    }
    c.globalAlpha = depth
    const scale = clamp(size * 0.072, 2, 10)
    glow(c, u, v, size * 1.42, size * 0.87, ink, 0.53 + shimmer * 0.43)
    glow(c, u, v, size * 1.93, scale * 0.57, ink, 0.95)
    glow(c, u, v, scale * 4, scale * 4, '255,247,229', 0.87)
    disc(c, u, v, scale, '#fffcf2')
    disc(c, u, v, size * (0.16 + 0.21 * shimmer), 'rgba(' + ink + ',.85)', 1.1)
    c.fillStyle = 'rgb(' + ink + ')'
    for (let j = 0; j < (eco ? 145 : 300); j++) {
      const [a, b, d, f] = dust[i * 301 + j]
      const theta = TAU * a + t * (0.17 + 0.13 * f)
      const rho = (0.19 + b ** 0.42 * 1.18) * size
      c.globalAlpha = depth * (0.26 + 0.69 * d)
      c.fillRect(u + rho * cos(theta), v + rho * sin(theta) * (0.44 + f * 0.52), 1 + f, 1 + f)
    }
  }
  c.globalAlpha = depth
  // The white sight line remains fixed as the voices pass around it.
  const glowSize = Math.max(3, w * 0.0038)
  const Y = y + height * tilt
  glow(c, x, Y, glowSize * 10, glowSize * 10, center, 0.57)
  disc(c, x, Y, glowSize * 2.6 + iris, '#fffcebbe', 1)
  disc(c, x, Y, glowSize * 0.62, '#fff4d4')
  for (const dir of [-1, 1])
    stroke(c, x + dir * glowSize * 3.6, Y, x + dir * glowSize * 6.4, Y, '#fff9dacc', 1.1)
  c.restore()
}
