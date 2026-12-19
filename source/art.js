// Common canvas primitives and the resonating string.
const TAU = 2 * Math.PI,
  { sin, cos, pow, exp, abs, sqrt } = Math
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x))
function randomSeed(n) {
  return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296
}
const rng = randomSeed(2103)
const dust = Array.from({ length: 5000 }, () => [rng(), rng(), rng(), rng()])
function stroke(c, x, y, x2, y2, color, width = 1) {
  c.strokeStyle = color
  c.lineWidth = width
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(x2, y2)
  c.stroke()
}
function disc(c, x, y, r, col, outline = 0) {
  c.beginPath()
  c.arc(x, y, r, 0, TAU)
  if (outline) {
    c.lineWidth = outline
    c.strokeStyle = col
    c.stroke()
  } else {
    c.fillStyle = col
    c.fill()
  }
}
// Cache the radial falloff. Large gradients are expensive to rasterize every frame.
const blooms = new Map()
function glow(c, x, y, rx, ry, rgb, a) {
  let light = blooms.get(rgb)
  if (!light) {
    light = document.createElement('canvas')
    light.width = light.height = 192
    const b = light.getContext('2d')
    const g = b.createRadialGradient(96, 96, 0, 96, 96, 96)
    for (const [k, l] of [
      [0, 1],
      [0.17, 0.68],
      [0.44, 0.27],
      [0.72, 0.073],
      [1, 0],
    ])
      g.addColorStop(k, 'rgba(' + rgb + ',' + l + ')')
    b.fillStyle = g
    b.fillRect(0, 0, 192, 192)
    blooms.set(rgb, light)
  }
  const prev = c.globalAlpha
  c.globalAlpha = a * prev
  c.drawImage(light, x - rx, y - ry, rx * 2, ry * 2)
  c.globalAlpha = prev
}
function gradient(c, x, y, u, v, cols) {
  const g = c.createLinearGradient(x, y, u, v)
  cols.forEach((col, i) => g.addColorStop(i / (cols.length - 1), col))
  return g
}
let sky
function background(c, w, h, t) {
  if (!sky || sky.width !== w || sky.height !== h) {
    sky = document.createElement('canvas')
    sky.width = w
    sky.height = h
    const b = sky.getContext('2d')
    b.fillStyle = '#050710'
    b.fillRect(0, 0, w, h)
    glow(b, w * 0.34, h * 0.5, w * 0.84, h * 0.87, '32,43,86', 0.46)
    glow(b, w * 0.86, h * 0.46, w * 0.59, h * 0.74, '23,51,76', 0.36)
    for (const [i, j, k, l] of dust.slice(0, Math.min(4300, (w * h) / 270))) {
      b.fillStyle = 'rgba(190,211,255,' + (0.08 + k * k * 0.54) + ')'
      b.fillRect(i * w, j * h, l + 0.25, l + 0.25)
    }
  }
  c.drawImage(sky, 0, 0)
  for (let i = 0; i < Math.min(145, (w * h) / 6800); i++) {
    const [x, y, a, r] = dust[i],
      u = x * w + sin(t * 0.22 + i) * 7,
      v = y * h + cos(t * 0.14 + i) * 6
    c.globalAlpha = 0.47 + 0.37 * sin(t * 0.75 + i)
    disc(c, u, v, r * 0.85 + 0.33, i % 3 ? '#cde5ff' : '#ffe5b7')
    if (i % 12 === 0) glow(c, u, v, 7, 7, '158,205,255', 0.38)
  }
  c.globalAlpha = 1
}
function beacon(c, x, y, r, t, active = false) {
  c.save()
  c.globalCompositeOperation = 'lighter'
  glow(c, x, y, r * 12, r * 12, '255,113,38', 0.26)
  glow(c, x, y, r * 6, r * 6, '255,164,74', 0.55)
  glow(c, x, y, r * 13, r * 0.48, '255,202,112', 0.83)
  glow(c, x, y, r * 0.28, r * 5, '255,200,136', 0.36)
  glow(c, x, y, r * 2, r * 2, '255,221,151', 0.94)
  c.globalCompositeOperation = 'source-over'
  disc(c, x, y, r, '#fffcdf')
  disc(c, x, y, r * 1.63, '#ffe4abca', 1)
  const p = (t * 0.36) % 1
  disc(c, x, y, r * (2 + p * (active ? 4 : 2.3)), 'rgba(255,208,144,' + (1 - p) * 0.7 + ')', 0.85)
  c.restore()
}
function drawLine(c, w, h, s, m, t, dt, eco) {
  const x = w * (0.08 + 0.84 * s.x),
    y = h * 0.54,
    unit = Math.min(h * 0.152, w * 0.265),
    f = m.hz / 220
  const activeEco = eco && s.pulses?.length
  const hair = eco ? 0.98 / c.getTransform().a : 1.7
  c.globalCompositeOperation = 'lighter'
  const lilac = '143,102,241',
    blue = '55,154,252',
    warm = '255,129,61'
  glow(c, x - w * 0.23, y, w * 0.43, unit * 2.18, lilac, 0.195)
  glow(c, x + w * 0.24, y, w * 0.42, unit * 2.32, blue, 0.215)
  glow(c, x, y, w * 0.34, unit * 2.18, warm, 0.18)
  for (const sign of [-1, 1]) {
    const length = sign > 0 ? w - x : x
    const base =
      sign < 0
        ? ['#ffce89', '#ff9a65', '#f285ac', '#ae79fc', '#609bff', '#568af7']
        : ['#ffcb84', '#ffaa63', '#ffe8c8', '#76d7ff', '#4496ff', '#7768fc']
    const grad = gradient(c, x, 0, x + sign * w * 0.55, 0, base)
    // A ribbon of phase-shifted waves. All strands meet at the movable node.
    const n = Math.ceil(length / (eco ? 5 : 3.6)),
      rate = TAU * (2.1 + f * 2.15)
    for (let layer = 0; layer < 3; layer++) {
      const steps = layer === 0 ? (activeEco ? 20 : eco ? 28 : 50) : activeEco ? 8 : eco ? 12 : 24
      const amp = unit * [1, 0.69, 1.08][layer]
      const phi = t * (0.49 + 0.11 * layer) + sign * 0.66 + layer * 2.6
      const wave = (u, v) => {
        const a = u * rate * (layer === 2 ? 0.73 : 1) + (1.38 + layer * 0.38) * v + phi
        const envelope =
          (1 - exp(-u * 17)) *
          (0.78 + 0.26 * cos(11 * u - sign * phi * 0.51 + layer) + 0.17 * sin(v * 3.1 + phi)) *
          (0.45 + 0.55 * exp(-u * 1.3))
        return (
          y +
          amp *
            envelope *
            (sin(a + 0.34 * sin(u * 17 + phi + v * 2)) + 0.27 * sin(a * 1.67 - phi * 0.34 + v * 1.7))
        )
      }
      c.strokeStyle = grad
      for (let j = 0; j <= steps; j++) {
        const v = cos((j / steps) * Math.PI)
        c.globalAlpha =
          (activeEco ? 2.1 : eco ? 1.53 : 1) *
          (layer === 0 ? 0.38 : 0.21) *
          (0.82 + 0.18 * cos(j * 35))
        c.lineWidth = Math.min(hair, j % 13 === 0 ? 1.24 : 0.63)
        c.beginPath()
        c.moveTo(x, y)
        for (let i = 1; i <= n; i++) {
          const r = (i * length) / n
          c.lineTo(x + r * sign, wave(r / w, v))
        }
        c.stroke()
        if (j % (activeEco ? 13 : eco ? 6 : 4) === 0) {
          c.globalAlpha = 0.044
          c.lineWidth = 6
          c.stroke()
        }
      }
      // Scatter sparks on and around the vibrating surfaces.
      const sparks = eco ? 400 : Math.min(1240, Math.round(2 * length))
      for (let i = 0; i < sparks; i++) {
        const [a, b, d, e] = dust[i + layer * 1400]
        const u = (((a + t * 0.025 * d) % 1) * length) / w,
          v = cos(b * TAU + t * 0.17)
        const yy = wave(u, v) + (e - 0.5) * unit * (d * d * d * 0.88 + 0.031),
          xx = x + sign * u * w
        const size = 0.43 + e ** 7 * 1.4
        c.fillStyle = base[Math.min(5, Math.floor(u * 11))]
        c.globalAlpha = (0.16 + d * 0.74) * (0.76 + 0.24 * sin(i + t))
        c.fillRect(xx, yy, size, size)
      }
    }
    c.globalAlpha = 1
    glow(c, x + sign * w * 0.26, y, w * 0.36, unit * 0.57, sign < 0 ? lilac : blue, 0.13)
  }
  const rail = gradient(c, 0, 0, w, 0, [
    '#819fff11',
    '#a1bafa99',
    '#fff6db',
    '#90caff99',
    '#819fff11',
  ])
  stroke(c, 0, y, w, y, rail, 1)
  const n = w < 620 ? 40 : 100
  for (let i = 0; i <= n; i++) {
    const u = w * (0.08 + (0.84 * i) / n),
      dy = i % 5 === 0 ? 5 : 2
    stroke(c, u, y - dy, u, y + dy, '#ffffff57', 0.8)
  }
  for (const u of [w * 0.08, w * 0.92]) disc(c, u, y, 2.8, '#ffecd4')
  glow(c, x, y, w * 0.33, unit * 0.43, warm, 0.32)
  c.fillStyle = '#ffbc67'
  for (let i = 0; i < (eco ? 360 : Math.min(w, 900)); i++) {
    const [a, b, d, e] = dust[i]
    c.globalAlpha = 0.82 * e
    const xx = x + (a - 0.5) * w * 0.59,
      yy = y + (b - 0.5) * unit * 3 * d * d + 6 * cos(t + i)
    c.fillRect(xx, yy, 1.35, 1.35)
  }
  c.globalAlpha = 1
  if (s.pulses?.length) drawReflections(c, w, y, unit, s.pulses, eco)
  beacon(c, x, y, clamp(w * 0.009, 8, 16), t, s.active)
}

