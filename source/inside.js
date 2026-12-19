// Genesis: each recorded gesture is the skyline of a small, navigable sea.
// The pinned note sets the tide. The foreground is projected towards the
// viewer while a ring of sixteen pillars follows the original musical score.
function drawInside(c, w, h, s, m, t, dt, eco) {
  const index = s.visited,
    path = s.insidePath
  const palettes = [
    ['58,172,255', '255,182,80'],
    ['128,79,240', '255,123,173'],
    ['15,204,184', '174,240,255'],
    ['255,96,125', '255,198,91'],
  ]
  const [base, hot] = palettes[(index + s.origin) % 4]
  const u = s.diveDepth,
    tr = s.diveAge,
    z0 = h * 0.555,
    scale = Math.min(w * 0.33, h * 0.27)
  const X = w * 0.5 + (s.x - 0.5) * w * 0.24,
    Y = z0 - scale * 0.29
  const note = m.phrase[index],
    tilt = 0.07 * (s.y - 0.5),
    angle = tr * 0.17
  c.save()
  c.globalCompositeOperation = 'source-over'
  c.fillStyle = 'rgba(3,4,16,' + u + ')'
  c.fillRect(0, 0, w, h)
  c.globalCompositeOperation = 'lighter'
  c.globalAlpha = u
  glow(c, X, Y, w * 0.77, h * 0.61, base, 0.33)
  glow(c, X, z0, w * 0.68, h * 0.23, hot, 0.32)
  const radius = scale * (0.62 + 0.13 * (1 - s.y))
  // Colored threads from the square of the singing wave form an aurora.
  for (let k = 0; k < (eco ? 26 : 56); k++) {
    const q = k / (eco ? 26 : 56)
    c.beginPath()
    for (let j = 0; j <= 124; j++) {
      const f = j / 124
      const a = TAU * f * 1.6 + angle - 0.9 * s.x + q
      const yy =
        0.37 +
        0.066 * sin(a * 1.5 + t * 0.08) +
        0.057 * cos(a * 2.37 + q * 1.7) +
        q * 0.088 -
        0.08 * sin(q * 2) * cos(a)
      c.lineTo(w * f, h * yy)
    }
    c.strokeStyle = 'rgba(' + base + ',' + (0.08 + 0.11 * q) + ')'
    c.lineWidth = 1
    c.stroke()
  }
  for (let i = 0; i < (eco ? 490 : 950); i++) {
    const [p, q, d, r] = dust[i]
    c.fillStyle = i % 2 ? '#ffeaba' : '#c6eeff'
    c.globalAlpha = u * (0.25 + 0.22 * cos(i + t))
    c.fillRect(w * ((p + t * 0.008 * d) % 1), z0 * (1 - q ** 2), r * 1.7, r * 1.7)
  }
  c.globalAlpha = u
  // The star visitor sees the other 15 notes as distant pillars.
  for (let i = 0; i < 16; i++) {
    const q = (i / 16 + tr * 0.009) % 1,
      x = w * q
    const high = s.memories[i].x
    const height = h * (0.02 + 0.13 * high) + 4 * sin(i + tr)
    const light = i === m.step ? 1 : 0.25
    glow(c, x, z0 - height / 2, w * 0.034, height, base, 0.44 * light)
    stroke(c, x, z0, x, z0 - height, 'rgba(' + hot + ',' + light + ')', 1.1)
    glow(c, x, z0 - height, 23, 23, hot, 0.8 * light)
    disc(c, x, z0 - height, 1.9, '#fff5dd')
  }
  c.save()
  c.beginPath()
  c.rect(0, 0, w, z0)
  c.clip()
  const g = gradient(c, X, Y - radius, X, z0, [
    'rgba(' + hot + ',.04)',
    'rgba(' + hot + ',.48)',
    'rgba(' + hot + ',.85)',
  ])
  disc(c, X, Y, radius, g)
  glow(c, X, Y, radius * 2, radius * 2, hot, 0.52)
  for (let i = 0; i < 9; i++) {
    disc(
      c,
      X,
      Y,
      radius * (1.02 + 0.034 * i + 0.018 * sin(tr + i * 0.6)),
      'rgba(' + hot + ',' + (0.61 - 0.058 * i) + ')',
      i === 0 ? 1.8 : 0.72,
    )
  }
  for (let i = 0; i < 160; i++) {
    const a = (i / 160) * TAU
    const amp = 0.046 + 0.068 * sin(a * index + angle) * cos(a * 3 + tr * 1.34)
    const r = radius * (1.38 + amp)
    stroke(
      c,
      X + radius * 1.36 * cos(a),
      Y + radius * 1.36 * sin(a),
      X + r * cos(a),
      Y + r * sin(a),
      'rgba(' + hot + ',.66)',
      0.85,
    )
  }
  // A visible history of the saved gesture floats within the stellar disk.
  const trail =
    path.length > 1
      ? path
      : [
          { x: 0, y: 0.46 },
          { x: 0.5, y: s.memories[index].y },
          { x: 1, y: 0.46 },
        ]
  for (let k = 0; k < 14; k++) {
    c.beginPath()
    for (let j = 0; j <= 100; j++) {
      const q = j / 100,
        p = q * (trail.length - 1),
        n = Math.floor(p),
        a = trail[n],
        b = trail[n + 1] || a
      const v = a.y + (b.y - a.y) * (p - n)
      c.lineTo(
        X + (q - 0.5) * radius * 1.68,
        Y + radius * ((v - 0.8) * 0.57 + 0.074 * sin(q * TAU * 3 + t + k * 0.31)),
      )
    }
    c.lineWidth = 1
    c.strokeStyle = 'rgba(245,243,255,.43)'
    c.stroke()
  }
  c.restore()
  // Far-to-near projected wave mesh. The bright path is reflected starlight.
  const rows = eco ? 48 : 75,
    cols = eco ? 84 : 130
  let last = []
  for (let i = 0; i <= rows; i++) {
    const d = ((i + ((tr * 4) % 1)) / rows) ** 2
    const row = []
    c.beginPath()
    for (let j = 0; j <= cols; j++) {
      const q = j / cols - 0.5,
        xx = w * (q + 0.5)
      const f = (q * 4 + s.x - 0.5) / (0.12 + sqrt(d))
      const surface =
        0.51 * sin(f * 3 + tr * 1.5 + 5 * d) +
        0.26 * sin(f * 7 + tr * 1.36 + note * 0.0015) +
        0.23 * cos(f * 11 - tr * 1.6 + d * 7)
      const yy = z0 + h * (d * 0.48 + surface * (0.006 + 0.128 * d) + tilt * q * d)
      row.push([xx, yy])
      c.lineTo(xx, yy)
    }
    c.strokeStyle = 'rgba(' + base + ',' + (0.34 + 0.28 * (1 - d)) + ')'
    c.lineWidth = 0.83
    c.stroke()
    if (i > 0) {
      c.beginPath()
      for (let j = 0; j <= cols; j += 2) {
        c.moveTo(...last[j])
        c.lineTo(...row[j])
      }
      c.strokeStyle = 'rgba(' + base + ',.19)'
      c.lineWidth = 0.76
      c.stroke()
    }
    last = row
    const xx = X + (s.x - 0.5) * w * d * 0.15 + w * 0.04 * sin(43 * d + t) * sqrt(d)
    glow(c, xx, z0 + h * 0.48 * d, (0.08 + 0.087 * d) * w, 2 + d * 5, hot, 0.46 * (1 - d))
  }
  glow(c, X, z0, w * 0.71, h * 0.023, hot, 0.95)
  glow(c, X, z0, w * 0.55, h * 0.14, hot, 0.24)
  if (s.active) beacon(c, w * (0.08 + 0.84 * s.x), h * (0.37 + 0.34 * s.y), 8, t, true)
  c.restore()
}
