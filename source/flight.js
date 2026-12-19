// Flight. Project successive cross sections of a tunnel into the camera,
// keeping their longitudinal coordinates locked to the player's travel.
;(() => {
  const mint = '80,255,189',
    aqua = '51,211,255',
    amber = '255,183,77'
  const { min, floor } = Math
  const tracery = [
    [-0.22, 1.01],
    [-0.089, 1.012],
    [-0.04, 0.946],
    [0.04, 0.946],
    [0.089, 1.012],
    [0.22, 1.01],
  ]
  const streams = Array.from({ length: 146 }, (_, i) => {
    const [a, b, c, d] = dust[250 + i]
    return { angle: a * TAU, z: b * 24, speed: 0.36 + c, count: 4 + floor(10 * d) }
  })
  const worlds = [
    ['77,198,255', '128,90,255', '99,252,255'],
    ['255,186,77', '255,94,62', '255,236,141'],
    ['255,96,180', '140,95,255', '255,173,129'],
  ]
  const ink = (rgb, a) => 'rgba(' + rgb + ',' + a + ')'
  // A steering choice is spatial. The same three silhouettes form the
  // entrances and the architecture beyond them. They stay behind the HUD.
  function portals(c, w, h, s, t) {
    const p = s.passage
    if (!p || p.inside > 0.993) return
    const show = clamp((p.elapsed - 0.35) * 1.4 + p.dive * 3)
    if (!show) return
    const unit = min(w * 0.096, h * 0.135)
    c.save()
    for (let i = 0; i < 3; i++) {
      const target = p.choice === i,
        glowLevel = target ? 1 : 0.63
      const progress = target ? p.dive * (1 - p.returning) : 0
      const size = unit * (target ? 1 : 0.71) * (1 + 5 * progress ** 3)
      const x = w * (0.197 + i * 0.303),
        y = h * 0.462
      const [col, shadow] = worlds[i]
      c.globalAlpha = show * (1 - p.inside)
      c.globalCompositeOperation = 'source-over'
      disc(c, x, y, size * 0.81, 'rgba(2,4,19,.82)')
      c.globalCompositeOperation = 'lighter'
      glow(c, x, y, size * 1.9, size * 1.9, col, 0.26 * glowLevel)
      for (let j = 0; j < 11; j++) {
        c.beginPath()
        for (let n = 0; n <= 80; n++) {
          const b = (n * TAU) / 80,
            angle = b + t * 0.18 + j * 0.034
          const shape =
            i === 0
              ? 0.135 * cos(2 * b + t + j * 0.3)
              : i === 1
                ? 0.077 * sin(6 * b)
                : 0.14 * sin(5 * b + j * 0.08)
          const r = size * (0.72 + 0.027 * j + shape)
          c.lineTo(x + r * cos(angle), y + r * sin(angle))
        }
        c.lineWidth = j === 1 ? 1.32 : 0.81
        c.strokeStyle = ink(j % 4 ? col : shadow, 0.68 * glowLevel)
        c.stroke()
      }
      if (target) {
        disc(c, x, y, size * 1.21, ink(col, 0.36), 0.9)
        c.beginPath()
        c.arc(x, y, size * 1.21, -Math.PI / 2, progress * TAU - Math.PI / 2)
        c.lineWidth = 2.2
        c.strokeStyle = '#fffce9'
        c.stroke()
      }
      glow(c, x, y, size * 0.46, size * 0.46, col, 0.83 * glowLevel)
      glow(c, x, y, size * 0.96, size * 0.036, col, glowLevel)
      disc(c, x, y, size * 0.047, '#fffadd')
    }
    c.restore()
  }

  function plunge(c, w, h, s, t, eco) {
    const { index: i, clock: k, inside: mix, spin: a } = s.passage
    const f = min(w * 0.74, h * 0.88),
      speed = 1 - s.y
    const [col, shadow, sun] = worlds[i]
    const { x: cx, y: cy, bank } = Warp.view(s, w, h)
    const count = eco ? 30 : 46
    c.save()
    c.globalAlpha = mix
    c.fillStyle = '#03040f'
    c.fillRect(0, 0, w, h)
    c.globalCompositeOperation = 'lighter'
    glow(c, cx, cy, f * 0.86, f * 0.77, shadow, 0.38)
    glow(c, cx, cy, f * 0.41, f * 0.36, col, 0.39)
    function trace(colour, opacity, width) {
      c.lineWidth = width
      c.strokeStyle = ink(colour, opacity)
      c.stroke()
    }
    if (i === 0) {
      // Helix. Two opposed twists rotate around a descending glass stair.
      const sections = Array.from({ length: 160 }, (_, j) => {
        const z = 1 + j * 0.097 + 0.000005 * j ** 3,
          r = (f * 1.74) / z
        const theta = (k + z) * 0.41 + a
        return {
          r,
          X: cx + f * 0.19 * sin(theta * 0.49) * min(1, 10 / z),
          Y: cy + f * 0.14 * cos(theta * 0.49) * min(1, 10 / z),
          theta,
        }
      })
      for (let strand = 0; strand < 3; strand++) {
        const base = (strand * TAU) / 3
        const width = eco ? 12 : 22
        for (let j = 0; j < width; j++) {
          const q = j / width
          c.beginPath()
          for (const { X, Y, r, theta } of sections) {
            const b = theta + base + 0.7 * q,
              R = r * (0.89 + 0.156 * cos(3 * theta + q * 3.9))
            c.lineTo(X + R * cos(b), Y + R * sin(b))
          }
          trace(strand === 0 ? col : strand === 1 ? shadow : sun, 0.17 + 0.15 * q, 0.88)
          if (j % 10 === 0) trace(col, 0.083, 5)
        }
      }
      for (let j = 1; j < count * 2; j++) {
        const z = 1 + (j - ((k * 3) % 1)) / 3,
          r = (f * 1.74) / z
        const theta = (k + z) * 0.41 + a
        const X = cx + f * 0.19 * sin(theta * 0.49) * min(1, 10 / z)
        const Y = cy + f * 0.14 * cos(theta * 0.49) * min(1, 10 / z)
        const opacity = clamp((z - 1) * 0.77) * clamp((count * 2 - j) / 19) * min(1, 11 / z)
        c.beginPath()
        for (let l = 0; l < 3; l++) {
          const b = theta + (TAU * l) / 3 + 0.34
          const x = X + r * 0.83 * cos(b),
            y = Y + r * 0.83 * sin(b)
          c.lineTo(x, y)
          glow(c, x, y, 14, 14, col, 0.72 * opacity)
          c.fillStyle = ink(sun, 0.92 * opacity)
          c.fillRect(x - 1.1, y - 1.1, 2.2, 2.2)
        }
        c.closePath()
        trace(col, ((j + floor(k * 3)) % 3 ? 0.17 : 0.34) * opacity, 0.81)
      }
    } else if (i === 1) {
      // Zenith. Bank between mirrored basalt spires beneath a striped sun.
      const R = f * 0.129 * (1 - 0.44 * s.warp.run ** 2)
      glow(c, cx, cy, R * 2.85, R * 2.85, shadow, 0.6)
      for (let n = -33; n <= 33; n++) {
        const d = n / 34
        const half = R * sqrt(1 - d * d)
        stroke(c, cx - half, cy + d * R, cx + half, cy + d * R, ink(sun, 0.65 - 0.25 * d), R * 0.021)
      }
      disc(c, cx, cy, R * 1.15, ink(sun, 0.66), 1.1)
      disc(c, cx, cy, R * 1.21, ink(col, 0.44), 0.85)
      const course = s.warp.course * 1.055
      const flight = s.warp.run
      c.translate(cx, cy)
      c.rotate(bank)
      for (let j = count; j >= 1; j--) {
        const z = (j + 2 - ((course * 2) % 1)) * 0.54
        const phase = (z + ((0.27 * course) / 0.5) * 2) * 0.65
        const scale = f / z
        const fade = clamp((z - 1.05) * 1.3) * clamp((count - j) / 10) * (1 - flight * 0.52)
        for (const side of [-1, 1]) {
          // Displaced parallel contours form the faces of each crystal.
          for (const sign of [-1, 1]) {
            const base = scale * (1.3 + 0.27 * cos(phase * 2.2 + sign))
            const offset = scale * (1.9 + 0.86 * sin(phase * 1.61 + side) + 0.11 * sin(z * 4))
            const x = side * base + f * 0.139 * sin(phase * 0.61),
              y = sign * offset
            const X = x + scale * side * 0.41
            c.beginPath()
            c.moveTo(x, sign * scale * 8)
            c.lineTo(x, y)
            c.lineTo(X, y - sign * scale * 0.38)
            c.lineTo(X + side * scale * 0.38, y)
            c.lineTo(X + side * scale * 0.38, sign * scale * 8)
            trace(sign === side ? col : shadow, 0.54 * fade, 1)
            stroke(c, x, y, X, y - sign * scale * 0.38, ink(sun, 0.85 * fade), 1.85)
            stroke(
              c,
              X,
              y - sign * scale * 0.38,
              X,
              sign * scale * 7,
              ink(col, 0.09 * fade),
              scale * 0.2,
            )
            glow(c, x, y, scale * 0.29, scale * 0.29, col, 0.69 * fade)
          }
        }
        c.beginPath()
        c.ellipse(0, 0, 1.7 * scale, scale * 2.2, 0, 0, TAU)
        trace(col, 0.185 * fade, 0.73)
      }
      c.rotate(-bank)
      c.translate(-cx, -cy)
    } else {
      // Petal. A continuously unfolding lotus whose folds follow the dive.
      for (let j = count; j >= 1; j--) {
        const z = 1 + (j - ((k * 1.25) % 1)) * 0.66
        const theta = 0.21 * (z + 0.8 * k) + a
        const r = (2.33 * f) / z
        const X = cx + r * 0.16 * sin(theta * 2.55)
        const Y = cy + r * 0.18 * cos(theta * 1.52)
        const fade = clamp((z - 1) / 1.6) * clamp((count - j) / 12) * min(1, 13 / z)
        const strands = eco ? 2 : 3
        for (let q = 0; q < strands; q++) {
          c.beginPath()
          for (let n = 0; n <= 120; n++) {
            const b = (TAU * n) / 120
            const leaf = cos(6 * b + theta * 0.46 + q * 0.14)
            const radius = r * (0.96 + 0.271 * leaf + 0.098 * sin(12 * b + k * 0.26) + q * 0.039)
            const angle = b + theta + 0.126 * leaf
            const x = X + radius * cos(angle),
              y = Y + radius * sin(angle)
            c.lineTo(x, y)
            if (n % 20 === 0 && q === 0) {
              glow(c, x, y, 12, 12, col, 0.53 * fade)
              c.fillStyle = ink(sun, 0.9 * fade)
              c.fillRect(x - 1, y - 1, 2, 2)
            }
          }
          const hue = q === 1 ? shadow : col
          trace(hue, fade * (q === 0 ? 0.69 : 0.38), 0.86)
          if (q === 0 && (j + floor(k * 1.25)) % 3 === 0) trace(hue, fade * 0.093, 5)
        }
      }
    }

    // All routes share flight debris, but each has its own fall and bank.
    for (let j = 0; j < (eco ? 780 : 1770); j++) {
      const [u, v, b, q] = dust[j]
      const z = (u * 12 - (s.warp.course % 12) + 12) % 12
      if (z < 0.4) continue
      const radius = ((0.1 + 2.17 * sqrt(v)) * f) / z,
        angle = b * TAU + a * 0.34
      const x = cx + radius * cos(angle),
        y = cy + radius * sin(angle)
      if (x < 0 || x > w || y < 0 || y > h) continue
      const intensity = clamp(z - 0.4) * clamp(12 - z)
      const size = 0.75 + min(2.6, (q ** 3 * 6) / z)
      const length = min(0.25, (0.13 + speed * 0.49) / z)
      const hue = j % 5 === 0 ? sun : col
      if (q > 0.77)
        stroke(
          c,
          x,
          y,
          x + (cx - x) * length,
          y + (cy - y) * length,
          ink(hue, intensity * 0.54),
          size * 0.66,
        )
      c.fillStyle = ink(hue, intensity * (0.28 + q * 0.61))
      c.fillRect(x, y, size, size)
      if (q > 0.963) glow(c, x, y, size * 6, size * 6, hue, 0.64 * intensity)
    }
    glow(c, cx, cy, f * 0.31, f * 0.009, sun, 0.74)
    glow(c, cx, cy, f * 0.068, f * 0.068, sun, 0.79)
    c.globalCompositeOperation = 'source-over'
    c.fillStyle = gradient(c, 0, 0, 0, h, [
      '#020512d6',
      '#03061383',
      '#03051100',
      '#03051120',
      '#030511e1',
    ])
    c.fillRect(0, 0, w, h)
    c.restore()
  }

  window.drawFlight = function (c, w, h, s, m, t, dt, eco) {
    if (s.passage?.inside >= 0.999) return plunge(c, w, h, s, t, eco)
    const f = min(w * 0.75, h * 0.91),
      pos = s.warp.phase,
      steering = s.x * 2 - 1,
      speed = 1 - s.y
    const roll = t * 0.11 + steering * 0.43
    const vx = w * (0.5 + 0.21 * steering) + f * 0.046 * sin(pos * 0.104 + t * 0.18)
    const vy = h * 0.53 + f * 0.047 * cos(pos * 0.136) + f * 0.044 * (s.y - 0.5)
    const tune = clamp(m.hz / 880)
    function section(z) {
      const bend = min(1, 10 / z)
      const x = vx + f * bend * (0.172 * sin((pos + z) * 0.197) - (steering * 0.25) / (1 + z * 0.14))
      const y = vy + f * bend * 0.098 * cos((pos + z) * 0.29)
      const r = (f * (2.56 + 0.15 * sin((z + pos) * 0.65 + t * 0.22))) / z
      const a = roll + (pos + z) * 0.082 + 0.19 * sin((pos + z) * 0.234)
      return { x, y, r, a }
    }
    const alpha = (rgb, a) => 'rgba(' + rgb + ',' + a + ')'
    function draw(rgb, a, width) {
      c.strokeStyle = alpha(rgb, a)
      c.lineWidth = width
      c.stroke()
    }
    c.globalCompositeOperation = 'lighter'
    if (!eco) glow(c, vx, vy, f * 0.9, f * 0.76, '0,167,127', 0.25)
    glow(c, vx, vy, f * 0.36, f * 0.36, '22,255,171', 0.33)

    // Light pools slowly circle the bend, giving the glass ribs depth.
    for (let i = eco ? 3 : 0; i < 9; i++) {
      const z = 3.6 + i * 0.69
      const { x, y, r, a } = section(z)
      const b = a + i * 2.13 + t * 0.15
      glow(
        c,
        x + r * cos(b),
        y + r * sin(b),
        r * 0.72,
        r * 0.72,
        i % 3 === 0 ? '247,144,43' : i % 2 ? '0,203,146' : '13,148,195',
        0.104 + 0.049 * sin(t * 0.7 + i),
      )
    }

    // Twisted tracery in the gaps between the structural rings.
    const path = Array.from({ length: 64 }, (_, i) => section(1.24 + i * 0.34 + 0.000086 * i ** 3))
    const rails = eco || w < 560 ? 36 : 72
    for (let i = 0; i < rails; i++) {
      const phase = (i * TAU) / rails,
        colour = i % 9 === 0 ? amber : i % 3 === 0 ? aqua : mint
      const main = i % (rails / 12) === 0
      const offset = 1 + 0.036 * cos(phase * 6)
      c.beginPath()
      for (let j = 0; j < (main ? 64 : 48); j++) {
        const { x, y, r, a } = path[j]
        const b = phase + a
        const R = r * offset
        c.lineTo(x + R * cos(b), y + R * sin(b))
      }
      draw(colour, main ? 0.64 : 0.175, main ? 1.28 : 0.72)
      if (main) draw(colour, 0.066, 6)
    }
    // Each gate has a filigree edge, angular petals, and paired lights.
    const count = eco || w < 560 ? 20 : 28,
      step = 1.58
    for (let j = count; j >= 0; j--) {
      const k = floor(pos / step) + j + 1
      const z = k * step - pos
      if (z < 1.1) continue
      const { x, y, r, a } = section(z)
      const strength = clamp((z - 1.1) / 1.7) * clamp((count * step - z) / 17)
      const gold = k % 4 === 1,
        col = gold ? amber : k % 2 === 0 ? mint : aqua
      const detail = clamp((16 - z) / 5)
      const corner = TAU / 12
      const polygon = (radius, petal) => {
        c.beginPath()
        for (let i = 0; i < 24; i++) {
          const b = a + (i * corner) / 2
          const R = r * (radius + (i % 2 ? petal : 0.036))
          c.lineTo(x + R * cos(b), y + R * sin(b))
        }
        c.closePath()
      }
      polygon(1, -0.045)
      draw(col, (gold ? 0.9 : 0.47) * strength, gold ? 1.42 : 0.83)
      if (detail) draw(col, 0.085 * strength * detail, gold ? 7 : 4)
      if (!detail && eco) continue
      polygon(1.021, -0.035)
      draw(col, 0.34 * strength, 0.72)
      if (!detail) continue
      c.globalAlpha = detail
      c.beginPath()
      for (let i = 0; i < 12; i++) {
        const b = a + i * corner
        for (let n = 0; n < tracery.length; n++) {
          const [o, q] = tracery[n],
            X = x + q * r * cos(b + o),
            Y = y + q * r * sin(b + o)
          if (n) c.lineTo(X, Y)
          else c.moveTo(X, Y)
        }
        const u = x + 0.968 * r * cos(b),
          v = y + 0.968 * r * sin(b)
        if (u < 0 || u > w || v < 0 || v > h) continue
        const size = clamp(r * 0.006, 0.65, 3.6)
        glow(c, u, v, size * 11, size * 11, col, 0.73 * strength)
        if (gold) glow(c, u, v, size * 36, size * 1.25, col, 0.47 * strength)
        c.fillStyle = alpha('226,255,234', strength * 0.93)
        c.fillRect(u - size, v - size, size * 2, size * 2)
      }
      draw(col, 0.73 * strength, 1.06)
      // Rotating fan of fine spectral tick marks.
      if (gold || !eco) {
        c.beginPath()
        const spin = a + t * 0.15 * (gold ? -1 : 1)
        for (let i = 0; i < 144; i++) {
          const b = spin + (TAU * i) / 144
          const q = 1.057 + 0.082 * (0.55 + 0.45 * cos(b * 12 + t)) * (0.7 + 0.6 * tune)
          c.moveTo(x + 1.046 * r * cos(b), y + 1.046 * r * sin(b))
          c.lineTo(x + q * r * cos(b), y + q * r * sin(b))
        }
        draw(col, strength * 0.48, 0.82)
      }
      c.globalAlpha = 1
    }

    // Trains of luminous dashes running along the inside of the tube.
    for (let i = 0; i < (eco ? 62 : streams.length); i++) {
      const u = streams[i]
      const z = (u.z - ((pos + t * u.speed) % 24) + 24) % 24
      if (z < 1.4) continue
      const { x, y, r, a } = section(z),
        angle = u.angle + a
      const X = x + r * 0.86 * cos(angle),
        Y = y + r * 0.86 * sin(angle)
      const opacity = clamp((24 - z) * 0.21) * clamp(z - 1.4)
      if (X < -0.16 * w || Y < -0.16 * h || X > 1.16 * w || Y > 1.16 * h) continue
      const col = i % 6 === 0 ? amber : i % 3 === 0 ? aqua : mint
      c.fillStyle = 'rgb(' + col + ')'
      const dx = (vx - X) * 0.018,
        dy = (vy - Y) * 0.018,
        size = clamp(r * 0.006, 0.7, 3)
      for (let n = 0; n < u.count; n++) {
        c.globalAlpha = opacity * (1 - n / u.count) * 0.84
        c.fillRect(X + n * dx, Y + n * dy, size, size * 1.4)
      }
      c.globalAlpha = 1
      glow(c, X, Y, size * 6, size * 6, col, opacity * 0.49)
    }
    // Free particles have their own depth so they can fly through the gates.
    const particleCount = eco ? 1050 : min(2520, Math.round(w * 2.1 + 580))
    for (let i = 0; i < particleCount; i++) {
      const [a, b, l, q] = dust[i]
      const depth = i % 3 === 0 ? 27 : 8
      const z = (a * depth - (pos % depth) + depth) % depth
      if (z < 0.54) continue
      const { x, y, r } = section(z)
      const A = b * TAU + roll,
        R = r * (0.14 + 0.99 * sqrt(l))
      const X = x + R * cos(A),
        Y = y + R * sin(A)
      if (X < 0 || X > w || Y < 0 || Y > h) continue
      const intensity = clamp((depth - z) * 0.43) * clamp((z - 0.54) * 1.5)
      const size = clamp((0.27 + q * q) * (0.55 + 6 / z), 0.45, 2.7)
      const col = i % 4 === 0 ? amber : i % 3 ? mint : aqua
      if (q > 0.78) {
        const length = min(0.21, (0.085 + 0.57 * speed) / z)
        stroke(
          c,
          X,
          Y,
          X + (vx - X) * length,
          Y + (vy - Y) * length,
          alpha(col, 0.57 * intensity),
          size * 0.71,
        )
        if (q > 0.96) glow(c, X, Y, size * 7, size * 7, col, 0.65 * intensity)
        if (q > 0.992) glow(c, X, Y, size * 15, size * 0.78, col, 0.8 * intensity)
      }
      c.globalAlpha = intensity * (0.21 + q * 0.75)
      c.fillStyle = 'rgb(' + col + ')'
      c.fillRect(X, Y, size, size)
      c.globalAlpha = 1
    }
    glow(c, vx, vy, f * 0.23, f * 0.21, amber, 0.6)
    glow(c, vx, vy, f * 0.43, f * 0.009, '181,255,206', 0.68)
    glow(c, vx, vy, f * 0.07, f * 0.07, '235,255,181', 0.82)
    c.globalCompositeOperation = 'source-over'
    c.fillStyle = gradient(c, 0, 0, 0, h, [
      '#02060bf2',
      '#020611aa',
      '#05091300',
      '#05091300',
      '#020611d0',
    ])
    c.fillRect(0, 0, w, h)
    portals(c, w, h, s, t)
    if (s.passage?.inside > 0.001) plunge(c, w, h, s, t, eco)
  }
})()
