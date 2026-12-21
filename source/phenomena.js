// Four encounters with a sound in motion. The journey owns the clock and
// all controls. These renderers derive each frame directly from that state.
const Phenomena = (() => {
  const { min, max, floor, PI } = Math
  const gold = '255,174,77',
    rose = '255,78,129',
    sky = '58,197,255',
    ice = '110,247,255',
    mint = '59,255,189',
    blue = '68,100,255',
    purple = '166,87,255',
    white = '255,246,215'
  const ink = (rgb, a) => 'rgba(' + rgb + ',' + a + ')'
  function trace(c, col, a, width = 1) {
    c.strokeStyle = ink(col, a)
    c.lineWidth = width
    c.stroke()
  }
  function ring(c, x, y, rx, ry, a, col, alpha, width = 1) {
    c.beginPath()
    c.ellipse(x, y, rx, ry, a, 0, TAU)
    trace(c, col, alpha, width)
  }
  function flare(c, x, y, r, col, power = 1) {
    glow(c, x, y, r * 6, r * 6, col, 0.42 * power)
    glow(c, x, y, r * 11, r * 0.37, col, 0.79 * power)
    glow(c, x, y, r * 2, r * 2, col, 0.95 * power)
    disc(c, x, y, r * 0.59, ink(white, 0.96 * power))
  }
  function tile(w, h) {
    const el = document.createElement('canvas')
    el.width = Math.ceil(w)
    el.height = Math.ceil(h)
    return el.getContext('2d')
  }
  function shape(c, pts, paint) {
    c.beginPath()
    for (const [x, y] of pts) c.lineTo(x, y)
    c.closePath()
    c.fillStyle = paint
    c.fill()
  }

  // Echo Canyon. Keep the far peaks fixed while glacial pillars in the
  // foreground slide apart. Fine rock strata are drawn just once.
  let valley
  function landscape(w, h) {
    const W = min(1880, Math.ceil(w * 1.22)),
      H = min(1270, Math.ceil(h * 1.22))
    const skybox = tile(W, H),
      rand = randomSeed(713)
    skybox.scale(W / w, H / h)
    const b = skybox,
      horizon = 0.649 * h
    b.fillStyle = gradient(b, 0, 0.18 * h, 0, horizon, [
      '#34237500',
      '#5329883d',
      '#ba578b85',
      '#fa896ce8',
      '#ffdb90',
    ])
    b.fillRect(0, 0.18 * h, w, horizon - 0.18 * h)
    b.globalCompositeOperation = 'lighter'
    glow(b, w * 0.5, h * 0.555, w * 0.42, h * 0.155, '255,107,46', 0.42)
    glow(b, w * 0.5, h * 0.456, w * 0.2, h * 0.287, '255,113,32', 0.23)
    // Distant haze over fractured ridge lines.
    for (let i = 0; i < 260; i++) {
      const x = w * rand(),
        y = h * (0.31 + rand() * 0.28)
      glow(
        b,
        x,
        y,
        w * (0.011 + rand() * 0.09),
        h * (0.0007 + 0.007 * rand()),
        i % 3 ? rose : gold,
        rand() * 0.15,
      )
    }
    b.globalCompositeOperation = 'source-over'
    for (let k = 0; k < 5; k++) {
      const pts = [[0, horizon]]
      const N = 512,
        ys = [rand(), rand()]
      for (let l = 2; l <= N; l *= 2) {
        for (let i = l - 1; i > 0; i -= 2)
          ys.splice(
            (i + 1) / 2,
            0,
            (ys[(i - 1) / 2] + ys[(i + 1) / 2]) * 0.5 + ((rand() - 0.5) * 1.36) / l ** 0.67,
          )
      }
      for (let i = 0; i <= N; i++) {
        const u = i / N
        const py = h * (0.568 + k * 0.018 - (ys[i] - 0.4) * 0.123 - abs(u - 0.5) * 0.35)
        pts.push([u * w, min(horizon, py)])
      }
      pts.push([w, horizon])
      shape(
        b,
        pts,
        gradient(b, 0, 0.42 * h, 0, horizon, [
          ['#934478', '#773374', '#532762', '#38224e', '#121435'][k],
          ['#ffac7f', '#ff947e', '#ce6685', '#a44b7e', '#703670'][k],
        ]),
      )
    }
    b.fillStyle = gradient(b, 0, horizon, 0, 0.852 * h, [
      '#ad477c',
      '#45265d',
      '#151435',
      '#0b0c2000',
    ])
    b.fillRect(0, horizon, w, h * 0.21)
    b.globalCompositeOperation = 'lighter'
    glow(b, w * 0.5, horizon, w * 0.27, h * 0.086, gold, 0.55)
    for (let i = 0; i < 1450; i++) {
      const d = rand(),
        x = w * (0.5 + (rand() - 0.5) * (0.085 + 0.72 * d))
      b.fillStyle = ink(i % 3 ? gold : rose, rand() * 0.41 * (1 - d))
      b.fillRect(x, horizon + h * 0.154 * d, rand() * (2 + w * d * 0.023), 0.34 + rand() * 0.84)
    }
    const sides = [-1, 1].map((sign) => {
      const g = tile(W * 0.46, H)
      g.scale(W / w, H / h)
      g.translate(w * 0.42, 0)
      // Splintered columns of amethyst form the two opposing walls.
      for (let row = 0; row < 4; row++) {
        let x = w * (0.009 - 0.032 * row)
        for (let i = 0; x > -0.46 * w; i++) {
          const thick = w * (0.009 + rand() * 0.032) * (1 + row * 0.13)
          const peak =
            h *
            (0.346 +
              0.064 * row +
              rand() * 0.114 -
              0.38 * abs(x / w) +
              0.029 * cos((x / w) * 48 + sign))
          const base = h * (0.697 + 0.026 * row + rand() * 0.037)
          const width = thick * (1.13 + rand() * 0.54)
          const lift = h * rand() * 0.044
          const a = x - width * 0.59,
            end = x - w * (0.01 + 0.03 * rand())
          const corners = [
            [x - width, peak + lift],
            [a, peak],
            [x, peak + lift * 0.38],
            [end, base],
            [end - width * 1.48, base + h * 0.022],
          ]
          const stratum =
            row === 0 ? '#532955' : row === 1 ? '#261d43' : row === 2 ? '#191633' : '#0b1027'
          shape(g, corners, gradient(g, x, peak, x, base, [stratum, '#120f29', '#080c1d']))
          const lit = row === 0 ? gold : row === 1 ? rose : purple
          const intensity = (0.28 + 0.48 * rand()) * (1 - row * 0.17)
          shape(
            g,
            [corners[1], corners[2], corners[3], [end - width * 0.75, base]],
            gradient(g, x, peak, x, base, [ink(lit, intensity), ink(lit, 0.085), '#100e2300']),
          )
          shape(
            g,
            [corners[0], corners[1], corners[2], [a, peak + lift * 1.94]],
            ink(lit, intensity * 0.76),
          )
          shape(
            g,
            [
              [a, peak + lift],
              [end - width * 0.23, base],
              [end - width, base],
            ],
            '#07091a69',
          )
          stroke(g, x, peak + lift * 0.38, end, base, ink(lit, intensity), 0.86)
          stroke(g, a, peak, x, peak + lift * 0.38, ink(white, intensity), 0.94)
          for (let n = 0; n < 8; n++) {
            const u = rand() * 0.8,
              v = rand() * 0.75
            const X = x + (end - x) * u - width * v,
              Y = peak + (base - peak) * u
            stroke(
              g,
              X,
              Y,
              X + (end - x) * 0.18,
              Y + (base - peak) * 0.18,
              ink(lit, rand() * 0.25),
              0.67,
            )
          }
          x -= thick
        }
      }
      g.globalCompositeOperation = 'destination-in'
      g.fillStyle = gradient(g, 0, h * 0.19, 0, h * 0.846, [
        '#0000',
        '#000',
        '#000',
        '#000',
        '#000',
        '#0000',
      ])
      g.fillRect(-w * 0.42, 0, w * 0.46, h)
      return g.canvas
    })
    return { skybox: skybox.canvas, sides, w, h }
  }

  function canyon(c, w, h, j, t, eco) {
    if (!valley || valley.w !== w || valley.h !== h) valley = landscape(w, h)
    const f = min(w, h),
      cx = w * 0.5,
      cy = h * 0.519
    const d = w * (0.13 + (0.28 * (j.gap - 40)) / 200),
      r = min(f * 0.075, d * 0.34)
    const moon = f * 0.042,
      my = h * 0.367
    c.drawImage(valley.skybox, 0, 0, w, h)
    c.globalCompositeOperation = 'lighter'
    glow(c, cx, my, moon * 4, moon * 4, gold, 0.43)
    glow(c, cx, my, moon * 1.8, moon * 1.8, rose, 0.67)
    c.globalCompositeOperation = 'source-over'
    disc(c, cx, my, moon, gradient(c, 0, my - moon, 0, my + moon, ['#391750', '#c05262']))
    c.globalCompositeOperation = 'lighter'
    disc(c, cx, my, moon, ink(gold, 0.97), 1.6)
    for (let k = 1; k <= 3; k++) disc(c, cx, my, moon * (1.1 + k * 0.26), ink(gold, 0.26 / k), 0.82)
    flare(c, cx + moon * cos(0.37 * t), my + moon * sin(0.37 * t), moon * 0.113, white)
    // A glint on the water travels beneath the pulse.
    for (let i = 0; i < (eco ? 82 : 205); i++) {
      const [u, v, a, b] = dust[1600 + i],
        y = h * (0.651 + 0.132 * u)
      const x = cx + (v - 0.5) * (0.39 * u + 0.04) * w + sin(t * 2 + u * 47) * 4
      c.fillStyle = ink(white, (0.34 + 0.31 * sin(t * 1.9 + i)) * (1 - u) * a)
      c.fillRect(x, y, 2 + b * w * 0.009, 0.74 + a)
    }
    c.globalCompositeOperation = 'source-over'
    for (const side of [-1, 1]) {
      c.save()
      c.translate(cx + side * d, 0)
      c.scale(-side, 1)
      c.drawImage(valley.sides[side < 0 ? 0 : 1], -0.42 * w, 0, 0.46 * w, h)
      c.restore()
    }
    c.globalCompositeOperation = 'lighter'
    const ends = [cx - d, cx + d],
      colors = [ice, gold]
    const sparks = [0, 0]
    const wave = gradient(c, cx - d, 0, cx + d, 0, [
      ink(ice, 0.97),
      ink(white, 0.73),
      ink(gold, 0.96),
    ])
    for (let k = 0; k < 12; k++) {
      c.beginPath()
      for (let i = 0; i <= 72; i++) {
        const a = i / 72
        const amp = sin(a * PI) * r * (0.065 + 0.086 * sin(11 * a + k * 0.22 + t))
        c.lineTo(cx - d + d * 2 * a, cy + amp * sin(21 * a + k * 0.54 - t * 2.1))
      }
      c.strokeStyle = wave
      c.globalAlpha = 0.14
      c.lineWidth = 0.78
      c.stroke()
    }
    c.globalAlpha = 1
    for (const p of j.pulses) {
      const leg = p.gap / 343,
        travel = p.age / leg
      sparks[0] = max(sparks[0], exp(-p.age * 9), travel >= 2 ? exp(-(p.age - 2 * leg) * 6) : 0)
      if (travel >= 1) sparks[1] = max(sparks[1], exp(-(p.age - leg) * 7))
      for (let k = 0; k < 2; k++) {
        const phase = travel - k
        if (phase < 0 || phase > 1.38) continue
        const dir = k === 0 ? 1 : -1
        for (let n = 0; n < 10; n++) {
          const q = phase - n * 0.034
          if (q <= 0 || q > 1) continue
          const x = ends[k] + dir * 2 * d * q
          const a = (1 - n * 0.095) * min(1, q * 14, (1 - q) * 14)
          const height = (0.39 + 1.64 * sin(PI * q) ** 0.64) * r * (1 - n * 0.042)
          ring(c, x, cy, height * 0.22, height, 0, colors[k], a * 0.88, 1.4)
          if (n < 4) glow(c, x, cy, height * 0.36, height * 1.4, colors[k], a * 0.46)
          if (!n) flare(c, x, cy, r * 0.14, colors[k])
        }
      }
    }
    for (let i = 0; i < 2; i++) {
      const col = colors[i],
        x = ends[i],
        bright = sparks[i]
      glow(c, x, cy, r * 1.52, r * 3.75, col, 0.42 + bright * 0.37)
      for (let n = 0; n < (eco ? 90 : 235); n++) {
        const [a, b, e, l] = dust[729 + n + 240 * i]
        const u = (a + t * (0.085 + 0.074 * l)) % 1,
          y = cy + r * (2 - 4 * u)
        const X = x + r * (b - 0.45) * 2.2 + sin(t + e * 43) * r * 0.11
        c.fillStyle = ink(col, sin(PI * u) * (0.18 + 0.72 * e))
        c.fillRect(X, y, 0.73 + l, 1 + e * 2)
      }
      if (bright > 0.018) {
        for (let k = 0; k < 3; k++) {
          const rr = r * (1 + (1 - bright) * (k * 0.57 + 1.88))
          disc(c, x, cy, rr, ink(col, bright * 0.94), 1.4)
        }
      }
      c.globalCompositeOperation = 'source-over'
      disc(c, x, cy, r * 1.025, '#060a20d1')
      WorldArt.draw(c, j.pair[i], x, cy, r * 0.88, t, eco, 0.62 + 0.38 * bright)
      c.globalCompositeOperation = 'lighter'
      disc(c, x, cy, r * 1.025, ink(col, 0.76), 1.25)
      disc(c, x, cy, r * 1.118, ink(col, 0.46), 0.72)
      flare(c, x + (i ? -1 : 1) * r * 1.025, cy, max(2.8, r * 0.077), col)
    }
  }

  // The Veil. A row of pleated silk filaments hangs from above. The tips
  // follow the control directly while the taller folds drift independently.
  const silk = new Map()
  function strand(col) {
    if (!silk.has(col)) {
      const g = tile(8, 256)
      g.fillStyle = gradient(g, 0, 0, 0, 256, [
        ink(col, 0),
        ink(col, 0.05),
        ink(col, 0.11),
        ink(col, 0.21),
        ink(col, 0.39),
        ink(ice, 0.68),
      ])
      g.fillRect(0, 0, 8, 256)
      g.fillStyle = gradient(g, 0, 0, 0, 256, [
        ink(col, 0),
        ink(col, 0.11),
        ink(col, 0.35),
        ink(col, 0.8),
        ink(ice, 0.94),
      ])
      g.fillRect(2, 0, 2, 256)
      silk.set(col, g.canvas)
    }
    return silk.get(col)
  }
  function veil(c, w, h, j, t, eco) {
    const f = min(w, h),
      cy = 0.52 * h,
      r = min(w * 0.158, h * 0.153)
    // Match Journey.pointer. Leave the heading legible with the veil up.
    const hem = h * (0.35 + 0.36 * j.veil),
      cx = w * 0.258,
      beat = exp(-3 * (j.beat % 1))
    const left = WorldArt.hues[j.pair[0]],
      right = WorldArt.hues[j.pair[1]]
    c.globalCompositeOperation = 'lighter'
    const pairs = [cx, w - cx]
    const q = clamp((hem - cy + r) / (2 * r))
    for (let i = 0; i < 2; i++) {
      const x = pairs[i],
        col = i ? right : left
      glow(c, x, cy, 2.4 * r, 2 * r, i ? rose : sky, 0.2)
      glow(c, x, cy, 1.65 * r, 1.75 * r, col, 0.21)
      const gain = 0.44 + 0.56 * (i ? j.blend : 1 - j.blend)
      const opacity = i ? 1 : 1 - 0.76 * q
      for (let n = 0; n < 5; n++) {
        const a = ((n + t * 0.75) / 5) % 1
        const radius = r * (1.04 + a * 0.71)
        ring(c, x, cy, radius, radius, 0, col, 0.23 * (1 - a) * opacity, 1.25)
      }
      for (let k = 0; k < 4; k++) {
        const angle = t * 0.14 + k * 1.571
        c.beginPath()
        c.arc(x, cy, r * 1.154, angle, angle + 1.34)
        trace(c, col, opacity * 0.62, 1.38)
        flare(c, x + 1.154 * r * cos(angle), cy + 1.154 * r * sin(angle), r * 0.026, col, opacity)
      }
      for (let k = 0; k < 240; k++) {
        const [a, b, d, e] = dust[3 + k]
        const phi = a * TAU + t * 0.16,
          R = r * (1.08 + 0.14 * b + 0.31 * d ** 5)
        const x1 = x + R * cos(phi),
          y1 = cy + R * sin(phi)
        c.fillStyle = ink(k % 3 ? col : white, (0.46 + 0.41 * sin(t * 1.7 + k)) * opacity)
        c.fillRect(x1, y1, 0.48 + e * 1.23, 0.48 + e * 1.23)
      }
      WorldArt.draw(c, j.pair[i], x, cy, r * (0.96 + 0.035 * beat), t, eco, gain)
      disc(c, x, cy, r * 1.04, ink(col, 0.75), 1.03)
      // Suspended above a polarized reflection.
      for (let n = 0; n < 14; n++) {
        const a = n / 13
        ring(
          c,
          x,
          cy + r * 1.34,
          r * (0.21 + 1.17 * a),
          r * a * 0.18,
          0,
          col,
          opacity * 0.31 * (1 - a),
          0.89,
        )
      }
      glow(c, x, cy + 1.34 * r, r * 1.16, r * 0.081, col, 0.38 * opacity)
    }
    // Two halves of the bridge reveal the changing harmonic content.
    for (let i = 0; i < 2; i++) {
      const sign = i ? 1 : -1,
        gain = i ? 1 : 1 - 0.86 * j.veil
      const col = i ? right : left
      for (let n = 0; n < 17; n++) {
        c.beginPath()
        for (let k = 0; k <= 80; k++) {
          const a = k / 80
          const y =
            r *
            (0.13 + 0.04 * beat) *
            sin(a * PI) *
            gain *
            (sin(18 * a - t * 4 + n * 0.12) + 0.59 * gain * sin(41 * a + n * 0.55 + t * 2))
          c.lineTo(w * 0.5 + sign * a * (w * 0.5 - cx - r * 1.04), cy + y)
        }
        trace(c, col, 0.23, 0.83)
      }
    }
    flare(c, w * 0.5, cy, f * 0.006, white)

    const thread = (a) =>
      hem +
      (1 - exp(-360 * (a - 0.5) ** 2)) *
        r *
        (0.045 * sin(15 * a + t * 1.1) +
          0.085 * cos(7 * a - t * 0.68) +
          0.014 * cos(43 * a + t * 1.6))
    const x0 = 0.023 * w,
      x1 = 0.488 * w,
      span = x1 - x0
    c.globalCompositeOperation = 'source-over'
    c.beginPath()
    c.moveTo(x0, 0)
    for (let i = 0; i <= 120; i++) c.lineTo(x0 + (span * i) / 120, thread(i / 120))
    c.lineTo(x1, 0)
    c.fillStyle = gradient(c, 0, h * 0.146, 0, hem, [
      '#06091c00',
      '#0c132994',
      '#0c172ec2',
      '#075057db',
    ])
    c.fill()
    c.globalCompositeOperation = 'lighter'
    const N = eco ? 105 : 205
    for (let i = 0; i <= N; i++) {
      const a = i / N,
        drift =
          sin(14 * a - t * 0.91) + 0.67 * sin(31 * a + t * 0.82) + 0.41 * cos(61 * a - t * 0.55)
      const x = x0 + span * a,
        y = thread(a)
      const edge = sin(PI * a) ** 0.48
      const strength = (0.32 + 0.68 * (0.5 + 0.5 * sin(a * 42 + 2.7 * drift + t)) ** 2) * edge
      const col = drift < -0.19 ? purple : drift > 0.49 ? mint : sky
      const X = x + r * 0.097 * drift
      const y0 = max(0.271 * h, y - (0.17 + 0.21 * dust[i][0] + 0.2 * edge) * h)
      const length = max(1, y - y0)
      const width = (span / N) * 1.72
      c.globalAlpha = strength * 0.83
      c.drawImage(strand(col), x - width * 0.5, y0, width, length)
      c.globalAlpha = strength
      if (i % 3 === 0) {
        const v = (dust[i][2] + t * 0.13) % 1
        c.fillStyle = ink(white, 0.88)
        c.fillRect(x + (X - x) * v, y - v * (y - y0) * 0.84, 1.16, 1.16 + v * 4)
      }
      if (i % 5 === 0) {
        glow(c, x, y, r * 0.25, r * 0.31, col, 0.41 * strength)
        disc(c, x, y, 1 + dust[i][1], ink(white, 0.86))
      }
      if (i % 11 === 0) {
        const length = r * (0.039 + 0.093 * dust[i][3])
        stroke(c, x, y, x, y + length, ink(gold, 0.8), 1)
        flare(c, x, y + length, 1.9, gold)
      }
    }
    c.globalAlpha = 1
    for (let n = 0; n < 5; n++) {
      c.beginPath()
      for (let k = 0; k <= 168; k++) {
        const a = k / 168
        c.lineTo(x0 + span * a, thread(a) - n * 1.83)
      }
      trace(c, n === 0 ? white : mint, 0.96 - n * 0.18, n === 0 ? 1.45 : 0.68)
    }
    const Y = thread(0.5),
      X = x0 + 0.5 * span
    glow(c, X, Y, r * 0.83, r * 0.165, gold, 0.73)
    c.globalCompositeOperation = 'source-over'
    disc(c, X, Y, 13, '#061729ee')
    disc(c, X, Y, 13, ink(white, 0.88), 1.25)
    for (const d of [-1, 1]) {
      c.beginPath()
      c.moveTo(X - 4, Y + 3 * d)
      c.lineTo(X, Y + 7 * d)
      c.lineTo(X + 4, Y + 3 * d)
      trace(c, white, 0.99, 1.5)
    }
  }

  // Flyby. The crest of an emitted wave moves independently of the source.
  // At velocity v a front of radius R originated v/343 * R behind the comet.
  function flyby(c, w, h, j, t, eco, m) {
    const f = min(w, h),
      cx = 0.5 * w,
      cy = 0.5 * h
    const a = j.fly,
      dx = a.dir,
      x = w * (0.5 + 0.4 * a.x),
      y = h * (0.5 - 0.4 * a.y)
    const r = f * (0.069 + 0.016 * (1 - min(1, abs(a.x))))
    const front = dx > 0 ? ice : rose,
      back = dx > 0 ? rose : ice
    const mach = j.speed / 343,
      beat = exp(-(j.beat % 1) * 4)
    const active = a.moving || a.dragging
    const field = gradient(c, x - dx * w * 0.18, 0, x + dx * w * 0.18, 0, [
      ink(rose, 0.86),
      ink(gold, 0.73),
      ink(ice, 0.91),
    ])
    const hue = a.ratio > 1.004 ? sky : a.ratio < 0.996 ? rose : gold
    c.globalCompositeOperation = 'lighter'
    glow(c, cx, cy, w * 0.74, h * 0.35, blue, 0.23)
    glow(c, x, y, f * 0.56, f * 0.26, hue, 0.26)
    // A parabolic floor bends up around the listening point.
    const horizon = cy + f * 0.067
    const count = eco ? 27 : 47
    for (let n = 0; n < count; n++) {
      const d = n / count,
        v = horizon + f * d ** 2 * 0.36
      const amplitude = f * (0.058 + 0.015 * beat) * exp(-d * 4)
      c.beginPath()
      for (let i = 0; i <= 115; i++) {
        const p = (w * i) / 115
        const b = (p - x) / f,
          u = (p - cx) / f
        const source = sin(28 * b - 5 * t * dx + 13 * d) / (1 + b * b * 36)
        const resonance = cos(27 * sqrt(u * u + d * d * 0.5) - 4 * t) / (1 + u * u * 16)
        c.lineTo(
          p,
          v + amplitude * (source * 0.74 + resonance * 0.66) - f * u * u * (0.076 + d * 0.06),
        )
      }
      c.strokeStyle = field
      c.globalAlpha = (1 - d) ** 2 * (eco ? 0.41 : 0.28)
      c.lineWidth = 0.9
      c.stroke()
    }
    c.globalAlpha = 1
    // Highlight the path through the detector without moving its position.
    stroke(c, 0, y, w, y, gradient(c, 0, 0, w, 0, ['#ff8f9550', '#fffcbeaa', '#80edff60']), 0.84)
    for (let k = 0; k < 51; k++) {
      const u = k / 50
      const len = k % 5 === 0 ? 4.6 : 1.52
      stroke(c, w * u, y - len, w * u, y + len, ink(white, k % 5 ? 0.29 : 0.57), 0.9)
    }
    const period = f * (0.055 + 0.019 * clamp(330 / (m.baseHz || m.hz / a.ratio || 330), 0, 2))
    const velocity = a.moving ? mach : 0
    const delay = (t * (active ? 2.46 : 1.19)) % 1
    for (let k = 0; k < 23; k++) {
      const radius = period * (k + delay)
      const X = x - dx * radius * velocity
      const q = (k + delay) / 23
      const opacity = (0.24 + 0.57 * exp(-q * 3)) * (1 - q) ** 2 * clamp(q * 27)
      if (!opacity) continue
      c.beginPath()
      c.arc(X, y, radius, 0, TAU)
      c.strokeStyle = field
      c.globalAlpha = opacity
      c.lineWidth = k % 4 === 0 ? 1.34 : 0.83
      c.stroke()
      if (!eco) {
        c.globalAlpha = opacity * 0.109
        c.lineWidth = 7.5
        c.stroke()
      }
      c.globalAlpha = 1
      const head = X + radius * dx
      if (head > 0 && head < w) glow(c, head, y, 3, 6, ice, opacity)
    }
    if (a.dragging) {
      const end = a.aim * w
      const tether = gradient(c, x, y, end, y, [ink(ice, 0.25), ink(ice, 0.75), ink(gold, 1)])
      stroke(c, x, y, end, y, tether, 1.3)
      for (let i = 0; i < 18; i++) {
        const u = (i / 18 + t * 0.74) % 1
        disc(c, x + (end - x) * u, y, 1.65, ink(white, sin(u * PI) * 0.85))
      }
      glow(c, end, y, 22, 22, gold, 0.7)
      disc(c, end, y, 5, '#fff2dd', 1.35)
    }
    // Flight path chevrons remain on screen when the world is drawn back.
    if (!a.moving) {
      for (let k = 0; k < 4; k++) {
        const u = x + dx * (r * 1.61 + k * 13 + 4 * sin(t * 2))
        c.beginPath()
        c.moveTo(u - dx * 6, y - 7)
        c.lineTo(u, y)
        c.lineTo(u - dx * 6, y + 7)
        trace(c, ice, 0.94 - 0.19 * k, 1.68)
      }
    }
    // Amber wakes split into filaments, blue when moving toward the ear.
    const tail = active ? min(w * 0.6, f * 0.99) : r * 3.8
    const plume = gradient(c, x, 0, x - dx * tail, 0, [
      ink(white, 0.77),
      ink(gold, 0.82),
      ink(rose, 0.52),
      ink(purple, 0.29),
      ink(blue, 0),
    ])
    const filaments = eco ? 23 : 45
    for (let n = 0; n < filaments; n++) {
      const [a0, b, d, e] = dust[n + 340]
      c.beginPath()
      for (let k = 0; k <= 46; k++) {
        const u = k / 46
        const bend = r * u * (sin(u * 9 + t * 1.73 + d * 1.94) + 0.7 * sin(u * 12 - t + e * 2.1))
        const v = (b - 0.5) * r * (0.58 + u * 3.86) + bend
        c.lineTo(x - dx * u * tail, y + v)
      }
      c.strokeStyle = plume
      c.globalAlpha = 0.15 + 0.24 * a0
      c.lineWidth = 0.61 + 1.24 * e * e
      c.stroke()
    }
    c.globalAlpha = 1
    for (let k = 0; k < (eco ? 300 : 720); k++) {
      const [u, b, d, e] = dust[1270 + k]
      const a1 = (u + t * (0.171 + 0.17 * d)) % 1
      const X = x - dx * tail * a1,
        Y =
          y + r * (b - 0.5) * (0.63 + 4.7 * a1) + r * a1 * 0.76 * cos(d * 4.3 + t * 1.87 + a1 * 11)
      c.fillStyle = ink(k % 3 ? gold : ice, (1 - a1) * (0.28 + 0.66 * e))
      c.fillRect(X, Y, 0.8 + d * d * 7, 1 + e)
    }
    glow(c, x, y, r * 2.48, r * 2.48, hue, 0.6)
    glow(c, x, y, r * 3.7, r * 0.33, white, 0.72)
    c.globalCompositeOperation = 'source-over'
    disc(c, x, y, r * 1.03, '#050c2094')
    WorldArt.draw(c, j.pair[0], x, y, r, t, eco, 0.97)
    c.globalCompositeOperation = 'lighter'
    disc(c, x, y, r * 1.045, ink(white, 0.92), 1.36)
    c.beginPath()
    c.arc(x, y, r * 1.143, dx > 0 ? -1.26 : PI - 1.26, dx > 0 ? 1.26 : PI + 1.26)
    trace(c, ice, 0.93, 1.71)
    flare(c, x + dx * r * 1.13, y, r * 0.097, ice)
    // A fixed listener, with a second timbre as the reference pitch.
    const ear = f * 0.037
    glow(c, cx, cy, ear * 3, ear * 3, hue, 0.45)
    glow(c, cx, cy, ear * 0.21, ear * 4, hue, 0.76)
    c.globalCompositeOperation = 'source-over'
    disc(c, cx, cy, ear, '#030918')
    WorldArt.draw(c, j.pair[1], cx, cy, ear * 0.94, t, eco, 0.64)
    c.globalCompositeOperation = 'lighter'
    disc(c, cx, cy, ear, ink(white, 0.92), 1.39)
    for (const side of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        const az = side < 0 ? PI : 0
        c.beginPath()
        c.arc(cx, cy, ear * (1.19 + 0.28 * k + 0.086 * beat), az - 0.68, az + 0.68)
        trace(c, side < 0 ? back : front, 0.72 - 0.18 * k, 1.33)
      }
    }
  }

  // Stardust. Each grain has a stable identity. All positions are sampled
  // from the same folded shell, so moving inward reassembles the same note.
  function stardust(c, w, h, j, t, eco, m) {
    const k = j.scatter,
      f = min(w, h),
      beat = exp(-(j.beat % 1) * 3.7)
    const cx = 0.5 * w,
      cy = 0.506 * h
    const dx = (j.focus.x - 0.5) * w,
      dy = (j.focus.y - 0.5) * h
    const phi = Math.atan2(dy, dx)
    const zoom = clamp(Math.log2((m.hz || 330) / 220), -1, 2)
    const rx = f * (0.168 + beat * 0.004) + k * (w * 0.396 - f * 0.104)
    const ry = f * (0.168 + beat * 0.004) + k * (h * 0.242 - f * 0.094)
    const power = 0.83 + 0.17 * j.light
    const twist = t * 0.19 + 0.83 * k + sin(phi) * k * 0.76
    c.globalCompositeOperation = 'lighter'
    glow(c, cx, cy, rx * 1.57, ry * 1.52, purple, 0.25)
    glow(c, cx, cy, rx * 1.35, ry * 0.86, sky, 0.29)
    const arms = 7
    // Fine threads dissolve along with the note. The broad outer curls are
    // made of points rather than an unchanging background texture.
    const palette = [
      ice,
      gold,
      mint,
      rose,
      WorldArt.hues[j.pair[1]],
      WorldArt.hues[j.pair[0]],
      purple,
    ]
    const grainCount = eco ? 510 : 950
    for (let arm = 0; arm < arms; arm++) {
      const col = palette[arm]
      const offset = (arm * TAU) / arms,
        theta = offset + twist
      const isFront = arm % 3 === 0,
        grainInk = 'rgb(' + col + ')'
      for (let n = 0; n < (eco ? 4 : 7); n++) {
        const fraction = n / (eco ? 4 : 7)
        c.beginPath()
        for (let i = 0; i <= 80; i++) {
          const u = i / 80,
            a = theta + u * (2.86 + zoom * 0.061) - k * u * u * 1.91
          const d = sin(PI * u)
          const R =
            0.123 +
            0.85 * d ** 0.73 * (0.91 + 0.075 * sin(6 * u + offset + t * 0.8)) +
            0.11 * (fraction - 0.5) * sin(17 * u - t)
          const X = cx + rx * R * cos(a) + k * u * dx * 0.23
          const Y = cy + ry * R * sin(a) + k * u * dy * 0.23
          c.lineTo(X, Y)
        }
        trace(c, col, (0.21 - 0.089 * k) * power, 0.89)
      }
      for (let i = 0; i < grainCount; i++) {
        const [q, b, d, e] = dust[(i + arm * 643) % dust.length]
        const u = (q + t * (0.024 + 0.012 * d)) % 1
        const gate = sin(PI * u)
        const a = theta + u * (2.86 + zoom * 0.061) - k * u * u * 1.91
        const spiral = gate ** 0.73 * (0.91 + 0.075 * sin(6 * u + offset + t * 0.8))
        const R = 0.123 + 0.85 * spiral + 0.11 * (b - 0.5) * sin(17 * u - t)
        const spread = (0.022 + 0.081 * d + 0.58 * k * e ** 4) * gate
        const flick = 17 * u + e * 12.35 + t * (0.24 + d * 0.39)
        const X = cx + rx * (R * cos(a) + spread * cos(flick)) + k * u * dx * 0.23
        const Y = cy + ry * (R * sin(a) + spread * sin(flick)) + k * u * dy * 0.23
        const lum =
          power * (0.42 + 0.24 * e + 0.32 * cos(t * 1.3 + b * 7 + d * 11)) * min(1, gate * 4)
        const size =
          (0.68 + 0.82 * b + 1.32 * e ** 5) *
          (isFront ? 1.13 : 0.98) *
          (0.95 + k * 0.43) *
          min(1.12, 0.29 + f * 0.0011)
        c.globalAlpha = lum * clamp(1.53 - 4.1 * abs(Y / h - 0.51), 0.14, 1)
        c.fillStyle = i % 6 ? grainInk : '#fff7d2'
        c.fillRect(X - size * 0.5, Y - size * 0.5, size, size)
        if (i % 32 === 0) glow(c, X, Y, size * 5, size * 5, col, 0.67)
        if (i % 41 === 0) glow(c, X, Y, f * 0.039, f * 0.039, col, 0.19 * k)
        if (i % 147 === 0) flare(c, X, Y, size * 1.61, col, 0.86)
      }
      c.globalAlpha = 1
    }
    const seed = f * (0.106 - 0.071 * k + 0.005 * beat)
    glow(c, cx, cy, seed * 3.5, seed * 3.5, gold, 0.44)
    glow(c, cx, cy, rx * 1.34, 0.034 * f, gold, 0.39)
    for (let n = 0; n < 14; n++) {
      const a = (n * PI) / 14 + t * 0.32
      ring(
        c,
        cx,
        cy,
        seed * (1.071 + 0.14 * sin(t + n)),
        seed * 0.51,
        a,
        n % 2 ? gold : white,
        0.32,
        0.77,
      )
    }
    flare(c, cx, cy, seed * 0.33, gold)
    if (k > 0.014) {
      const X = cx + dx,
        Y = cy + dy
      const gradientFill = gradient(c, cx, cy, X, Y, [
        ink(gold, 0),
        ink(gold, 0.3),
        ink(white, 0.81),
      ])
      for (let n = 0; n < 7; n++) {
        c.beginPath()
        c.moveTo(cx, cy)
        const a = 0.02 * n * sin(t * 1.6 + n * 0.41)
        c.quadraticCurveTo(cx + 0.76 * dx + dy * a, cy + 0.76 * dy - dx * a, X, Y)
        c.strokeStyle = gradientFill
        c.lineWidth = 0.79
        c.stroke()
      }
      flare(c, X, Y, max(4, f * 0.008), gold)
      disc(c, X, Y, max(11, f * 0.018), ink(white, 0.84), 1)
    }
  }

  const scenes = [canyon, veil, flyby, stardust]
  function draw(c, w, h, s, m, t, dt, eco) {
    c.save()
    scenes[s.room - 13](c, w, h, s.journey, t, eco, m)
    c.restore()
  }
  return { draw }
})()
