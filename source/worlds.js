// Distant versions use the visual language of each instrument at a smaller
// scale. Keep geometry in local units so it can grow into a foreground world.
;(() => {
  const names = [
    '',
    'Line',
    'Plane',
    'Room',
    'Time',
    'Branches',
    'Fold',
    'Orbits',
    'Flight',
    'Prism',
    'Genesis',
  ]
  const gold = '255,183,83',
    aqua = '50,224,255',
    mint = '67,255,182',
    blue = '87,132,255',
    pink = '255,82,161',
    lilac = '187,104,255',
    red = '255,86,54',
    white = '255,250,231'
  const hues = ['', lilac, aqua, blue, mint, gold, pink, gold, red, lilac, blue]
  const color = (ink, a) => 'rgba(' + ink + ',' + a + ')'
  function draw(c, id, x, y, r, t, eco = false, energy = 0.65) {
    if (!(r > 1) || id < 1 || id > 10) return
    c.save()
    c.translate(x, y)
    c.scale(r / 100, r / 100)
    c.globalCompositeOperation = 'lighter'
    const gain = c.globalAlpha,
      px = clamp(100 / r, 0.52, 2.5)
    const high = r > 86 && !eco,
      clock = t * 0.64 + id
    const outline = (col, a, w = 1) => {
      c.strokeStyle = color(col, a)
      c.lineWidth = w * px
      c.stroke()
    }
    const ellipse = (x, y, rx, ry, a, col, k, w = 1) => {
      c.beginPath()
      c.ellipse(x, y, rx, ry, a, 0, TAU)
      outline(col, k, w)
    }
    const bead = (x, y, z, col) => {
      glow(c, x, y, z * 8, z * 8, col, 0.87)
      glow(c, x, y, z * 3, z * 3, col, 0.78)
      disc(c, x, y, z, color(white, 0.93))
    }
    const dot = (x, y, z, col, a) => {
      c.fillStyle = color(col, a)
      c.fillRect(x - z * 0.5, y - z * 0.5, z, z)
    }
    const base = hues[id]
    glow(c, 0, 0, 134, 119, base, 0.14 + 0.12 * energy)
    if (id === 1) {
      // A filament with moving nodes and a pluck travelling in both directions.
      const count = high ? 27 : 15
      c.rotate(-0.13 + 0.05 * sin(clock))
      for (let j = 0; j < count; j++) {
        const q = j / (count - 1),
          phase = q * 2.8
        c.beginPath()
        for (let k = 0; k <= 92; k++) {
          const u = k / 92,
            a = u * TAU * 2.2 + phase
          const amp = (0.54 + 0.42 * sin(7 * u - clock + phase)) * sin(Math.PI * u) ** 0.6
          c.lineTo(210 * u - 105, 57 * amp * cos(a - clock * 1.9) + 7 * sin(13 * u + phase))
        }
        outline(j % 3 === 0 ? gold : j % 3 === 1 ? pink : aqua, 0.33, 0.79)
      }
      const pos = 72 * sin(t * 1.33)
      stroke(c, -102, 0, 102, 0, color(white, 0.88), 1.12 * px)
      glow(c, pos, 0, 69, 20, gold, 0.91)
      bead(pos, 0, 4.1, gold)
      bead(-pos, 0, 2.5, aqua)
      for (let i = -4; i <= 4; i++) bead(i * 25, 0, 1.15, i > 0 ? gold : blue)
    } else if (id === 2) {
      // Two wave fronts, with the phase of each circle modulated by the other.
      c.rotate(-0.16)
      for (const side of [-1, 1]) {
        const col = side < 0 ? aqua : gold
        const origin = side * 38
        glow(c, origin, 0, 77, 77, side < 0 ? blue : pink, 0.49)
        for (let j = 0; j < 12; j++) {
          const q = ((j + t * 1.78) % 12) / 12
          const rr = q * 67
          c.beginPath()
          for (let k = 0; k <= 64; k++) {
            const a = (k * TAU) / 64
            const d = Math.hypot(2 * origin + rr * cos(a), rr * sin(a))
            const rad = rr + q * (3.7 * sin(d * 0.22 - t * 3.7) + 1.75 * sin(a * 7 + clock))
            c.lineTo(origin + rad * cos(a), rad * sin(a))
          }
          outline(col, 0.77 * (1 - q) ** 0.63, 0.86)
          if (j % 3 === 1) outline(col, 0.11 * (1 - q), 5)
        }
        bead(origin, 0, 4, col)
      }
      for (let j = 0; j < 145; j++) {
        const [a, b, d] = dust[j]
        const u = 170 * a - 85,
          v = b * 124 - 62
        const p = Math.hypot(u + 38, v),
          q = Math.hypot(u - 38, v)
        dot(u, v, 1.1 + d, white, 0.68 * (0.5 + 0.5 * cos((p - q) * 0.2)) ** 3)
      }
    } else if (id === 3) {
      // A suspended floor with three sculptural voices.
      for (let j = 0; j < 5; j++) ellipse(0, 33, 29 + j * 17, 8 + j * 4, 0, blue, 0.32, 0.63)
      for (let j = 0; j < 13; j++) {
        const a = (j / 13) * TAU + clock * 0.17
        stroke(c, 0, 33, 96 * cos(a), 33 + 24 * sin(a), color(aqua, 0.28), 0.65 * px)
      }
      for (let i = 0; i < 3; i++) {
        const col = [aqua, gold, pink][i],
          cx = (i - 1) * 57,
          cy = i === 1 ? -24 : 3
        glow(c, cx, cy, 48, 61, col, 0.34)
        glow(c, cx, cy - 22, 9, 63, col, 0.57)
        ellipse(cx, cy + 37, 25, 5, 0, col, 0.86, 1)
        for (let n = 0; n < (high ? 19 : 11); n++) {
          const th = n * 0.39 + t * 0.47
          ellipse(cx, cy, 22 + 3 * sin(th), 9 + 7 * cos(n * 0.51), th, col, 0.55, 0.85)
        }
        bead(cx, cy, 3.2, col)
      }
    } else if (id === 4) {
      c.rotate(-0.28)
      for (let j = 0; j <= 34; j++) {
        const q = j / 34,
          a = TAU * q + clock
        const k = 1 - abs(q - (t % 8) / 8)
        const u = 155 * q - 77.5,
          v = 23 * sin(a * 1.5)
        const r = 12 + 34 * (0.5 + 0.5 * cos(a * 2))
        ellipse(
          u,
          v,
          r * 0.39,
          r,
          0.27 * sin(a * 3),
          j % 3 === 0 ? gold : mint,
          0.18 + 0.46 * k ** 6,
          0.78,
        )
        if (j % 5 === 0) bead(u, v, 1.41, mint)
      }
      const u = (t % 8) / 8
      const v = 23 * sin((TAU * u + clock) * 1.5)
      const x = 155 * u - 77.5
      stroke(c, x, -67, x, 67, color(gold, 0.85), 1.2 * px)
      glow(c, x, v, 6, 74, gold, 0.8)
      bead(x, v, 4, gold)
    } else if (id === 5) {
      c.rotate(-0.14)
      for (let j = 0; j < 3; j++) {
        const col = [aqua, lilac, gold][j]
        const spot = (q, u) => [
          q * 157 - 80,
          58 * (j - 1) * sin(q * Math.PI * 0.53) ** 2 + q * 8 * sin(q * 14 + t * 2 + j + u),
        ]
        for (let n = 0; n < 9; n++) {
          c.beginPath()
          for (let k = 0; k <= 74; k++) c.lineTo(...spot(k / 74, n * 0.34))
          outline(col, 0.36, 0.78)
        }
        for (let n = 0; n < 5; n++) bead(...spot(((n + t * 0.71) / 5) % 1, 1), 2.05, col)
        const [mx, my] = spot(1, 1)
        for (let n = 0; n < 4; n++) ellipse(mx, my, 15, 5, clock + (n * Math.PI) / 4, col, 0.77, 0.85)
      }
      bead(-80, 0, 4.6, white)
    } else if (id === 6) {
      for (const sign of [-1, 1]) {
        for (let j = 0; j < 10; j++) {
          const q = j / 10,
            rad = 12 + 52 * q
          const a = q * 2.25 + sin(clock) * 0.42
          c.beginPath()
          for (let n = 0; n <= 6; n++) {
            const angle = (n * TAU) / 6 + a
            const px = sign * (q * 60 + rad * 0.53 * cos(angle)),
              py = rad * sin(angle)
            c.lineTo(px, py)
            if (j % 3 === 0) dot(px, py, 1.7, white, 0.9)
          }
          outline(j % 2 ? pink : aqua, 0.67, 1)
        }
        const mx = sign * (53 + 21 * cos(clock * 4))
        glow(c, mx, 0, 41, 62, pink, 0.64)
        bead(mx, 0, 3.2, pink)
      }
      glow(c, 0, 0, 107, 7, aqua, 0.74)
    } else if (id === 7) {
      glow(c, 0, 0, 79, 67, gold, 0.8)
      const planets = []
      for (let j = 0; j < 4; j++) {
        const col = [gold, aqua, pink, lilac][j],
          tilt = 0.48 - j * 0.27
        const rx = 46 + j * 17,
          ry = 17 + j * 4
        ellipse(0, 0, rx, ry, tilt, col, 0.74, 1)
        ellipse(0, 0, rx + 3, ry + 2, tilt, col, 0.15, 1)
        const a = clock * (1.35 - 0.19 * j) + j * 2.13
        const X = rx * cos(a),
          Y = ry * sin(a)
        planets.push([X * cos(tilt) - Y * sin(tilt), Y * cos(tilt) + X * sin(tilt), col])
      }
      c.globalCompositeOperation = 'source-over'
      disc(c, 0, 0, 29, '#050615')
      c.globalCompositeOperation = 'lighter'
      ellipse(0, 0, 29, 29, 0, gold, 0.88, 1.4)
      glow(c, 0, 0, 65, 4, gold, 0.63)
      for (const [px, py, col] of planets) bead(px, py, 4.7, col)
    } else if (id === 8) {
      // Zenith's striped sun and moving inward chevrons.
      c.rotate(0.13 * sin(clock))
      glow(c, 0, 0, 94, 90, red, 0.77)
      glow(c, 0, 0, 58, 58, gold, 0.88)
      for (let j = -15; j <= 15; j++) {
        const y = 2 * j,
          dx = sqrt(961 - y * y)
        stroke(c, -dx, y, dx, y, color(gold, 0.94), 1.48 * px)
      }
      ellipse(0, 0, 33, 33, 0, gold, 0.94, 1)
      glow(c, 0, 3, 103, 6, white, 0.93)
      for (let j = 0; j < 48; j++) {
        const [a, b] = dust[300 + j],
          q = (a + t * 0.43) % 1
        const R = 34 + 69 * q
        stroke(
          c,
          R * cos(TAU * b),
          R * sin(TAU * b),
          (R - q * 26) * cos(TAU * b),
          (R - q * 26) * sin(TAU * b),
          color(j % 2 ? gold : red, 0.51 * (1 - q)),
          0.95 * px,
        )
      }
      for (let j = 0; j < 4; j++) {
        c.save()
        c.rotate((j < 2 ? 0 : Math.PI) + (j % 2 ? 1 : -1) * 0.61)
        for (let n = 0; n < 4; n++) {
          const r = 108 - (76 * ((n + t * 1.2) % 4)) / 4
          c.beginPath()
          c.moveTo(-r * 0.29, -r * 1.17)
          c.lineTo(0, -r)
          c.lineTo(r * 0.29, -r * 1.17)
          outline(gold, 0.79, 1.4)
        }
        c.restore()
      }
    } else if (id === 9) {
      const nodes = []
      for (let j = 0; j < 8; j++) {
        const a = clock * 0.71 + ((j % 4) * Math.PI) / 2 + (j >= 4 ? 0.77 : 0)
        const rr = 55 + 21 * cos(a * 2 + t)
        nodes.push([rr * cos(a), rr * sin(a) * 0.65 + (j < 4 ? -33 : 33)])
      }
      for (let j = 0; j < 8; j++) {
        const col = [aqua, lilac, pink, gold][j % 4]
        for (const k of [
          j < 4 ? (j + 1) % 4 : 4 + ((j + 1) % 4),
          j < 4 ? j + 4 : j - 4,
          (j + 2) % 8,
        ]) {
          stroke(c, ...nodes[j], ...nodes[k], color(col, 0.53), 0.93 * px)
        }
        bead(...nodes[j], 3.23, col)
      }
      glow(c, 0, 0, 80, 79, lilac, 0.36)
      for (let j = 0; j < 7; j++)
        ellipse(0, 0, 23 + j * 1.7, 11 + j, clock + j * 0.26, pink, 0.38, 0.97)
    } else if (id === 10) {
      c.rotate(-0.38 + 0.11 * sin(clock))
      glow(c, 0, 0, 112, 50, lilac, 0.68)
      for (let j = 0; j < (high ? 1350 : 610); j++) {
        const [a, b, q, d] = dust[410 + j],
          r = a * 98,
          theta = clock * 0.58 + r * 0.058 + ((j % 3) * TAU) / 3 + q ** 3 * 1.55
        const X = r * cos(theta),
          Y = r * sin(theta) * 0.58 + (b - 0.5) * r * 0.21
        dot(X, Y, 0.45 + 2.36 * d * d, j % 3 ? white : blue, 0.25 + 0.68 * q)
      }
      for (let j = 0; j < 16; j++) {
        const a = (j * TAU) / 16 + clock * 0.16,
          R = 78 + 17 * cos(j * 1.15)
        bead(
          cos(a) * R,
          sin(a) * R * 0.6,
          j === Math.floor((t * 2) % 16) ? 3.7 : 1.56,
          j % 2 ? pink : aqua,
        )
      }
      glow(c, 0, 0, 64, 36, gold, 0.86)
      bead(0, 0, 5.6, gold)
    }
    c.globalAlpha = gain
    c.restore()
  }
  window.WorldArt = { draw, names, hues }
})()
