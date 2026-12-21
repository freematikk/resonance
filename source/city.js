// 19D · The City
// The 16 blocks are the player's remembered notes. The four crossings are
// spatial sound sources. World x runs east, z runs south; yaw 0 faces north.
const City = (() => {
  const { max, min, abs, sin, cos, sqrt, atan2, hypot, floor, PI } = Math
  const gold = '255,184,85',
    ice = '88,194,255',
    white = '255,241,201'
  const districts = [
    { name: 'Echo', x: 0, z: 12, color: gold },
    { name: 'Veil', x: -12, z: 0, color: '155,117,255' },
    { name: 'Stardust', x: 12, z: 0, color: '63,238,220' },
    { name: 'Choir', x: 0, z: -12, color: '255,118,164' },
  ]
  const rgba = (rgb, a) => 'rgba(' + rgb + ',' + a + ')'
  const cell = 12,
    half = 3.42,
    boundary = 24
  const lots = []
  for (let i = 0; i < 16; i++)
    lots.push({ x: ((i % 4) - 1.5) * cell, z: (floor(i / 4) - 1.5) * cell, n: i })

  function mixAt(g) {
    let loud = 0
    for (let i = 0; i < 4; i++) {
      const src = districts[i],
        layer = g.layers[i]
      const dx = src.x - g.x,
        dz = src.z - g.z
      const r = hypot(dx, dz)
      layer.gain = 1 / (1 + (r / 7.8) ** 2.55)
      layer.pan = clamp((dx * cos(g.yaw) + dz * sin(g.yaw)) / hypot(r, 1.85), -1, 1)
      if (layer.gain > loud) {
        g.zone = i
        loud = layer.gain
      }
    }
  }
  function create() {
    const g = {
      x: 0,
      z: 23,
      yaw: 0,
      zone: 0,
      travel: 0,
      moving: 0,
      layers: districts.map(({ name }) => ({ name, gain: 0, pan: 0 })),
    }
    mixAt(g)
    return g
  }
  const free = (x, z) => !lots.some((p) => abs(x - p.x) < half + 0.41 && abs(z - p.z) < half + 0.41)
  function tick(s, dt, turn = 0, walk = 0, strafe = 0) {
    const g = s.journey.city
    g.yaw += turn
    const stride = (5.55 * dt) / max(1, hypot(walk, strafe))
    const dx = (sin(g.yaw) * walk + cos(g.yaw) * strafe) * stride
    const dz = (-cos(g.yaw) * walk + sin(g.yaw) * strafe) * stride
    const startX = g.x,
      startZ = g.z,
      steps = max(1, Math.ceil(hypot(dx, dz) / 0.26))
    // Resolve axes separately so a diagonal stride slides along a wall.
    for (let i = 0; i < steps; i++) {
      const x = clamp(g.x + dx / steps, -boundary, boundary)
      if (free(x, g.z)) g.x = x
      const z = clamp(g.z + dz / steps, -boundary, boundary)
      if (free(g.x, z)) g.z = z
    }
    const dist = hypot(g.x - startX, g.z - startZ)
    g.travel += dist
    g.moving += (min(1, dist / (stride + 0.0001)) - g.moving) * (1 - Math.exp(-dt * 9))
    mixAt(g)
  }

  // A distant panorama, separate from the traversable, fully projected
  // city. Only the far skyline and star cloud are baked to a texture.
  let vista, moon
  function skyMap() {
    const image = document.createElement('canvas')
    image.width = 2530
    image.height = 478
    const c = image.getContext('2d'),
      R = randomSeed(7135)
    c.scale(0.5, 0.5)
    c.globalCompositeOperation = 'lighter'
    for (let i = 0; i < 360; i++) {
      const x = R() * 5060,
        y = 662 + 125 * sin(x * 0.0062) + 72 * cos(x * 0.0031) + 109 * (R() - 0.5)
      const r = 15 + 145 * R() ** 2
      glow(c, x, y, r * 1.6, r, i % 4 === 1 ? '130,68,215' : ice, 0.026 * R() + 0.025)
    }
    for (let i = 0; i < 12000; i++) {
      const x = R() * 5060
      const y =
        i % 3 ? R() * 950 : 660 + 126 * sin(x * 0.0062) + 71 * cos(x * 0.0031) + (R() - 0.5) * 310
      const r = 0.55 + R() ** 8 * 1.46
      c.fillStyle = rgba(i % 4 ? white : ice, 0.19 + R() * 0.75)
      c.fillRect(x, y, r, r)
      if (r > 1.32) glow(c, x, y, 7, 7, ice, 0.38)
    }
    c.globalCompositeOperation = 'source-over'
    for (let j = 0; j < 4; j++) {
      let x = -12
      while (x < 5060) {
        const w = 5 + R() * 21
        const h = 18 + (R() ** 2 * 177 + 35 * sin(x * 0.015)) * (1 - j * 0.205)
        const top = 956 - h
        const color = ['#3b68ac', '#264888', '#172f67', '#102050'][j]
        c.fillStyle = color
        c.fillRect(x, top, w, h)
        if (R() > 0.49) c.fillRect(x + w * 0.22, top - w * 0.3, w * 0.56, w * 0.42)
        if (R() > 0.72) {
          c.fillRect(x + w * 0.52, top - 34, 1, 38)
          glow(c, x + w * 0.52, top - 34, 7, 7, gold, 0.84)
        }
        c.fillStyle = rgba(R() > 0.64 ? gold : ice, 0.31 + R() * 0.61)
        for (let u = 2; u < w - 2; u += 3)
          for (let v = 4; v < h; v += 4)
            if (R() > 0.56) c.fillRect(x + u, top + v, 1 + R() * 1.7, 1.2)
        x += w + R() * 4
      }
    }
    return image
  }

  function satellite() {
    const image = document.createElement('canvas')
    image.width = image.height = 416
    const c = image.getContext('2d'),
      R = randomSeed(835)
    c.translate(208, 208)
    c.beginPath()
    c.arc(0, 0, 198, 0, TAU)
    c.clip()
    const body = c.createRadialGradient(-76, 69, 15, 0, 0, 198)
    for (const [f, col] of [
      [0, '#080e2f'],
      [0.68, '#102357'],
      [0.95, '#3462ae'],
      [1, '#9ddeff'],
    ])
      body.addColorStop(f, col)
    c.fillStyle = body
    c.fillRect(-208, -208, 416, 416)
    c.rotate(-0.43)
    for (let i = 0; i < 900; i++) {
      const y = R() * 414 - 207
      c.strokeStyle = rgba(i % 3 ? ice : white, 0.009 + 0.089 * R())
      c.lineWidth = 0.3 + R() * 2
      c.beginPath()
      c.moveTo(-205, y)
      c.quadraticCurveTo(0, y + 56, 205, y)
      c.stroke()
    }
    const night = gradient(c, -160, 142, 152, -159, [
      '#040728ed',
      '#070f31cb',
      '#14225263',
      '#62c4ff5a',
      '#dffbffab',
    ])
    c.fillStyle = night
    c.fillRect(-305, -305, 610, 610)
    return image
  }

  // Keep pixel cost predictable on dense phone displays. Project in CSS
  // pixels so changing the resolution never changes street perspective.
  let buffer
  function draw(c, w, h, s, m, t, dt, eco) {
    const scale = sqrt((eco ? 624000 : 1240000) / (w * h))
    if (scale >= c.getTransform().a) return render(c, w, h, s, m, t, dt, eco)
    buffer ||= document.createElement('canvas')
    const width = Math.round(w * scale),
      height = Math.round(h * scale)
    if (buffer.width !== width || buffer.height !== height) {
      buffer.width = width
      buffer.height = height
    }
    const b = buffer.getContext('2d', { alpha: false })
    b.setTransform(width / w, 0, 0, height / h, 0, 0)
    b.save()
    render(b, w, h, s, m, t, dt, eco)
    b.restore()
    c.drawImage(buffer, 0, 0, w, h)
  }
  function render(c, w, h, s, m, t, dt, eco) {
    const j = s.journey,
      g = j.city,
      memories = s.memories
    const phase = j.beat,
      pulse = 0.5 + 0.5 * cos(TAU * phase)
    const pitch = clamp(m.hz / 660)
    const f = min(w * 0.82, h * 0.855)
    const eye = 2.28 + 0.036 * g.moving * sin(g.travel * 3.16)
    const mid = w * 0.5,
      horizon = h * 0.588,
      cy = cos(g.yaw),
      sy = sin(g.yaw)
    const view = (x, z) => (x - g.x) * cy + (z - g.z) * sy
    const depth = (x, z) => (x - g.x) * sy - (z - g.z) * cy
    const unit = min(w, h),
      limit = mid / f
    const air = clamp((j.gap - 40) / 200),
      luminous = 0.8 + 0.25 * j.light
    function point(x, y, z) {
      const d = depth(x, z),
        p = f / max(0.2, d)
      return { x: mid + view(x, z) * p, y: horizon + (eye - y) * p, p, d }
    }
    // Clip a horizontal or inclined segment against the near and side
    // planes before projection. u and v carry the original texture span.
    function span(x, z, X, Z) {
      const a = view(x, z),
        b = depth(x, z),
        A = view(X, Z),
        B = depth(X, Z)
      let u = 0,
        v = 1
      const edge = limit + 0.04
      function clip(l, r) {
        if (l < 0 && r < 0) return false
        if (l < 0) u = max(u, l / (l - r))
        if (r < 0) v = min(v, l / (l - r))
        return u < v
      }
      if (
        !clip(b - 0.22, B - 0.22) ||
        !clip(a + edge * b, A + edge * B) ||
        !clip(edge * b - a, edge * B - A)
      )
        return null
      const p = f / (b + u * (B - b)),
        q = f / (b + v * (B - b))
      return { x: mid + (a + u * (A - a)) * p, X: mid + (a + v * (A - a)) * q, p, q, u, v }
    }
    function line3(x, y, z, X, Y, Z, col, width = 1) {
      const o = span(x, z, X, Z)
      if (!o) return
      const near = horizon + (eye - y + (y - Y) * o.u) * o.p,
        far = horizon + (eye - y + (y - Y) * o.v) * o.q
      if ((near < 0 && far < 0) || (near > h && far > h)) return
      stroke(c, o.x, near, o.X, far, col, width)
    }
    function gleam(color, x, y, r, a, star = false) {
      if (x + r < 0 || x - r > w || y + r < 0 || y - r > h || r < 0.3) return
      glow(c, x, y, r, r, color, a)
      if (star) {
        glow(c, x, y, r * 1.68, r * 0.066, color, 0.63 * a)
        disc(c, x, y, clamp(r * 0.084, 0.8, 3.2), rgba(white, a))
      }
    }
    c.fillStyle = gradient(c, 0, 0, 0, horizon, [
      '#020519',
      '#081843',
      '#183472',
      '#405aa5',
      '#72b5ee',
    ])
    c.fillRect(0, 0, w, horizon + 1)
    vista ||= skyMap()
    moon ||= satellite()
    const turn = atan2(sy, cy)
    const panoWidth = f * TAU,
      panoHeight = (panoWidth * vista.height) / vista.width
    const offset = mid - (turn / TAU + 0.5) * panoWidth - g.x * 0.006 * f
    for (let k = -1; k <= 1; k++) {
      const x = offset + k * panoWidth
      if (x < w && x + panoWidth > 0)
        c.drawImage(vista, x, horizon - panoHeight, panoWidth + 1, panoHeight)
    }
    c.globalCompositeOperation = 'lighter'
    glow(c, mid, horizon, w * 0.89, h * 0.29, '92,142,245', 0.22 + 0.12 * air)
    const skyX = mid + f * (0.067 - turn) - g.x * f * 0.002,
      skyY = horizon - f * 0.417
    const moonR = unit * (0.085 + 0.019 * j.light)
    if (skyX > -4 * moonR && skyX < w + 4 * moonR) {
      c.save()
      c.translate(skyX, skyY)
      c.rotate(-0.24)
      glow(c, 0, 0, moonR * 3.46, moonR * 3.46, ice, 0.49)
      const ring = (k, front) => {
        c.strokeStyle = rgba(k % 3 ? ice : white, 0.13 + 0.3 * (k % 5 === 0))
        c.lineWidth = k % 6 ? 0.6 : 1.5
        c.beginPath()
        c.ellipse(
          0,
          0,
          moonR * (1.47 + k * 0.062),
          moonR * (0.19 + k * 0.009),
          0,
          front ? 0 : PI,
          front ? PI : TAU,
        )
        c.stroke()
      }
      for (let k = 0; k < 19; k++) ring(k, false)
      c.globalCompositeOperation = 'source-over'
      c.drawImage(moon, -moonR, -moonR, 2 * moonR, 2 * moonR)
      c.globalCompositeOperation = 'lighter'
      for (let k = 0; k < 19; k++) ring(k, true)
      gleam(white, moonR * 0.75, -moonR * 0.58, moonR * 0.4, 0.61, true)
      c.restore()
    }
    // Wavefronts in the ionosphere curve with the painted melody.
    const north = (turn * 0.66 + j.blend) * 2
    for (let j2 = 0; j2 < (eco ? 7 : 15); j2++) {
      const v = j2 / 15
      c.beginPath()
      for (let n = 0; n <= 90; n++) {
        const x = n / 90
        const y =
          horizon -
          f *
            (0.294 +
              0.114 * sin(x * 5.67 + north + t * 0.13 + v * 0.9) +
              0.051 * cos(x * 10 + north * 0.37) -
              v * 0.091)
        c.lineTo(w * x, y)
      }
      c.strokeStyle = rgba(
        j2 % 4 ? '98,207,255' : '212,137,249',
        (0.071 + 0.044 * j.veil + 0.03 * pitch) * (eco ? 1.5 : 1),
      )
      c.lineWidth = 0.75
      c.stroke()
    }
    c.globalCompositeOperation = 'source-over'
    c.fillStyle = gradient(c, 0, horizon, 0, h, ['#285899', '#0b2351', '#060e27', '#020617'])
    c.fillRect(0, horizon, w, h - horizon)
    // The paving follows the same street grid as the collision model.
    for (let n = -26; n <= 26; n += eco ? 2 : 1) {
      const col = n % 6 ? '#8bc2ff52' : '#a6ceff80'
      line3(n, 0, -28, n, 0, 28, col, 0.75)
      line3(-28, 0, n, 28, 0, n, col, 0.75)
    }
    for (let lane = -24; lane <= 24; lane += 12)
      for (const side of [-1, 1]) {
        const x = lane + side * 1.82
        for (const v of [0, 0.08]) {
          const col = v ? '#85dbff96' : '#f9bb6cd5'
          line3(x + v, 0.01, -26, x + v, 0.01, 26, col, v ? 0.82 : 1.18)
          line3(-26, 0.01, x + v, 26, 0.01, x + v, col, v ? 0.82 : 1.18)
        }
      }
    c.globalCompositeOperation = 'lighter'
    for (let n = 0; n < (eco ? 400 : 920); n++) {
      const [u, v, a, b] = dust[n]
      const d = 2.4 + a * 32,
        q = f / d
      const X = mid + (u - 0.5) * w
      const y = horizon + q * (eye - 0.02) + 0.45 * sin(t + n)
      if (y < h) {
        c.fillStyle = rgba(n % 3 ? ice : gold, 0.05 + 0.23 * b)
        c.fillRect(X, y, 0.5 + q * v * 0.16, 0.55 + b * 0.5)
      }
    }
    for (const k of districts) {
      const o = point(k.x, 0, k.z)
      if (o.d > 1) {
        glow(c, o.x, o.y, o.p * 2.74, o.p * 1.6, k.color, 0.33)
        for (let n = 0; n < 9; n++) {
          const r = 0.31 + 0.2 * ((n + phase) % 9)
          c.strokeStyle = rgba(k.color, 0.48 * (1 - r / 2.16))
          c.lineWidth = n % 3 ? 0.73 : 1.4
          c.beginPath()
          c.ellipse(o.x, o.y, o.p * r, o.p * r * min(0.7, eye / o.d), 0, 0, TAU)
          c.stroke()
        }
      }
    }
    c.globalCompositeOperation = 'source-over'

    function facade(side, x, z, X, Z, bottom, top, id, color, accent, detail) {
      const face = span(x, z, X, Z)
      if (!face) return
      const { x: a, X: b, p, q, u, v } = face
      const aw = abs(a - b)
      if (aw < 0.32) return
      const ta = horizon + (eye - top) * p,
        tb = horizon + (eye - top) * q
      const ba = horizon + (eye - bottom) * p,
        bb = horizon + (eye - bottom) * q
      if (min(ta, tb) > h || max(ba, bb) < 0) return
      const lit = side === 0 || side === 3
      const distance = f / max(p, q),
        mist = clamp((distance - 7) / 38)
      const shade = !detail
        ? distance > 28
          ? lit
            ? '#214278'
            : '#183663'
          : lit
            ? '#112650'
            : '#0c1837'
        : gradient(
            c,
            0,
            min(ta, tb),
            0,
            max(ba, bb),
            lit
              ? ['#142957', '#0c1a3d', '#101d3d', '#162341']
              : ['#0e1941', '#050a22', '#080d25', '#060b20'],
          )
      c.beginPath()
      c.moveTo(a, ta)
      c.lineTo(b, tb)
      c.lineTo(b, bb)
      c.lineTo(a, ba)
      c.closePath()
      c.fillStyle = shade
      c.fill()
      if (detail && mist > 0.01) {
        c.fillStyle = rgba('58,105,168', mist * 0.67)
        c.fill()
      }
      c.strokeStyle = rgba(color, 0.34)
      c.lineWidth = 0.7
      c.stroke()

      const width = hypot(X - x, Z - z)
      function pos(frac) {
        const s0 = (frac - u) / (v - u)
        const k = (s0 * p) / (q + (p - q) * s0)
        return [a + (b - a) * k, p + (q - p) * k]
      }
      // Horizontal setbacks outline the glass, and the taller fins carry
      // a level meter whose active floor follows the remembered note.
      const rows = min(detail ? 32 : 9, max(1, floor((top - bottom) / 0.48)))
      const cols = min(detail ? 14 : 5, max(2, floor(width / 0.46)))
      const step = (top - bottom) / rows
      if (aw > 5)
        for (let row = 0; row <= rows; row++) {
          const y = eye - bottom - row * step,
            ya = horizon + y * p,
            yb = horizon + y * q
          if (min(ya, yb) > h || max(ya, yb) < 0) continue
          if (!detail && row % 3) continue
          const bright = (row + id) % 7 === 0
          stroke(
            c,
            a,
            ya,
            b,
            yb,
            rgba(bright ? color : ice, bright ? 0.61 : 0.13),
            bright ? 1.13 : 0.56,
          )
        }
      if (aw > 4)
        for (let col = 0; col < cols; col++) {
          const cut = (col + 0.5) / cols
          if (cut < u || cut > v) continue
          const [xx, magnify] = pos(cut)
          const spacing = min(aw, abs(pos((col + 0.76) / cols)[0] - xx) * 3.8)
          const dy = step * magnify
          const brightness = 0.3 + 0.35 * sin(id + col * 0.93 + phase * 0.31) + 0.23 * pulse
          const rib = (id + col) % 4 === 0
          const y0 = horizon + (eye - bottom) * magnify,
            y1 = horizon + (eye - top) * magnify
          if (rib || detail) {
            c.fillStyle = rgba(rib ? accent : color, rib ? 0.3 : 0.123)
            c.fillRect(xx - spacing * 0.39, y1, min(2, spacing * 0.14), y0 - y1)
            if (rib) {
              c.fillStyle = rgba(accent, 0.23)
              c.fillRect(
                xx - spacing * 0.41,
                y1,
                max(1, spacing * 0.12),
                (y0 - y1) * clamp(brightness),
              )
            }
          }
          for (let row = 0; row < rows; row++) {
            const y = y0 - (row + 0.74) * dy
            if (y > h || y + dy < 0) continue
            const n = (id * 227 + side * 853 + col * 167 + row * 43) % 4900
            const [a0, b0, u0] = dust[n]
            if (a0 < 0.31 || (!detail && row % 2 === 0)) continue
            const bright = b0 > 0.8
            const lamp = bright ? white : rib ? color : b0 > 0.52 ? accent : ice
            const alpha = (0.19 + 0.66 * u0) * luminous * (1 - 0.32 * j.shadow) * (lit ? 1 : 0.78)
            const length = max(1, spacing * (0.51 + 0.23 * b0))
            c.fillStyle = rgba(lamp, alpha)
            c.fillRect(xx - length * 0.5, y, length, max(0.85, dy * (detail ? 0.19 : 0.18)))
            if (bright && detail && spacing > 10) {
              c.fillStyle = rgba(lamp, 0.18)
              c.fillRect(xx - length * 0.5, y + dy * 0.25, length, dy * 0.17)
            }
          }
        }
      if (detail && aw > 28 && min(p, q) > 5 && top - bottom > 3.4) {
        // A section of the melody drawn in light across the facade.
        c.save()
        c.globalCompositeOperation = 'lighter'
        for (let band = 0; band < 4; band++) {
          const frac = band * 0.24,
            count = min(64, Math.ceil(aw * 0.5))
          c.beginPath()
          for (let k = 0; k <= count; k++) {
            const t0 = u + ((v - u) * k) / count
            const [xx, scale] = pos(t0)
            const freq = 1.42 + memories[id % 16].x + 0.04 * j.pair[1]
            const wave = sin(t0 * TAU * freq + id + frac + phase * 0.43) * cos(t0 * 2.9 + frac)
            const high = bottom + (top - bottom) * (0.43 + wave * 0.16 + frac * 0.06)
            c.lineTo(xx, horizon + (eye - high) * scale)
          }
          c.strokeStyle = rgba(accent, band === 0 ? 0.84 : 0.4)
          c.lineWidth = 0.8
          c.stroke()
          if (band === 0) {
            c.strokeStyle = rgba(accent, 0.153)
            c.lineWidth = 4
            c.stroke()
          }
        }
        c.restore()
      }
      for (const y of detail ? [top, top - 0.086, bottom + 0.051] : [top])
        stroke(c, a, horizon + (eye - y) * p, b, horizon + (eye - y) * q, rgba(accent, 0.49), 0.9)
      if (!detail) return
      if (u === 0) stroke(c, a, ta, a, ba, rgba(color, 0.69), 1.22)
      if (v === 1) stroke(c, b, tb, b, bb, rgba(color, 0.69), 1.22)
    }

    function tower(x, z, r, bottom, top, id, color, accent, detail) {
      if (g.x < x - r) facade(0, x - r, z - r, x - r, z + r, bottom, top, id, color, accent, detail)
      if (g.x > x + r) facade(1, x + r, z + r, x + r, z - r, bottom, top, id, color, accent, detail)
      if (g.z < z - r) facade(2, x + r, z - r, x - r, z - r, bottom, top, id, color, accent, detail)
      if (g.z > z + r) facade(3, x - r, z + r, x + r, z + r, bottom, top, id, color, accent, detail)
      if (top < eye) {
        const vertices = [
          [x - r, z - r],
          [x + r, z - r],
          [x + r, z + r],
          [x - r, z + r],
        ]
        const roof = vertices.map(([a, b]) => point(a, top, b))
        if (roof.every((o) => o.d > 0.2)) {
          c.fillStyle = '#23335a'
          c.beginPath()
          roof.forEach((o) => c.lineTo(o.x, o.y))
          c.closePath()
          c.fill()
          c.strokeStyle = rgba(accent, 0.76)
          c.stroke()
        }
      }
    }
    const queue = []
    function schedule(x, z, r, render) {
      const d = depth(x, z)
      if (d + r < 0.2 || abs(view(x, z)) > d * limit + r * (1 + limit)) return
      queue.push({ d, render })
    }
    function reflection(o, color, size, intensity) {
      if (o.d < 0.5 || o.y > h || o.d > 27) return
      c.save()
      c.globalCompositeOperation = 'lighter'
      const dy = h - o.y
      glow(c, o.x, o.y + dy * 0.12, size * 1.13, dy * 0.91, color, intensity * 0.42)
      for (let n = 0; n < (eco ? 31 : 72); n++) {
        const [u, v, r, b] = dust[n + 3000]
        const x = o.x + (u - 0.5) * size * (0.5 + v)
        const len = 1 + b * size * 0.13
        c.fillStyle = rgba(n % 3 ? color : white, intensity * (1 - v) * (0.087 + 0.21 * r))
        c.fillRect(x, o.y + dy * (v * v), len, 0.69 + v)
      }
      c.restore()
    }
    // The outer belt closes the view from the edge of the playable streets.
    for (let side = 0; side < 4; side++)
      for (let k = -3; k <= 3; k++) {
        const id = 64 + side * 14 + k
        const [u, v, a, b] = dust[id]
        const x = side % 2 ? (side === 1 ? 1 : -1) * (29 + 2 * b) : k * 8.3 + sin(k) * 0.8
        const z = side % 2 ? k * 8.3 + sin(k) * 0.8 : (side === 0 ? -1 : 1) * (29 + 2 * b)
        schedule(x, z, 3.5, () => {
          const high = 6 + u * 13,
            shade = a > 0.48 ? ice : '128,136,254'
          const col = v > 0.67 ? gold : shade
          tower(x, z, 2.86, 0, high, id, shade, col, false)

          const o = point(x, high + 2, z)
          line3(x, high, z, x, high + 5 * a, z, rgba(col, 0.88), 1)
          if (o.d > 0) gleam(col, o.x, o.y, 13, 0.59, true)
        })
      }

    for (const lot of lots) {
      const { x, z, n } = lot,
        item = memories[n]
      const sector = x < 0 ? (z > 0 ? 0 : 1) : z < 0 ? 2 : 3
      const accent = districts[sector].color
      const color = (n + j.pair[0]) % 3 ? ice : gold
      const note = item.x * 0.75 + item.y * 0.25
      const high = (7.3 + note * 9.5) * clamp(j.transpose, 0.82, 1.18)
      const garden = z === 18 && abs(x) === 6
      const towerX = x + Math.sign(x) * 0.77
      const height = garden ? 4.4 : high * (abs(x) === 6 && z === 6 ? 0.655 : 1)
      schedule(x, z, half * 1.55, () => {
        const detail = depth(x, z) < (eco ? 21 : 27)
        const o = point(x, 0, z)
        reflection(o, accent, o.p * 5, 0.7)
        tower(x, z, half, 0, garden ? 0.94 : 2.7, n, color, accent, detail)
        const base = garden ? 0.94 : 2.7
        const r = garden ? 1.52 : 2.17
        tower(towerX, z, r, base, height, n, color, accent, detail)
        for (let layer = 0; layer < (detail ? 3 : 1); layer++) {
          const size = (0.68 - layer * 0.2) * r
          const y = height + layer * 0.83
          tower(towerX, z, size, y, y + (detail ? 0.83 : 1.8), n, accent, gold, false)
        }
        const tip = height + 3.2 + item.y * 2.23
        line3(towerX, height, z, towerX, tip, z, rgba(gold, 0.99), 1.25)
        const beacon = point(towerX, tip, z)
        if (beacon.d > 0.3)
          gleam(gold, beacon.x, beacon.y, min(42, beacon.p * 0.42 + 6), 0.87, true)
        // Travelling spectrum bars on the four main roofs.
        if (garden) {
          // The two low entrance blocks are instrument gardens. Their
          // uprights form the envelope of the last two remembered notes.
          const side = Math.sign(x)
          c.save()
          c.globalCompositeOperation = 'lighter'
          for (let k = 0; k < (eco ? 22 : 36); k++) {
            const [u, v, b, q] = dust[76 + k]
            const az = z + 2.6 - u * 5.54
            const ax = x - side * (1.5 + 0.94 * v)
            const rise = 0.33 + 1.51 * (0.51 + 0.49 * sin(TAU * u + phase * 0.43 + side)) * q
            const o = point(ax, 0.94 + rise, az)
            if (o.d < 1 || o.x < 0 || o.x > w || o.y > h) continue
            const col = k % 3 === 0 ? accent : gold
            line3(ax, 0.97, az, ax, 0.94 + rise, az, rgba(col, 0.68), 1.12)
            gleam(col, o.x, o.y, 8 + 12 * q, 0.77, true)
            const r = point(ax, 0.97, az)
            glow(c, o.x, r.y, 12, 61, col, 0.12)
          }
          c.restore()
        }
        if (!garden && detail) {
          for (let k = -4; k <= 4; k++) {
            const u = k * 0.39
            const H = height + 1.32 + 0.65 * cos(k * 0.69 + phase * 0.51 + n) + 0.46 * pulse
            line3(
              towerX + u,
              height,
              z,
              towerX + u,
              H,
              z,
              rgba(accent, 0.91),
              max(1, min(5, o.p * 0.048)),
            )
          }
        }
      })
    }
    // Elevated tram. Each support and each luminous car shares the same
    // camera and painter order as the nearby architecture.
    for (let n = -5; n <= 5; n++) {
      const x = n * 6
      schedule(x, 0, 3.2, () => {
        for (const y of [4.42, 4.55, 4.81, 4.88])
          line3(
            x - 3,
            y,
            0,
            x + 3,
            y,
            0,
            rgba(y === 4.88 ? gold : ice, 0.76),
            y === 4.81 ? 2 : 0.96,
          )
        for (let i = 0; i < 8; i++) {
          const start = x - 3 + i * 0.75
          line3(start, 4.51, 0, start + 0.37, 4.82, 0, '#8bcfff85', 0.9)
          line3(start + 0.37, 4.82, 0, start + 0.75, 4.51, 0, '#8bcfff85', 0.9)
        }
        if (n % 2) {
          for (const a of [-1, 1]) {
            line3(x + a * 0.14, 0, 0, x + a * 0.14, 4.42, 0, '#71c3ffd6', 1.6)
            line3(x, 3.13, 0, x + a * 1.73, 4.47, 0, '#8eb3f7bd', 1.8)
          }
        }
      })
    }
    const train = ((t * (2.9 + j.speed * 0.03) + 34) % 75) - 32
    for (let k = 0; k < 7; k++) {
      const x = train - k * 1.93
      schedule(x, 0, 1.1, () => {
        const o = point(x, 5.17, 0)
        if (o.d < 0.35) return
        line3(x - 0.89, 5.21, 0, x + 0.89, 5.21, 0, '#0f1a39', o.p * 0.54)
        for (const y of [4.94, 5.49]) line3(x - 0.89, y, 0, x + 0.89, y, 0, '#ffbe73', 1.4)
        for (let n = -3; n <= 3; n++)
          line3(
            x + n * 0.227 - 0.083,
            5.24,
            0,
            x + n * 0.227 + 0.083,
            5.24,
            0,
            rgba(n % 3 ? gold : white, 0.94),
            o.p * 0.184,
          )
        glow(c, o.x, o.y, o.p * 1.2, o.p * 0.52, gold, 0.34)
        if (!k) gleam(white, o.x + o.p * 0.87, o.y, o.p * 0.65, 0.89, true)
      })
    }

    for (let id = 0; id < 4; id++) {
      const { x, z, color } = districts[id]
      schedule(x, z, 1.9, () => {
        const o = point(x, id === 0 ? 3.27 : 3.94, z)
        if (o.d < 1.1) return
        const r = o.p * (1.27 + 0.13 * j.light),
          power = clamp((o.d - 1.1) / 2.3) * clamp((25 - o.d) / 16)
        reflection(point(x, 0, z), color, r, 1)
        c.save()
        c.globalCompositeOperation = 'lighter'
        c.globalAlpha = power
        glow(c, o.x, o.y, r * 2.44, r * 2.4, color, 0.22)
        glow(c, o.x, o.y + r * 0.62, r * 0.15, r * 2.2, color, 0.38)
        const center = point(x, 0, z)
        stroke(c, o.x, o.y, center.x, center.y, rgba(color, 0.45), 0.74)
        const bands = eco ? 12 : 21
        for (let k = 0; k < bands; k++) {
          const v = k / bands,
            b = TAU * v
          c.beginPath()
          for (let n = 0; n <= 90; n++) {
            const a = (TAU * n) / 90
            const wave = sin(a * (id + 2) + b + phase * 0.31)
            const radius = r * (0.73 + 0.183 * wave + 0.047 * sin(phase + b))
            const X = cos(a + b * 0.1) * radius
            const Y =
              sin(a + b * 0.1) * radius * (0.55 + 0.41 * cos(b)) +
              0.24 * r * cos((4 + id) * a + t + b)
            const tiltAngle = 0.45 * sin(t * 0.33 + b * 0.17 + id)
            c.lineTo(
              o.x + X * cos(tiltAngle) - Y * sin(tiltAngle),
              o.y + Y * cos(tiltAngle) + X * sin(tiltAngle),
            )
          }
          c.strokeStyle = rgba(k % 6 === 0 ? white : color, 0.33 + 0.11 * sin(b + phase))
          c.lineWidth = 0.84
          c.stroke()
        }
        gleam(color, o.x, o.y, r * 0.47, 0.89, true)
        glow(c, o.x, o.y, r * 1.64, r * 0.031, white, 0.64)
        c.restore()
      })
    }
    // Amber waylights on the promenade edges, with reflected light
    // pooling on the paving below the fixture.
    for (let k = -21; k <= 21; k += 6)
      for (const side of [-1, 1])
        for (let road = -1; road <= 1; road++) {
          const x = road === 0 ? side * 2.15 : k
          const az = road === 0 ? k : (road < 0 ? -12 : 12) + side * 2.15
          schedule(x, az, 0.28, () => {
            const base = point(x, 0, az),
              tip = point(x, 0.81, az)
            if (base.d < 0.61 || tip.y > h) return
            const r = clamp(tip.p * 0.079, 1, 22)
            const col = road ? districts[road < 0 ? 3 : 0].color : az > 0 ? gold : ice
            c.fillStyle = '#071029'
            c.fillRect(tip.x - r, tip.y, r * 2, base.y - tip.y)
            c.fillStyle = rgba(col, 0.93)
            c.fillRect(tip.x - r, tip.y, r * 2, r * 1.23)
            c.globalCompositeOperation = 'lighter'
            stroke(c, tip.x, tip.y, base.x, base.y, rgba(col, 0.89), 1.33)
            glow(c, base.x, base.y, r * 7, r * 2.9, col, 0.29)
            glow(c, base.x, base.y + r * 3, r * 1.59, r * 10, col, 0.41)
            gleam(col, tip.x, tip.y, 4.7 * r, 0.77, true)
            c.globalCompositeOperation = 'source-over'
          })
        }
    queue.sort((a, b) => b.d - a.d).forEach((o) => o.render())
    // A localized veil of light around each active source gathers near
    // the ground. Its height and falloff follow the listener's approach.
    c.globalCompositeOperation = 'lighter'
    for (let id = 0; id < 4; id++) {
      const src = districts[id]
      const o = point(src.x, 0.12, src.z)
      if (o.d < 3 || o.d > 18 || o.x < 0 || o.x > w) continue
      const a = clamp(1 - abs(view(src.x, src.z)) / 3)
      glow(c, o.x, o.y, o.p * 2.14, o.p * 0.72, src.color, 0.28 * a)
      glow(c, o.x, o.y, o.p * 0.93, o.p * 0.14, src.color, 0.46 * a)
      if (a > 0.03)
        for (let k = 0; k < 86; k++) {
          const [u, v, q] = dust[k + 140]
          c.fillStyle = rgba(src.color, a * (1 - v) * q * 0.62)
          c.fillRect(o.x + (u - 0.5) * o.p * 1.73, o.y + v * o.p * 1.7, q * o.p * 0.129, 0.88)
        }
    }
    c.globalCompositeOperation = 'source-over'
    // At the central intersection, glass signposts indicate which way
    // to turn. Rotate the compass ribbon along with the listener.
    const nearCenter = clamp((6.3 - hypot(g.x, g.z)) / 3.1)
    if (nearCenter > 0.01) {
      c.save()
      const fs = clamp(w * 0.011, 11, 14)
      const tagY = h * 0.69
      c.font = '500 ' + fs + 'px Text, sans-serif'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.globalAlpha = nearCenter
      const north = Math.round(g.yaw / (PI / 2))
      for (const index of [-1, 0, 1]) {
        const district = districts[[3, 2, 0, 1][(((north + index) % 4) + 4) % 4]]
        const X = mid + index * min(w * 0.294, 190)
        const name = (index === -1 ? '‹  ' : '') + district.name + (index === 1 ? '  ›' : '')
        c.lineWidth = 4
        c.strokeStyle = '#03081bd1'
        c.strokeText(name, X, tagY)
        c.fillStyle = index ? '#e4ecff' : rgba(district.color, 1)
        c.fillText(name, X, tagY)
      }
      c.restore()
    }
    c.globalCompositeOperation = 'lighter'
    for (let k = 0; k < (eco ? 245 : 460) * (1 + j.scatter * 0.68); k++) {
      const [u, v, q, b] = dust[3700 + k]
      const o = point((u - 0.5) * 49, 0.39 + 8 * q + 0.3 * sin(t * 0.51 + b * TAU), (v - 0.5) * 49)
      if (o.d < 1 || o.x < 0 || o.x > w || o.y > h || o.y < 0) continue
      const size = min(2.5, o.p * 0.026 + 0.45)
      c.fillStyle = rgba(k % 4 ? gold : ice, 0.43 + 0.33 * sin(phase * 0.45 + k))
      c.fillRect(o.x, o.y, size, size)
      if (b > 0.74) glow(c, o.x, o.y, size * 6, size * 6, gold, 0.48)
    }
    c.globalCompositeOperation = 'source-over'
    c.fillStyle = gradient(c, 0, 0, 0, h, [
      '#020419e8',
      '#02031395',
      '#02021a50',
      '#02091a00',
      '#01041505',
      '#03061671',
      '#020416de',
    ])
    c.fillRect(0, 0, w, h)
  }
  return { create, tick, draw }
})()
