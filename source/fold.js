// A single 30-degree fragment of refracting glass is reflected around six
// mirror axes. The full rosette is rendered from one small, animated canvas.
;(() => {
  const tile = document.createElement('canvas')
  const b = tile.getContext('2d')
  const step = TAU / 12
  const pink = '255,52,151',
    fire = '255,120,67',
    ice = '71,178,255'
  const point = (radius, angle) => [radius * cos(angle * step), radius * sin(angle * step)]
  const mix = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]

  function facet(a, c, d, color, power) {
    b.globalAlpha = power
    b.beginPath()
    b.moveTo(...a)
    b.lineTo(...c)
    b.lineTo(...d)
    b.closePath()
    b.fillStyle = gradient(b, ...a, ...d, [
      'rgba(' + color + ',0)',
      'rgba(' + color + ',.2)',
      'rgb(' + color + ')',
    ])
    b.fill()
    b.globalAlpha = power * 1.75
    b.strokeStyle = 'rgb(' + color + ')'
    b.lineWidth = 0.0016
    b.stroke()
  }

  function prism(size, m, t, eco) {
    if (tile.width !== size) {
      tile.width = size
      tile.height = Math.ceil(size * 0.525)
    }
    b.save()
    b.clearRect(0, 0, tile.width, tile.height)
    b.scale(size, size)
    b.globalCompositeOperation = 'lighter'
    const openness = (m.delay - 0.09) / 0.46
    const pitch = clamp(Math.log2(m.hz / 110) * 0.5)
    const spin = t * 0.55 + openness * 5.4
    const flutter = t * 0.43 + pitch * 5
    const tip = point(0.846 + 0.097 * sin(spin), 0)
    const peak = point(0.7 + 0.145 * cos(spin), 1)
    const ridge = point(0.46 + 0.15 * cos(flutter), 0.47 + 0.25 * sin(spin))
    const foot = point(0.24 + 0.08 * sin(flutter), 0.09)
    const heel = point(0.33 + 0.09 * cos(spin), 1)
    const gem = point(0.72 + 0.13 * sin(flutter), 0.44 + 0.27 * cos(spin))
    glow(b, ...foot, 0.39, 0.33, pink, 0.46)
    glow(b, ...ridge, 0.34, 0.24, ice, 0.33)
    glow(b, ...peak, 0.19, 0.23, pink, 0.31)
    glow(b, ...tip, 0.23, 0.16, fire, 0.32)
    facet(foot, tip, ridge, pink, 0.46)
    facet(tip, gem, ridge, ice, 0.23)
    facet(heel, ridge, peak, ice, 0.36)
    facet(peak, ridge, gem, pink, 0.39)
    facet(heel, ridge, foot, fire, 0.22)
    facet(foot, ridge, gem, ice, 0.12)

    // Project two folded fans through each other. Adjacent creases converge
    // and diverge with pitch, forming fine, luminous interference fringes.
    const n = eco ? 30 : 55
    for (let k = 0; k < 3; k++) {
      const warm = k === 0
      const from = [tip, peak, gem][k]
      const to = [foot, heel, tip][k]
      const corner = [gem, ridge, peak][k]
      const root = [heel, foot, ridge][k]
      const shade = warm ? '#ff9259' : k === 1 ? '#7bdeff' : '#f076ff'
      b.strokeStyle = gradient(b, ...from, ...root, [
        shade,
        '#fff3ce',
        warm ? '#f83286' : '#7764f9',
        shade,
      ])
      for (let i = 0; i <= n; i++) {
        const v = i / n
        const u = 0.5 - 0.5 * cos(v * Math.PI)
        const a = mix(from, corner, u)
        const c = mix(root, to, u)
        const wobble = sin(v * TAU * (1 + pitch) + spin + k)
        const d = mix(mix(from, to, u), ridge, 0.56 + 0.38 * wobble)
        const z = mix(mix(corner, root, u), d, 0.43 + 0.31 * sin(v * 5 + flutter + k))
        b.globalAlpha = (eco ? 0.28 : 0.165) * (0.65 + 0.34 * cos(v * 14 + k + spin))
        b.lineWidth = (i % 10 === 0 ? 1.42 : 0.82) / size
        b.beginPath()
        b.moveTo(...a)
        b.lineTo(...d)
        b.lineTo(...z)
        b.lineTo(...c)
        b.stroke()
      }
    }

    // One direct pluck and four progressively fainter reflections. Their
    // ages wrap around the 1.6 s phrase, including echoes of the last note.
    b.strokeStyle = '#ffcae8'
    for (let i = 0; i < 5; i++) {
      const age = (m.phase + 2 - (i * m.delay) / 1.6) % 1
      const r = 0.05 + 0.94 * age
      b.globalAlpha = 0.62 * 0.76 ** i * sin(Math.PI * age)
      b.lineWidth = 0.0028
      b.beginPath()
      b.arc(0, 0, r, 0, step)
      b.stroke()
    }
    // A smaller, counter-folding crown surrounds the central aperture.
    const len = 0.29 + 0.09 * sin(spin * 1.17)
    const a = point(len, 0),
      c = point(0.48 - len * 0.5, 1)
    for (let j = 0; j < 24; j++) {
      const u = j / 23
      const peak = point(0.063 + 0.17 * u, 0.47 + 0.37 * sin(u * 3.3 + flutter))
      const l = point(0.056 + u * 0.07, 0),
        r = point(0.135 - u * 0.08, 1)
      b.globalAlpha = 0.24
      b.lineWidth = 0.00157
      b.strokeStyle = j % 4 === 0 ? '#f5e9ff' : '#ef5c8f'
      b.beginPath()
      b.moveTo(...l)
      b.lineTo(...mix(a, c, u * u * 0.48))
      b.lineTo(...peak)
      b.lineTo(...mix(c, a, (1 - u) ** 2 * 0.35))
      b.lineTo(...r)
      b.stroke()
    }
    for (const [p, col] of [
      [ridge, ice],
      [gem, pink],
      [a, fire],
      [c, ice],
      [tip, fire],
      [peak, pink],
    ]) {
      b.globalAlpha = 1
      glow(b, ...p, 0.075, 0.078, col, 0.65)
      glow(b, ...p, 0.025, 0.023, col, 0.9)
      glow(b, ...p, 0.058, 0.0035, '255,223,167', 0.77)
      disc(b, ...p, 0.0038, '#fff6ea')
    }
    for (let i = 0; i < (eco ? 190 : 340); i++) {
      const [u, v, f, g] = dust[i]
      const r = 0.09 + 0.89 * ((u + t * 0.044 * f) % 1)
      const [x, y] = point(r, v + 0.039 * sin(i + t * 0.52))
      const edge = 0.00085 + 0.0038 * g ** 5
      b.globalAlpha = (0.67 + 0.3 * sin(t + i)) * sin(Math.PI * r)
      b.fillStyle = f > 0.5 ? '#fff4ba' : '#b0efff'
      b.fillRect(x, y, edge, edge)
    }
    // Mask once, after drawing. Clipping every hairline costs more on mobile.
    b.globalCompositeOperation = 'destination-out'
    b.globalAlpha = 1
    b.fillStyle = '#000'
    b.beginPath()
    b.moveTo(0, 0)
    b.lineTo(1, Math.tan(step))
    b.lineTo(1, 1)
    b.lineTo(0, 1)
    b.fill()
    b.restore()
  }

  // The two halves slide clear to reveal the vanishing point of a corridor
  // built from mirrored octagons. Its moving light strikes one facet per tap.
  function corridor(c, cx, cy, a, b, s, t, eco) {
    const r = s.refraction
    const colors = [ice, '24,255,210', '170,122,255', pink, fire, '253,212,100', '213,52,255', ice]
    const dx = (s.x - 0.5) * a * 0.46,
      dy = (s.y - 0.5) * b * 0.52
    const screen = (z, u, v) => {
      const turn = (1 - z) * (0.31 * sin(t * 0.5) + 0.55 * (s.x - 0.5))
      return [
        cx + dx * (1 - z) + a * z * (cos(turn) * u - sin(turn) * v),
        cy + dy * (1 - z) + b * z * (sin(turn) * u + cos(turn) * v),
      ]
    }
    const corners = [
      [-1, -0.5],
      [-0.52, -1],
      [0.52, -1],
      [1, -0.5],
      [1, 0.5],
      [0.52, 1],
      [-0.52, 1],
      [-1, 0.5],
    ]
    function path(points) {
      c.beginPath()
      for (const [x, y] of points) c.lineTo(x, y)
      c.closePath()
    }
    c.save()
    c.globalAlpha = r.open
    c.globalCompositeOperation = 'source-over'
    path(corners.map((p) => screen(1, ...p)))
    c.fillStyle = '#07031d'
    c.fill()
    c.clip()
    c.globalCompositeOperation = 'lighter'
    const center = screen(0, 0, 0)
    glow(c, ...center, a, b, '50,25,224', 0.37)
    const count = eco ? 10 : 17
    let last = corners.map(() => center)
    for (let j = 0; j <= count; j++) {
      const u = (j + ((r.clock * 0.9) % 1)) / count
      const z = u ** 1.65
      const ring = corners.map((p) => screen(z, ...p))
      for (let k = 0; k < 8; k++) {
        const l = (k + 1) % 8
        const ink = colors[k]
        const v = 0.5 + 0.5 * cos(j * 2.5 + k * 1.8 + t)
        c.globalAlpha = r.open * (0.04 + 0.22 * v)
        c.fillStyle = 'rgb(' + ink + ')'
        path([ring[k], last[k], last[l]])
        c.fill()
        c.globalAlpha = r.open * (0.07 + 0.35 * u)
        c.strokeStyle = 'rgb(' + ink + ')'
        c.lineWidth = 0.9
        c.stroke()
        stroke(c, ...ring[k], ...ring[l], 'rgb(' + ink + ')', j % 4 === 1 ? 1.33 : 0.7)
      }
      last = ring
    }
    for (let k = 0; k < 8; k++) {
      const n = eco ? 8 : 19
      for (let j = 0; j < n; j++) {
        const u = j / n
        const a0 = mix(corners[k], corners[(k + 1) % 8], u)
        const a1 = mix(corners[k], corners[(k + 1) % 8], clamp(u + 0.28 * sin(t * 0.45 + k)))
        c.globalAlpha = r.open * (0.2 + 0.12 * cos(j * 0.5 + t + k))
        c.strokeStyle = 'rgb(' + colors[k] + ')'
        c.lineWidth = j === 0 ? 1.55 : 0.65
        c.beginPath()
        for (let m = 0; m <= 20; m++) c.lineTo(...screen(m / 20, ...mix(a0, a1, 1 - m / 20)))
        c.stroke()
      }
    }
    c.restore()
    // Pitch chooses the height of each impact. The beam ricochets between
    // successive impact points, leaving several diminishing virtual images.
    const hit = (i) => [
      cx + (i % 2 ? 1 : -1) * a * 0.92,
      cy + b * ((s.y - 0.5) * 0.65 + 0.34 * sin(i * 1.5)),
    ]
    const left = hit(r.step),
      right = hit(r.step + 1),
      sweep = r.phase
    c.save()
    c.globalCompositeOperation = 'lighter'
    c.globalAlpha = r.open
    for (let j = 0; j < 5; j++) {
      const p = hit(r.step - j)
      const q = hit(r.step - j + 1)
      const col = (r.step - j) % 2 ? ice : pink
      c.globalAlpha = r.open * 0.56 ** j
      const g = gradient(c, ...p, ...q, ['#fff0b9', 'rgba(' + col + ',.85)', '#ffe8ff'])
      for (let v = -4; v < 5; v++) {
        c.beginPath()
        c.moveTo(...p)
        c.quadraticCurveTo(cx, (p[1] + q[1]) / 2 + v * b * 0.031 * sin(t * 2 + j), ...q)
        c.strokeStyle = g
        c.lineWidth = v === 0 ? 1.7 : 0.53
        c.stroke()
      }
      const power = exp(-r.phase * 3.8)
      glow(c, ...p, a * 0.54, b * 0.56, col, 0.36 + power * 0.62)
      glow(c, ...p, 12, b * 0.93, col, 0.32 + power * 0.66)
      disc(c, ...p, 3.4, '#fff9d0')
      disc(c, ...p, 5 + r.phase * b * 0.27, 'rgba(' + col + ',' + (1 - r.phase) + ')', 1)
    }
    const at = mix(left, right, sweep)
    c.globalAlpha = r.open
    for (let j = 0; j < 100; j++) {
      const [u, v, f] = dust[j]
      const p = mix(left, right, sweep - u * 0.13)
      c.fillStyle = f > 0.56 ? '#90fbff' : '#ffc18b'
      c.fillRect(p[0], p[1] + (v - 0.5) * u * 28, 1.5, 1.5)
    }
    beacon(c, ...at, clamp(a * 0.027, 4, 10), t, true)
    c.restore()
  }

  window.drawFold = function drawFold(ctx, w, h, s, m, t, dt, eco = false) {
    const x = w * (0.08 + 0.84 * s.x),
      y = h * (0.37 + 0.34 * s.y)
    const cx = 0.5 * w,
      cy = 0.53 * h
    const rx = Math.min(0.464 * w, h * 0.77),
      ry = Math.min(0.269 * h, w * 0.58)
    const size = Math.round(clamp(rx * ctx.getTransform().a * 1.13, 300, eco ? 468 : 730))
    prism(size, m, t, eco)
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    glow(ctx, cx, cy, w * 0.67, h * 0.35, '137,31,163', 0.28)
    glow(ctx, cx, cy, w * 0.65, h * 0.17, fire, 0.12)
    const r = s.refraction,
      depth = r?.open || 0
    const open = depth ** 2 * (3 - 2 * depth)
    const half = open * rx * 0.61
    const turn = 0.155 * sin(t * 0.32) + (s.x - 0.5) * 1.04
    if (half > 1) corridor(ctx, cx, cy, half, ry * 0.86, s, t, eco)
    for (const sign of half > 1 ? [-1, 1] : [0]) {
      ctx.save()
      if (sign) {
        ctx.beginPath()
        ctx.rect(cx + sign * half, 0, w * sign, h)
        ctx.clip()
      }
      ctx.translate(cx + sign * half, cy)
      ctx.scale(rx * (1 - 0.42 * open), ry)
      ctx.rotate(turn + sign * open * 0.34)
      for (let i = 0; i < 6; i++) {
        ctx.drawImage(tile, 0, 0, 1, tile.height / size)
        ctx.scale(1, -1)
        ctx.drawImage(tile, 0, 0, 1, tile.height / size)
        ctx.scale(1, -1)
        ctx.rotate(2 * step)
      }
      ctx.restore()
    }
    if (half > 1)
      for (const sign of [-1, 1]) {
        const u = cx + sign * half
        const ink = sign < 0 ? pink : ice
        glow(ctx, u, cy, rx * 0.135, ry * 0.95, ink, 0.49 * open)
        const g = gradient(ctx, u, cy - ry, u, cy + ry, ['#ffe9ff00', '#fff2db', '#fff4e700'])
        stroke(ctx, u, cy - ry, u, cy + ry, g, 1.55)
      }
    // Mirror the cursor itself around all six axes of the window.
    const u = (x - cx) / rx,
      v = (y - cy) / ry
    const angle = Math.atan2(v, u) - turn
    const radius = Math.hypot(u, v)
    for (let i = 0; i < 12; i++) {
      const a = turn + 2 * step * (i >> 1) + (i % 2 ? -angle : angle)
      const px = cx + rx * radius * cos(a),
        py = cy + ry * radius * sin(a)
      const fade = clamp((0.273 - Math.abs(py - cy) / h) * 12) * clamp(radius * 2.3)
      if (i === 0 || fade <= 0) continue
      ctx.globalAlpha = fade * (1 - open)
      glow(ctx, px, py, 30, 29, i % 2 ? pink : ice, 0.62)
      glow(ctx, px, py, 12, 12, i % 2 ? fire : ice, 0.7)
      disc(ctx, px, py, 2.3, '#fffbea')
      disc(ctx, px, py, 6, '#fff8e796', 0.8)
    }
    ctx.globalAlpha = 1 - open
    glow(ctx, cx, cy, rx * 0.13, ry * 0.16, fire, 0.52 + 0.44 * exp(-14 * m.phase))
    glow(ctx, cx, cy, rx * 0.31, ry * 0.01, '255,201,157', 0.78)
    const marker = clamp(w * 0.009, 8, 16)
    ctx.globalAlpha = 1
    if (r?.charge > 0 && !r.inside) {
      ctx.beginPath()
      ctx.arc(x, y, marker * 2.6, -Math.PI / 2, TAU * r.charge - Math.PI / 2)
      ctx.lineWidth = 2
      ctx.strokeStyle = '#fff6ac'
      ctx.stroke()
    }
    ctx.globalCompositeOperation = 'source-over'
    glow(ctx, x, y, marker * 5.5, marker * 5.5, '23,2,36', 0.97)
    beacon(ctx, x, y, marker, t, s.active)
    ctx.restore()
  }
})()