// Draw a pulse pair on the original string. Each pair leaves a stationary
// pattern behind. Its fixed nodes divide the string into harmonic segments.
function drawReflections(c, w, y, unit, pulses, eco) {
  const xAt = (x) => w * (0.08 + 0.84 * x)
  const n = eco ? 105 : 225
  const hues = ['#ffb273', '#8ae4ff']
  const colors = ['255,120,54', '70,203,255']
  c.save()
  for (const p of pulses) {
    const gain = p.energy * (0.7 + 0.3 * p.hit)
    const amp = unit * 0.64 * gain
    const mode = p.mode * Math.PI
    const phase = p.age * (4 + p.mode * 1.8)
    const paint = gradient(c, xAt(0), 0, xAt(1), 0, ['#83d7ff', '#f9e5ff', '#fff7c9', '#ffa580'])
    c.strokeStyle = paint
    c.globalAlpha = gain
    const steps = eco ? 4 : 8
    for (let k = -steps; k <= steps; k++) {
      const v = k / steps
      c.beginPath()
      for (let i = 0; i <= n; i++) {
        const x = i / n
        const standing = sin(x * mode) * cos(phase + v * 1.2)
        let pulse = 0
        for (const ray of p.rays) {
          const z = (x - ray.x) * 19
          pulse += exp(-z * z) * cos(z * 3 + v) * 0.73
        }
        c.lineTo(xAt(x), y + amp * (standing + pulse))
      }
      c.globalAlpha = gain * (k === 0 ? 0.98 : eco ? 0.48 : 0.33)
      c.lineWidth = eco ? 0.97 / c.getTransform().a : k === 0 ? 1.7 : 0.84
      c.stroke()
    }
    c.globalAlpha = gain
    for (let j = 0; j <= p.mode; j++) {
      const px = xAt(j / p.mode)
      glow(c, px, y, 22, unit * 0.4, '210,175,255', 0.61)
      disc(c, px, y, 4, '#fff3dc')
      disc(c, px, y, 7 + 3 * p.hit, '#fff0bd', 0.88)
    }
    for (let j = 0; j < 2; j++) {
      const ray = p.rays[j],
        px = xAt(ray.x)
      glow(c, px, y, w * 0.075, unit * 0.86, colors[j], 0.87)
      glow(c, px, y, 9, unit * (0.63 + 0.46 * p.hit), colors[j], 0.88)
      disc(c, px, y, 5.8, hues[j])
      disc(c, px, y, 11 + p.hit * 14, hues[j], 1.35)
      c.fillStyle = hues[j]
      for (let i = 0; i < (eco ? 65 : 155); i++) {
        const [a, b, d, e] = dust[i + 500 * j]
        const f = (a + p.age * 0.84) % 1
        const r = 1.1 + 1.9 * d
        c.globalAlpha = gain * (1 - f)
        c.fillRect(px - ray.dir * w * f * 0.113, y + unit * (b - 0.5) * f * (0.89 + p.hit * e), r, r)
      }
      c.globalAlpha = gain
    }
  }
  c.restore()
}
