/* The chamber. World units match the audio model: +x right, -z forward.
   Project the architecture, wavefronts, and floating sculptures from one camera. */
;(() => {
  const TAU = Math.PI * 2
  const { sin, cos, min, max, abs, sqrt } = Math
  const colours = ['70,218,255', '255,186,101', '245,118,182']
  const ice = '102,189,250'
  const white = '244,249,255'
  const rgba = (c, a) => 'rgba(' + c + ',' + a + ')'
  const clamp = (a) => max(0, min(a, 1))
  let seed = 681
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const dust = Array.from({ length: 1450 }, () => [
    rand() * 24 - 12,
    rand() * 10 - 0.3,
    rand() * 24 - 12,
    rand(),
    rand() * TAU,
  ])
  const flecks = Array.from({ length: 300 }, () => {
    const a = rand() * TAU,
      r = rand() ** 0.72
    return [sin(a) * r, cos(a) * r, rand(), rand() * TAU]
  })
  const angles = Array.from({ length: 97 }, (_, j) => [
    cos((TAU * j) / 96),
    sin((TAU * j) / 96),
    (TAU * j) / 96,
  ])
  const glows = new Map()
  const mist = document.createElement('canvas')
  const bloom = mist.getContext('2d')
  function sprite(rgb) {
    if (glows.has(rgb)) return glows.get(rgb)
    const image = document.createElement('canvas')
    image.width = image.height = 192
    const ctx = image.getContext('2d'),
      g = ctx.createRadialGradient(96, 96, 0, 96, 96, 96)
    for (const [r, a] of [
      [0, 1],
      [0.09, 0.83],
      [0.23, 0.54],
      [0.4, 0.28],
      [0.58, 0.11],
      [0.78, 0.022],
      [1, 0],
    ]) {
      g.addColorStop(r, rgba(rgb, a))
    }
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 192, 192)
    glows.set(rgb, image)
    return image
  }

  // Three resonances seen from within. The camera is translated by the
  // listener's actual position inside each object, even when standing still.
  function interior(c, w, h, s, t, eco) {
    const { index: i, inside: mix, u, v, spin: a, clock: k, velocity, harmonic } = s.passage
    const cold = colours[i],
      warm = ['121,127,255', '255,109,58', '154,87,255'][i]
    const unit = min(w * 0.81, h)
    const cx = w * 0.5 - unit * (u * cos(s.yaw) + v * sin(s.yaw)) * 0.19
    const cy = h * 0.525 + unit * (v * cos(s.yaw) - u * sin(s.yaw)) * 0.088
    const radius = unit * (0.29 + 0.058 * cos(a) + 0.029 * velocity)
    c.save()
    c.globalCompositeOperation = 'source-over'
    c.globalAlpha = mix
    c.fillStyle = '#030511'
    c.fillRect(0, 0, w, h)
    c.globalCompositeOperation = 'lighter'
    glow(c, cx, cy, unit * 0.9, unit * 0.74, warm, 0.24)
    glow(c, cx, cy, radius * 1.7, radius * 1.25, cold, 0.25)
    const ink = (col, alpha, size) => {
      c.strokeStyle = rgba(col, alpha)
      c.lineWidth = size
      c.stroke()
    }
    // A shell of particles around the listener conveys parallax on turning.
    c.fillStyle = 'rgb(' + cold + ')'
    for (const [x, y, z, q, b] of dust) {
      const dx = x - u * 6,
        dz = z - v * 6
      const side = dx * cos(s.yaw) + dz * sin(s.yaw)
      const d = dx * sin(s.yaw) - dz * cos(s.yaw)
      if (d < 0.44) continue
      const size = (unit * 0.49) / d
      const X = w * 0.5 + side * size,
        Y = h * 0.53 + (y - 4.36 + 0.73 * sin(k + b)) * size
      if (X < 0 || X > w || Y < 0 || Y > h) continue
      const r = min(3.3, q * size * 0.014 + 0.48)
      c.globalAlpha = mix * (0.56 + 0.36 * sin(t + b)) * clamp(d - 0.44)
      c.fillRect(X, Y, r, r)
      if (q > 0.76) glow(c, X, Y, r * 6, r * 6, cold, 0.74)
    }
    c.globalAlpha = mix
    if (i === 0) {
      // Reef: two translucent oceans whose rippling surfaces meet at the horizon.
      const levels = eco ? 28 : 46,
        steps = eco ? 92 : 150
      for (const sign of [-1, 1]) {
        for (let n = 0; n <= levels; n++) {
          const q = n / levels,
            depth = 0.08 + q * q
          const band = unit * depth
          const scroll = k * 0.92 + u * 1.6 + v * 0.9
          c.beginPath()
          for (let j = 0; j <= steps; j++) {
            const X = (j * w) / steps
            const dx = (X - cx) / unit
            const phi = dx * 6.3 + q * 5.1 + scroll + sign * 0.94
            const wave =
              0.124 * sin(phi) + 0.051 * cos(1.8 * phi + a) + 0.055 * sin(dx * 14 - 8 * q + 1.6 * k)
            const y = cy + sign * band * (0.34 + wave) + 0.092 * unit * sin(2.3 * dx + a) * q
            c.lineTo(X, y)
            if (n % 4 === 0 && j % 6 === 0) {
              c.fillStyle = rgba(cold, 0.78)
              const r = 0.7 + q * q * 1.4
              c.fillRect(X, y, r, r)
            }
          }
          ink(n % 5 ? cold : warm, 0.19 + 0.22 * q, 0.83)
          if (n % 7 === 1) ink(cold, 0.07, 5)
        }
      }
      for (let j = 0; j < 14; j++) {
        const q = (((j * 0.618 - 0.09 * a) % 1) + 1) % 1
        const X = q * w,
          Y = cy + unit * 0.153 * sin(j * 7.8 + k * 0.73 + a)
        const r = unit * (0.013 + 0.015 * sin(j * 4.1) ** 2)
        glow(c, X, Y, r * 3, r * 3, cold, 0.48)
        for (let n = 0; n < 6; n++) {
          c.beginPath()
          c.ellipse(X, Y, r, r * (0.2 + 0.14 * n), k * 0.26 + j + n * 0.48, 0, TAU)
          ink(cold, 0.65, 0.68)
        }
        glow(c, X, Y, r * 0.38, r * 0.38, white, 0.78)
      }
    } else if (i === 1) {
      // Halo: families of nested orbital planes around a golden stellar core.
      const count = eco ? 32 : 58
      for (let n = 0; n < count; n++) {
        const q = n / count,
          r = radius * (0.57 + q * 1.51)
        const b = a * 0.76 + k * 0.19 + q * 5.76
        const tilt = 0.07 + 0.42 * (0.5 + 0.5 * cos(q * 11 + k * 0.36))
        const offset = 0.19 * r * sin(k * 0.74 + q * 12 + v)
        c.beginPath()
        c.ellipse(cx, cy + offset, r, tilt * r, b, 0, TAU)
        ink(n % 3 ? cold : warm, 0.17 + 0.21 * sin(q * 8 + k) ** 2, 0.78)
        if (n % 8 === 0) ink(cold, 0.064, 5)
        const phase = k * (0.65 + q * 0.38) + n * 2.4
        const X = cx + r * (cos(b) * cos(phase) - sin(b) * tilt * sin(phase))
        const Y = cy + offset + r * (sin(b) * cos(phase) + cos(b) * tilt * sin(phase))
        glow(c, X, Y, 18, 18, cold, 0.82)
        disc(c, X, Y, n % 4 ? 1.5 : 3.6, '#ffedbf')
      }
      for (let n = 0; n < 10; n++) {
        const q = n / 10
        c.beginPath()
        for (let j = 0; j <= 140; j++) {
          const b = (TAU * j) / 140
          const r = radius * (0.28 + 0.12 * q + 0.066 * sin(7 * b - k + q * 2.36))
          c.lineTo(cx + r * cos(b), cy + r * sin(b))
        }
        ink(cold, 0.51, 0.88)
      }
    } else {
      // Bloom: a deep rose of folding partials, seen from the moving core.
      for (let layer = 0; layer < 4; layer++) {
        const count = eco ? 12 : 19
        for (let n = 0; n < count; n++) {
          const q = n / count
          const size = radius * (0.24 + 0.43 * layer + q * 0.21)
          const phase = a * 0.77 + k * (layer % 2 ? 0.35 : -0.29) + q * 0.41
          c.beginPath()
          for (let j = 0; j <= 175; j++) {
            const b = (TAU * j) / 175
            const petal = cos((layer + 4) * b + q * 1.42 + k * 0.34)
            const r = size * (0.76 + 0.28 * petal + 0.08 * cos(3 * b + a)) * (1 + 0.16 * sin(b + k))
            const angle = b + phase + 0.16 * petal
            const X = cx + r * cos(angle),
              Y = cy + r * sin(angle)
            c.lineTo(X, Y)
            if (j % 7 === 0 && n % 6 === 0) {
              c.fillStyle = rgba(cold, 0.74)
              c.fillRect(X, Y, 1.5, 1.5)
            }
          }
          ink(layer % 2 ? warm : cold, 0.28 + 0.31 * q, 0.73)
          if (n === 2) ink(cold, 0.17, 4)
        }
      }
    }
    // The brightest nodes reveal which partial dominates the mix.
    for (let n = 0; n < harmonic; n++) {
      const b = (TAU * n) / harmonic + a + k * 0.47
      const X = cx + radius * 0.164 * cos(b),
        Y = cy + radius * 0.164 * sin(b)
      glow(c, X, Y, 19, 19, cold, 0.88)
      disc(c, X, Y, 2.6, '#fffadb')
    }
    glow(c, cx, cy, radius * 0.76, radius * 0.76, cold, 0.67)
    glow(c, cx, cy, radius * 0.21, radius * 0.21, white, 0.86)
    glow(c, cx, cy, radius * 1.78, radius * 0.029, cold, 0.59)
    c.globalCompositeOperation = 'source-over'
    c.fillStyle = gradient(c, 0, 0, 0, h, [
      '#020512cc',
      '#03061370',
      '#03051100',
      '#03051120',
      '#030511c9',
    ])
    c.fillRect(0, 0, w, h)
    c.restore()
  }

  window.drawSpace = function drawSpace(ctx, w, h, s, m, t, dt, eco) {
    if (s.passage?.inside >= 0.999) return interior(ctx, w, h, s, t, eco)
    const f = min(w * 0.605, h * 0.91)
    const mid = w / 2,
      horizon = h * 0.497,
      eye = 1.55
    const cy = cos(s.yaw),
      sy = sin(s.yaw)
    const limit = mid / f
    // Broad, soft light is band-limited. Accumulate at a lower resolution,
    // then add once to the full-resolution filaments and stars.
    const scale = min(0.5, 400 / w)
    if (mist.width !== Math.ceil(w * scale) || mist.height !== Math.ceil(h * scale)) {
      mist.width = Math.ceil(w * scale)
      mist.height = Math.ceil(h * scale)
      bloom.globalCompositeOperation = 'lighter'
    }
    bloom.setTransform(mist.width / w, 0, 0, mist.height / h, 0, 0)
    bloom.clearRect(0, 0, w, h)
    const viewX = (x, z) => (x - s.x) * cy + (z - s.z) * sy
    const depth = (x, z) => (x - s.x) * sy - (z - s.z) * cy
    function glow(col, x, y, rx, ry, opacity) {
      if (
        rx < 0.1 ||
        ry < 0.1 ||
        opacity <= 0.001 ||
        x + rx < 0 ||
        y + ry < 0 ||
        x - rx > w ||
        y - ry > h
      )
        return
      const layer = min(rx, ry) > 9 ? bloom : ctx
      layer.globalAlpha = min(1, opacity)
      layer.drawImage(sprite(col), x - rx, y - ry, rx * 2, ry * 2)
      layer.globalAlpha = 1
    }
    function stroke(col, opacity, width) {
      ctx.strokeStyle = rgba(col, opacity)
      ctx.lineWidth = width
      ctx.stroke()
    }
    function line(x1, y1, x2, y2, col, opacity, width) {
      ctx.beginPath()
      ctx.moveTo(x1, y1)
      ctx.lineTo(x2, y2)
      stroke(col, opacity, width)
    }
    function dot(col, x, y, r, a) {
      glow(col, x, y, r * 5, r * 5, a * 0.68)
      ctx.fillStyle = rgba(white, a)
      ctx.beginPath()
      ctx.arc(x, y, r, 0, TAU)
      ctx.fill()
    }

    // The far colonnade is a pair of concentric rings of suspended organ pipes.
    ctx.globalCompositeOperation = 'lighter'
    glow('35,87,170', mid, horizon, w * 0.97, h * 0.46, 0.38)
    glow('68,148,255', mid, horizon, w * 0.82, h * 0.19, 0.21)
    for (let k = 0; k < 2; k++) {
      const radius = k ? 14 : 22
      const count = eco ? (k ? 144 : 168) : k ? 192 : 250
      for (let j = 0; j < count; j++) {
        const a = (TAU * j) / count
        const x = radius * sin(a),
          z = -radius * cos(a)
        const d = depth(x, z)
        if (d < 0.05) continue
        const p = f / d,
          X = mid + viewX(x, z) * p
        const width = (TAU * radius * p) / count
        if (X < -width || X > w + width) continue
        const arch = sin(a * 8)
        const top =
          horizon - p * (2.5 + abs(arch) * 2.2 + 0.4 * sin(5 * a + t * 0.2) + 0.23 * sin(j * 8.5))
        const bottom = horizon + p * eye,
          bright = (1 - 0.58 * abs(arch)) * (k ? 1 : 0.54)
        const col = j % 12 === 0 ? '162,205,255' : '69,143,235'
        line(X, bottom, X, top, col, 0.058 * bright, width * 0.74)
        line(X, bottom, X, top, col, 0.24 * bright, 0.65)
        line(X, bottom, X, bottom + (bottom - top) * 0.44, col, 0.06 * bright, 0.65)
        if (k && !(j % 12)) {
          glow(ice, X, horizon, width * 2.3, p * 8, 0.12)
          line(X - width * 0.19, bottom, X - width * 0.19, top - 4 * p, col, 0.21, 0.6)
          line(X + width * 0.19, bottom, X + width * 0.19, top - 4 * p, col, 0.21, 0.6)
          dot(ice, X, top, p * 0.034, 0.64)
          dot(ice, X, bottom, p * 0.038, 0.8)
        }
        if (!(j % 3)) {
          ctx.fillStyle = rgba(ice, 0.4 * bright)
          ctx.fillRect(X - 1, top, 2, 1)
        }
      }
    }
    // Project a horizontal wavefront. Clip parts behind the eye.
    function ring(x, z, y, r, col, opacity, width) {
      const near = max(0.1, (f * abs(eye - y)) / (0.52 * h))
      const centreDepth = depth(x, z),
        centreX = viewX(x, z)
      if (centreDepth + r < near || abs(centreX) > r + (centreDepth + r) * limit) return
      let active = false,
        previousX,
        previousY
      ctx.beginPath()
      for (let i = 0; i < 97; i++) {
        const px = x + angles[i][0] * r,
          pz = z + angles[i][1] * r
        const d = depth(px, pz)
        const p = f / max(near, d)
        const X = mid + viewX(px, pz) * p,
          Y = horizon + (eye - y) * p
        if (active) ctx.lineTo(X, Y)
        else if (d >= near) {
          if (i) {
            ctx.moveTo(previousX, previousY)
            ctx.lineTo(X, Y)
          } else ctx.moveTo(X, Y)
        }
        active = d >= near
        previousX = X
        previousY = Y
      }
      stroke(col, opacity, width)
    }
    for (const y of [0, 0.12, 5.5, 5.7, 7.8, 9.5]) {
      ring(0, 0, y, 14, ice, 0.31, 0.83)
      ring(0, 0, y, 14, ice, 0.035, 5)
    }
    for (let j = 1; j < 19; j++) ring(0, 0, 0, j * 0.75, ice, j % 4 ? 0.076 : 0.15, 0.76)
    const nearFloor = (f * eye) / (0.52 * h)
    for (let j = 0; j < 64; j++) {
      const x = sin((TAU * j) / 64),
        z = cos((TAU * j) / 64)
      const a = depth(0, 0),
        b = depth(14 * x, 14 * z)
      if (b <= nearFloor && a <= nearFloor) continue
      const r1 = a <= nearFloor ? (14 * (nearFloor - a)) / (b - a) : 0
      const r2 = b <= nearFloor ? (14 * (a - nearFloor)) / (a - b) : 14
      const p1 = f / max(nearFloor, a),
        p2 = f / max(nearFloor, b)
      line(
        mid + viewX(x * r1, z * r1) * p1,
        horizon + eye * p1,
        mid + viewX(x * r2, z * r2) * p2,
        horizon + eye * p2,
        ice,
        j % 4 ? 0.053 : 0.15,
        0.7,
      )
    }

    // When looking away from the emitters, their waves wash over the walls.
    // Intersect each viewing ray with the chamber to keep the ripples fixed
    // in world space as the listener turns. The wave speed is slowed for view.
    const visibility = m.sources.map(({ x, z }) => {
      const d = depth(x, z)
      return clamp(d * 1.35) * clamp((limit * d - abs(viewX(x, z)) + 0.9) / 1.8)
    })
    const reflection = 1 - max(...visibility)
    if (reflection > 0.01) {
      const wall = [],
        steps = min(470, Math.ceil(w / 2.5))
      for (let k = 0; k <= steps; k++) {
        const X = (w * k) / steps,
          side = (X - mid) / f
        const dx = sy + side * cy,
          dz = -cy + side * sy
        const A = 1 + side * side,
          B = dx * s.x + dz * s.z,
          C = s.x * s.x + s.z * s.z - 14 * 14
        const d = (sqrt(B * B - A * C) - B) / A
        wall.push({ X, x: s.x + dx * d, z: s.z + dz * d, p: f / d })
      }
      m.sources.forEach(({ x, z, hz, gain = 0.16 }, i) => {
        for (const point of wall) {
          const r = sqrt((point.x - x) ** 2 + (point.z - z) ** 2)
          point.phase = TAU * (hz / 574) * (r - t * 0.89)
          point.amplitude = min(0.18 * h, point.p * (0.92 + 0.72 * gain))
        }
        for (let j = 0; j < 14; j++) {
          const v = (j - 6.5) / 6.5
          ctx.beginPath()
          for (const { X, phase, amplitude } of wall) {
            const dy = 0.64 * sin(phase + 0.46 * v) + 0.32 * sin(phase * 1.35 - v * 0.39) + v * 0.21
            ctx.lineTo(X, horizon + amplitude * (dy + (i - 1) * 0.35))
          }
          stroke(colours[i], reflection * (0.44 - 0.21 * abs(v)), 0.87)
          if (j === 6) stroke(colours[i], reflection * 0.1, 7)
        }
      })
    }

    function soundFront(source, i) {
      const { x, z, hz } = source,
        col = colours[i],
        d = depth(x, z),
        side = viewX(x, z)
      const speed = 0.75 + hz / 400
      const size = i === 1 ? 1.36 : 0.96
      const drift = t * speed
      for (let j = 0; j < 8; j++) {
        const r = (j + (drift % 1)) * 1.08
        const opacity = (0.5 - 0.5 * cos(min(1, r) * Math.PI)) * (1 - r / 8.65) ** 2
        ring(x, z, 0.02, r, col, 0.33 * opacity, 0.86)
        if (opacity > 0.2) ring(x, z, 0.02, r + 0.08, col, 0.14 * opacity, 0.7)
      }
      if (d <= 0.1 || abs(side) > limit * d + size * 2) {
        const intensity = 0.13 / (1 + 0.12 * sqrt(d * d + side * side))
        glow(col, side < 0 ? 0 : w, horizon, w * 0.32, h * 0.6, intensity)
        return
      }
      const p = f / d,
        X = mid + side * p,
        floor = horizon + p * eye,
        R = size * p
      if (floor - R * 0.23 > h) return
      glow(col, X, floor, R * 2.8, R * 0.52, 0.27)
      glow(col, X, floor, R * 0.92, R * 0.14, 0.56)
      glow(col, X, floor + R * 0.54, R * 1.3, R * 1.15, 0.19)
      ctx.fillStyle = 'rgb(' + col + ')'
      for (const [a, b, q, phase] of flecks) {
        const z1 = b * size * 2,
          p1 = f / max(0.2, d - z1)
        const x1 = mid + p1 * (side + a * size * (1.24 + sin(phase) * 0.57))
        const y1 = horizon + eye * p1
        if (x1 < 0 || x1 > w || y1 > h) continue
        ctx.globalAlpha = (0.45 + 0.35 * sin(phase + t * 2)) * (1 - a * a - b * b) * 0.66
        ctx.fillRect(x1, y1, p * q * 0.056 + 0.5, q + 0.6)
      }
      ctx.globalAlpha = 1
      for (const r of [0.26, 0.38, 0.93, 1.1]) ring(x, z, 0.018, r * size, col, 0.48, 0.82)
    }

    // Filaments around a standing wave. Each source has a different mode count.
    function resonator(source, i) {
      const { x, z, hz } = source,
        col = colours[i],
        d = depth(x, z),
        side = viewX(x, z)
      const radius = i === 1 ? 1.36 : 0.96
      if (d < 0.04 || abs(side) > limit * d + 2 * radius) return
      const phase = t * (0.6 + hz * 0.0018)
      const p = f / max(0.7, d),
        X = mid + side * p
      const Y = horizon + p * (0.075 + 0.069 * sin(phase + i * 2.8))
      const R = p * radius,
        beat = 0.5 + 0.5 * sin(phase * 3)
      const opacity = min(1, d * 0.92)
      glow(col, X, Y, R * 3.3, R * 3.3, 0.16 * opacity)
      glow(col, X, Y, R * 1.58, R * 1.58, 0.2 * opacity)
      glow(col, X, Y, R * 0.11, h * 0.63, 0.18 * opacity)
      line(X, horizon - 5 * p, X, horizon + eye * p, col, 0.28 * opacity, 0.78)
      for (let k = 0; k < 14; k++) {
        const h1 = (k / 14 + phase * 0.042) % 1
        const xx = X + R * 0.095 * sin(k * 6.6 + phase)
        const yy = horizon + p * (eye - h1 * 5.5)
        ctx.fillStyle = rgba(col, 0.6 * opacity * sin(h1 * Math.PI))
        ctx.fillRect(xx, yy, 0.81, 1.4 + 0.04 * R)
      }
      const mode = i + 2
      // A walk around the sculpture exposes the reverse side. Turning in
      // place must not rotate the sculpture relative to the surrounding room.
      const orientation = phase * 0.29 + Math.atan2(x - s.x, s.z - z)
      const ux = cos(orientation),
        uz = sin(orientation)
      const tilt = 0.41 * sin(0.6 * phase + i) + 0.4
      const cv = cos(tilt),
        sv = sin(tilt)
      const rings = R < 48 ? 22 : eco ? 30 : 42
      const nearFade = min(0.86, R / h)
      for (let j = 0; j <= rings; j++) {
        const lat = (j / rings - 0.5) * Math.PI
        const L = cos(lat),
          H = sin(lat),
          offset = lat * 2.3 + phase * 1.15
        ctx.beginPath()
        let bx, by
        for (let k = 0; k < 97; k++) {
          const a = angles[k]
          const theta = mode * a[2] + offset
          const pulsation = 0.17 * sin(theta) + 0.094 * cos(2 * theta - 0.42 * phase)
          const size = L * (0.878 + pulsation + 0.042 * beat)
          const ax = size * a[0],
            az = size * a[1]
          const ay = H * 0.86 + L * (0.206 * cos(theta) + 0.16 * sin(2 * a[2] + phase + lat))
          const xx = ax * ux + az * uz,
            zz = az * ux - ax * uz
          const scale = R / (1 + (zz * cv - ay * sv) * min(0.26, nearFade))
          const u = X + xx * scale,
            v = Y + (zz * sv + ay * cv) * scale
          if (k === 0) ctx.moveTo(u, v)
          else ctx.lineTo(u, v)
          if (k === (j * 37 + Math.floor(phase * 3)) % 96) {
            bx = u
            by = v
          }
        }
        const power =
          (0.45 + 0.25 * sin(lat * 7 - phase * 1.4) + 0.14 * beat) * min(1, 0.46 + R / 156)
        stroke(col, opacity * power, 0.78)
        if (j % (eco ? 9 : 6) === 0) stroke(col, 0.14 * opacity, 2.6)
        ctx.fillStyle = rgba(white, power * opacity)
        ctx.fillRect(bx, by, 1.3, 1.3)
      }
      ctx.fillStyle = 'rgb(' + col + ')'
      for (const [a, b, q, phase1] of flecks) {
        const radial = 1.57 + 0.21 * sin(phase * 1.1 + phase1)
        const px = X + R * a * radial
        const py = Y + R * (b * radial + 0.061 * sin(phase + phase1))
        ctx.globalAlpha = opacity * (0.32 + 0.29 * cos(phase1 + phase * 2.1))
        ctx.fillRect(px, py, q * 1.2 + 0.5, q * 1.2 + 0.5)
      }
      ctx.globalAlpha = 1
      const core = (0.044 + 0.02 * beat) * R
      glow(col, X, Y, R * 0.79, R * 0.79, 0.59 * opacity)
      glow(col, X, Y, R * 1.85, R * 0.025, 0.57 * opacity)
      glow(col, X, Y, R * 0.027, R * 1.3, 0.43 * opacity)
      dot(col, X, Y, core, opacity)
      glow(white, X, Y, core * 1.7, core * 1.7, opacity)
    }
    m.sources.forEach(soundFront)
    ;[0, 1, 2]
      .sort((a, b) => depth(m.sources[b].x, m.sources[b].z) - depth(m.sources[a].x, m.sources[a].z))
      .forEach((i) => resonator(m.sources[i], i))

    ctx.fillStyle = 'rgb(' + ice + ')'
    for (const [x, y, z, q, a] of dust) {
      const d = depth(x, z)
      if (d <= 0.5) continue
      const p = f / d,
        X = mid + viewX(x, z) * p
      if (X < 0 || X > w) continue
      const Y = horizon + p * (eye - y + 0.081 * sin(t * 0.52 + a))
      if (Y < 0 || Y > h) continue
      const size = min(2.6, 0.46 + p * 0.008 * q)
      const alpha = (0.41 + 0.34 * sin(t + a)) * clamp(d - 0.5)
      ctx.globalAlpha = alpha
      ctx.fillRect(X, Y, size, size)
      if (q > 0.9) glow(ice, X, Y, size * 6, size * 6, alpha * 0.35)
    }
    ctx.globalAlpha = 1
    ctx.drawImage(mist, 0, 0, w, h)
    if (s.passage?.inside > 0.001) interior(ctx, w, h, s, t, eco)
    ctx.globalCompositeOperation = 'source-over'
  }
})()
