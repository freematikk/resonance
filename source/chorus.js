// The procession and the eclipse. All positions are shared with the stereo
// voices. A wake of light follows the same path at an earlier beat.
const Chorus = (() => {
  const { PI, min, max } = Math
  const gold = '255,174,74',
    frost = '87,219,255',
    orchid = '177,113,255',
    coral = '255,95,112'
  const colors = [gold, frost, coral, orchid]
  const ink = (rgb, a) => 'rgba(' + rgb + ',' + a + ')'
  const water = document.createElement('canvas')
  let shore
  function terrain(c, w, h, eclipse) {
    const skyline = 0.724 * h
    if (!shore || shore.width !== w || shore.height !== h || shore.eclipse !== eclipse) {
      shore = document.createElement('canvas')
      shore.width = w
      shore.height = h
      shore.eclipse = eclipse
      const b = shore.getContext('2d')
      const r = randomSeed(4839)
      for (let layer = 0; layer < 4; layer++) {
        const ridge = []
        b.fillStyle = (
          eclipse
            ? ['#812b52', '#49163b', '#260f2d', '#0d0a21']
            : ['#314982', '#212e65', '#121a44', '#080d27']
        )[layer]
        b.beginPath()
        for (let x = 0; x <= w + 3; x += 3) {
          const u = x / w
          const noise =
            sin(u * 21 + layer * 7) * 0.28 +
            sin(u * 65 + layer) * 0.13 +
            cos(u * 104) * 0.05 +
            sin(u * 184 + layer) * 0.03
          const y =
            skyline -
            h *
              (0.066 - layer * 0.018 + (0.18 - layer * 0.022) * pow(abs(u - 0.5) * 2, 3)) *
              max(0.14, 0.88 + noise + 0.04 * r())
          ridge.push([x, y])
          b.lineTo(x, y)
        }
        b.lineTo(w, skyline + 1)
        b.lineTo(0, skyline + 1)
        b.fill()
        for (const [x, y] of ridge) {
          if (r() < 0.098) {
            const v = y + r() * (skyline - y),
              d = 2 + r() * 4
            glow(b, x, v, d, d, eclipse ? coral : frost, 0.44)
            b.fillStyle = '#ffe0b7b0'
            b.fillRect(x, v, 1, 1)
          }
        }
      }
    }
    c.drawImage(shore, 0, 0)
  }
  function lake(c, w, h, t, eco) {
    const y = h * 0.724,
      scale = c.getTransform().a
    const W = Math.ceil(w * 0.72),
      H = Math.ceil(h * 0.265)
    if (water.width !== W || water.height !== H) {
      water.width = W
      water.height = H
    }
    const b = water.getContext('2d')
    b.drawImage(c.canvas, 0, (y - H) * scale, w * scale, H * scale, 0, 0, W, H)
    c.save()
    c.fillStyle = '#03051a'
    c.fillRect(0, y, w, h - y)
    for (let i = 0; i < h - y; i += eco ? 3 : 2) {
      const p = i / (h - y)
      c.globalAlpha = 0.6 * (1 - p) ** 1.7 * (0.75 + 0.25 * sin(i * 14 + t))
      const dx = (1.5 + 19 * p) * (sin(i * 0.67 + t * 1.3) + 0.47 * sin(i * 11.1 + t * 2.1))
      const row = clamp(H - i * 0.805 + dx * 0.68 - 3, 0, H - 3)
      c.drawImage(water, 0, row, W, 3, dx - 2, y + i, w + 4, eco ? 3 : 2)
    }
    c.restore()
  }
  function sky(c, w, h, j, t, eco) {
    c.save()
    c.globalCompositeOperation = 'lighter'
    glow(c, w * 0.56, h * 0.625, w * 0.66, h * 0.45, '66,86,225', 0.74)
    glow(c, w * 0.35, h * 0.57, w * 0.6, h * 0.23, '7,190,187', 0.51)
    const strands = eco ? 56 : 109
    for (let i = 0; i < strands; i++) {
      const f = i / strands,
        height = h * 0.41 * f ** 1.28
      const color =
        i < strands * 0.34 ? '68,247,205' : i < strands * 0.66 ? '31,161,255' : '136,73,251'
      c.beginPath()
      for (let k = -2; k <= 116; k++) {
        const u = k / 110,
          a = 8 * u + t * 0.23
        const fold = 0.087 * sin(a) + 0.045 * sin(1.8 * a + 0.46 * t) + 0.012 * sin(a * 5.3 + f)
        const x = w * (u + f * 0.039 * cos(a))
        const y =
          h * (0.443 + fold + 0.032 * sin(u * 13 - f * 5 + t * 0.43)) -
          height * (0.58 + 0.42 * sin(6 * u - t * 0.21))
        c.lineTo(x, y)
      }
      c.strokeStyle = ink(color, 0.027 + 0.045 * (1 - f))
      c.lineWidth = 1.4 + f * 5
      c.stroke()
    }
    for (let i = 0; i < 16; i++) {
      const x = (w * (i + 0.5)) / 16,
        a = (8 * (i + 0.5)) / 16 + t * 0.23
      const y = h * (0.49 + 0.045 * cos(a * 2) + 0.055 * sin(a))
      const len = (0.12 + 0.19 * j.path[(i * 7) % j.path.length].x) * h
      glow(
        c,
        x,
        y - len * 0.5,
        w * 0.032,
        len,
        colors[i % 4],
        i === Math.floor(j.beat) % 16 ? 0.19 : 0.045,
      )
    }
    c.restore()
  }
  function eclipse(c, w, h, j, t, eco) {
    const x = w * j.shadow,
      y = h * 0.462,
      r = w * j.width
    // A broad, tilted shadow below a circular corona. The shadow's
    // horizontal cross-section is also the choir's mute control.
    const radius = min(r, h * 0.292)
    const flame = 1 - 0.3 * j.width
    c.save()
    c.globalCompositeOperation = 'lighter'
    glow(c, w * 0.48, h * 0.58, w * 0.91, h * 0.38, '177,39,83', 0.69)
    glow(c, x, y, radius * 3.95, radius * 3.5, '255,54,27', 0.67)
    glow(c, x, y, radius * 2.33, radius * 2.3, '255,110,41', 0.98)
    glow(c, x, y, radius * 1.61, radius * 1.59, '255,210,120', 0.98)
    glow(c, x, y, w * 1.2, h * 0.02, gold, 0.46)
    c.translate(x, y)
    const count = eco ? 440 : 930
    for (let k = 0; k < count; k++) {
      const a = (k / count) * TAU
      const l =
        (0.09 + 0.18 * (1 + sin(a * 9 + t * 0.44) * cos(a * 4 + t * 0.63))) *
        (0.2 + dust[k][1] ** 3 * 2)
      const d = a + t * 0.034
      const z = radius * (1 + l)
      c.beginPath()
      c.moveTo(radius * 0.993 * cos(d), radius * 0.993 * sin(d))
      c.quadraticCurveTo(
        (radius + z) * 0.51 * cos(d),
        (radius + z) * 0.51 * sin(d),
        z * cos(d + l * 0.15),
        z * sin(d + l * 0.15),
      )
      c.strokeStyle = ink(k % 5 ? gold : coral, 0.08 + 0.24 * dust[k][0])
      c.lineWidth = dust[k][2] + 0.23
      c.stroke()
    }
    for (let i = 0; i < 14; i++) {
      c.beginPath()
      for (let k = 0; k <= 260; k++) {
        const a = (TAU * k) / 260
        const v =
          radius *
          (1.004 +
            i * 0.004 +
            sin(8 * a + t + i * 0.16) * 0.024 * cos(13 * a + i * 0.47 - t * 0.72))
        c.lineTo(v * cos(a), v * sin(a))
      }
      c.strokeStyle = ink(gold, 0.28)
      c.lineWidth = 0.77
      c.stroke()
    }
    c.globalCompositeOperation = 'source-over'
    disc(c, 0, 0, radius, '#07051a')
    glow(c, radius * 0.34, radius * 0.22, radius * 0.58, radius * 0.63, '62,17,60', 0.27)
    disc(c, 0, 0, radius, '#fff5d5', 1.5)
    const a = t * 0.19 - 1
    glow(c, radius * cos(a), radius * sin(a), radius * 0.54, radius * 0.34, gold, flame)
    glow(c, radius * cos(a), radius * sin(a), radius * 0.25, radius * 0.15, '255,249,205', 1)
    c.restore()
    c.fillStyle = gradient(c, x - r, 0, x + r, 0, [
      '#03021200',
      '#06041db9',
      '#09051794',
      '#06041db9',
      '#03021200',
    ])
    c.fillRect(x - r, y, 2 * r, h * 0.69 - y)
  }
  function singer(c, x, y, size, col, level, t, accent, pitch, eco) {
    const pulse = 0.58 + 0.32 * accent + 0.15 * sin(t * 3)
    c.save()
    c.translate(x, y)
    c.scale(size, size)
    c.lineWidth = 0.008
    c.globalAlpha = 0.16 + 0.84 * level
    c.globalCompositeOperation = 'lighter'
    glow(c, 0, 0, 0.96, 1.62, col, 0.39 * pulse)
    glow(c, 0, -0.39, 0.6, 0.73, col, 0.61 * pulse)
    // Elliptic halos swell with the current note.
    for (let i = 0; i < 4; i++) {
      const phase = (i / 4 + t * 0.22) % 1
      const r = 0.218 + phase * 0.54 * pulse
      disc(c, 0, -0.41, r, ink(col, (1 - phase) * 0.7), 0.008)
    }
    const ring = 0.243 + 0.034 * pitch
    disc(c, 0, -0.41, ring, '#ffe5caae', 0.011)
    for (let i = 0; i < 18; i++) {
      const a = (TAU * i) / 18 + t * 0.35
      disc(c, ring * cos(a), -0.41 + ring * sin(a), 0.009, ink(col, 0.95))
    }
    // A fan of illuminated pleats tied at the neck. Wind rolls through
    // the hem while each sung vowel lifts the shoulders.
    const n = eco ? 29 : 49
    for (let i = 0; i < n; i++) {
      const q = (2 * i) / (n - 1) - 1
      c.beginPath()
      for (let k = 0; k <= 24; k++) {
        const p = k / 24
        const width = 0.045 + 0.15 * sin(PI * p ** 0.5) * exp(-p * 2.7) + 0.315 * p ** 1.5
        const wave = 0.083 * sin(5 * p + t * 1.42 + 0.54 * q) * p
        const z = 0.04 * sin(7 * q + t * 2 + p * 3) * p
        c.lineTo(width * q + wave + z, -0.283 + p * (0.95 - 0.12 * abs(q) + 0.041 * sin(q * 6 + t)))
      }
      c.lineWidth = i % 6 ? 0.006 : 0.012
      c.strokeStyle = ink(
        i % 6 ? col : '255,237,210',
        0.24 + (0.45 + 0.25 * accent) * sin(q * 7 + t) ** 2,
      )
      c.stroke()
    }
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 9; i++) {
        const f = i / 9
        c.beginPath()
        c.moveTo(0.06 * sign, -0.19)
        c.bezierCurveTo(
          0.27 * sign,
          -0.18,
          0.24 * sign,
          0.12 + f * 0.13,
          0.44 * sign,
          0.045 + f * 0.18 - accent * 0.17 + 0.03 * sin(t),
        )
        c.strokeStyle = ink(col, 0.5)
        c.lineWidth = 0.007
        c.stroke()
      }
    }
    glow(c, 0, -0.408, 0.266, 0.277, col, 0.95)
    disc(c, 0, -0.41, 0.092, '#fff5dc')
    glow(c, 0, -0.41, 0.49, 0.025, col, 0.99)
    glow(c, 0, 0.12, 0.23, 0.88, col, 0.57 * pulse)
    glow(c, 0, 0.62, 0.5, 0.055, col, 0.76)
    c.restore()
  }
  function draw(c, w, h, s, m, t, dt, eco) {
    const j = s.journey,
      dark = s.room === 18
    if (dark) eclipse(c, w, h, j, t, eco)
    else sky(c, w, h, j, t, eco)
    terrain(c, w, h, dark)
    c.globalCompositeOperation = 'lighter'
    if (!dark) {
      const path = j.path
      c.strokeStyle = gradient(c, 0, 0, w, 0, [
        '#7570e0',
        '#94fcff',
        '#ffe391',
        '#ff6797',
        '#c7adff',
      ])
      const strands = eco ? 11 : 20
      for (let n = 0; n < strands; n++) {
        c.beginPath()
        for (let k = 0; k < path.length; k++) {
          const p = path[k],
            a = (k / path.length) * TAU
          c.lineTo(
            p.x * w,
            p.y * h +
              ((min(h, w) * 0.036 * n) / strands) * sin(4 * a + n * 0.34 + t) * cos(a * 2 - t),
          )
        }
        c.lineWidth = 0.7
        c.globalAlpha = n ? 0.18 : 0.97
        c.stroke()
      }
      c.globalAlpha = 1
      for (let i = 0; i < 16; i++) {
        const p = Journey.point(path, i / 16),
          r = i === m.step ? 4 : 1.7
        glow(c, p.x * w, p.y * h, r * 6, r * 6, colors[i % 4], 0.72)
        disc(c, p.x * w, p.y * h, r, '#fff4d3')
      }
    }
    const size = min(w * 0.122, h * 0.175)
    for (let i = 0; i < 4; i++) {
      const a = j.singers[i],
        v = m.singers[i],
        col = colors[i],
        note = s.memories[v.step]
      const accent = exp(-m.phase * 3) * (0.9 - 0.46 * note.y)
      const x = a.x * w,
        y = a.y * h
      if (!dark)
        for (let n = 0; n < 68; n++) {
          const p = Journey.point(j.path, a.u - n * 0.00198)
          disc(c, p.x * w, p.y * h, 2.5 * (1 - n / 68) + 0.1, ink(col, 0.94 * (1 - n / 68)))
        }
      for (let k = 0; k < 24; k++) {
        const q = dust[i * 55 + k],
          f = (q[0] + t * 0.27) % 1
        const xx = x + size * (q[1] - 0.5) * 1.26
        const yy = y + size * (0.68 - f * 1.67)
        disc(c, xx, yy, q[2] * 1.46, ink(col, sin(f * PI) * a.level))
      }
      singer(c, x, y, size * (0.84 + 0.24 * note.x), col, a.level, t + i, accent, note.x, eco)
    }
    c.globalCompositeOperation = 'source-over'
    lake(c, w, h, t, eco)
    c.globalCompositeOperation = 'lighter'
    for (let i = 0; i < (eco ? 380 : 840); i++) {
      const [u, v, f, a] = dust[i],
        x = u * w,
        y = h * (0.726 + 0.258 * v * v)
      const k = (sin(t * (0.7 + f) + u * 74 + v * 94) + 1) * 0.37
      stroke(
        c,
        x,
        y,
        x + (3 + v * 10) * f,
        y,
        ink(dark ? gold : colors[i % 4], k * (1 - v)),
        0.38 + a * 0.53,
      )
    }
    if (!dark && s.active) {
      const end = Journey.point(j.path, 0.5)
      glow(c, end.x * w, end.y * h, 16, 16, gold, 0.84)
      disc(c, end.x * w, end.y * h, 3, '#fff9d2')
    }
    for (let i = 0; i < 93; i++) {
      const [u, v, f, a] = dust[i + 35],
        x = w * u + sin(i + t * 0.23) * 26,
        y = h * (0.724 - ((v + t * 0.027) % 1) * 0.56)
      const d = 0.48 + f ** 3 * 1.45
      glow(c, x, y, d * 6, d * 6, gold, 0.24 + 0.25 * sin(i + t) ** 2)
      disc(c, x, y, d, ink(gold, a * 0.7 + 0.25))
    }
  }
  return { draw }
})()
