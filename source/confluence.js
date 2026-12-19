// A two-handed instrument. Before the crossing, each world follows its own
// pointer. Inside, both motifs share one camera, roll, and flight distance.
const Confluence = (() => {
  const colors = [
    '',
    '255,169,106',
    '70,223,255',
    '89,147,255',
    '88,255,173',
    '185,136,255',
    '255,83,174',
    '164,180,255',
    '255,155,61',
    '170,120,255',
    '251,193,140',
  ]
  const cream = '255,244,197'
  const ink = (rgb, a) => 'rgba(' + rgb + ',' + a + ')'
  const ease = (u) => clamp(u) ** 2 * (3 - 2 * clamp(u))
  const home = (i) => 0.26 + 0.48 * i

  function enter(s) {
    s.pair ??= [2, 8]
    s.x = s.y = 0.5
    s.fusion = {
      joined: false,
      mix: 0,
      flight: 0,
      yaw: 0,
      lift: 0,
      clock: 0,
      fingers: new Map(),
      bodies: [0, 1].map((i) => ({ u: home(i), v: 0.53, held: false })),
    }
    tick(s, 0, 0, 0)
  }
  function action(s) {
    const a = s.fusion
    a.joined = !a.joined
    a.fingers.clear()
    for (const b of a.bodies) b.held = false
    s.x = s.y = 0.5
  }
  function pointer(s, type, p) {
    const a = s.fusion
    if (type === 'down') {
      const slot = p.u < 0.5 ? 0 : 1
      const chosen = a.bodies[slot].held ? 1 - slot : slot
      if (a.fingers.size >= 2) return
      a.fingers.set(p.id, { slot: chosen, start: p.u, home: a.bodies[chosen].u })
      a.bodies[chosen].held = true
    }
    const grip = a.fingers.get(p.id)
    if (!grip) return
    const b = a.bodies[grip.slot]
    if (type === 'up' || type === 'cancel') {
      b.held = false
      a.fingers.delete(p.id)
      return
    }
    if (a.joined) {
      s.x = clamp((p.u - 0.08) / 0.84)
      s.y = clamp((p.v - 0.37) / 0.34)
      return
    }
    b.u = clamp(grip.home + p.u - grip.start, 0.09, 0.91)
    b.v = clamp(p.v, 0.4, 0.66)
    s.x = clamp((b.u - 0.08) / 0.84)
    s.y = clamp((b.v - 0.37) / 0.34)
    if (type === 'move' && a.bodies[1].u - a.bodies[0].u <= 0.31) action(s)
  }
  function tick(s, dt, dx = 0, dy = 0) {
    const a = s.fusion
    s.x = clamp(s.x + dx * dt * 0.45)
    s.y = clamp(s.y + dy * dt * 0.58)
    a.clock += dt
    a.mix = clamp(a.mix + dt * (a.joined ? 0.77 : -1.21))
    const mix = ease(a.mix)
    const follow = 1 - exp(-dt * 8)
    a.yaw += (s.x - 0.5 - a.yaw) * follow
    a.lift += (s.y - 0.5 - a.lift) * follow
    a.flight += dt * (0.44 + 1.47 * (1 - s.y)) * mix
    for (const [i, b] of a.bodies.entries()) {
      if (!b.held) {
        b.u += ((a.joined ? 0.5 : home(i)) - b.u) * follow
        b.v += (0.53 - b.v) * follow
      }
    }
    s.links = s.pair.map((id, i) => {
      const b = a.bodies[i]
      const weight = i ? s.x : 1 - s.x
      const solo = a.bodies.some((b) => b.held) && !a.joined
      return {
        id,
        gain: solo ? (b.held ? 0.98 : 0.39) : 0.45 + 0.46 * weight,
        pan: clamp((b.u - 0.5) * 2.65 * (1 - mix) + mix * ((i ? 0.4 : -0.4) + a.yaw * 0.8), -1, 1),
      }
    })
  }

  // The bridge shortens as the two handles approach. Render the previews
  // into reusable tiles, so both can fade even if the miniature sets alpha.
  const tiles = [0, 1].map(() => document.createElement('canvas'))
  function twins(c, w, h, s, t, eco, k) {
    const a = s.fusion
    const [A, B] = a.bodies
    const r = Math.min(w * 0.163, h * 0.174)
    const x = A.u * w,
      y = A.v * h,
      u = B.u * w,
      v = B.v * h
    const col = s.pair.map((id) => colors[id])
    const bright = 1 - ease((k - 0.12) / 0.66)
    if (!bright) return
    c.save()
    c.globalAlpha = bright
    const g = gradient(c, x, y, u, v, [
      ink(col[0], 0.13),
      ink(col[0], 0.94),
      '#fff9b9',
      ink(col[1], 0.94),
      ink(col[1], 0.13),
    ])
    c.strokeStyle = g
    const strands = eco ? 18 : 36
    for (let j = 0; j < strands; j++) {
      const f = j / strands
      c.beginPath()
      for (let n = 0; n <= 88; n++) {
        const q = n / 88
        const ripple = sin(q * TAU * 2.5 + f * 2.8 + t) * sin(q * Math.PI)
        const spread = sin(q * TAU + f * 3.8 - t * 0.72)
        const z = r * (0.18 * ripple + 0.13 * spread) * sin(q * Math.PI)
        c.lineTo(x + (u - x) * q, y + (v - y) * q + z)
      }
      c.lineWidth = 0.8
      c.globalAlpha = bright * (eco ? 0.26 : 0.17)
      c.stroke()
    }
    for (let j = 0; j < (eco ? 270 : 540); j++) {
      const [f, b, d, e] = dust[j]
      const q = (f + t * (0.08 + 0.11 * d)) % 1
      const z = r * sin(q * Math.PI) * (0.24 * sin(q * TAU * 2.5 + 2.8 * b + t) + 0.47 * (d - 0.5))
      c.globalAlpha = bright * (0.21 + 0.75 * e)
      c.fillStyle = q < 0.5 ? ink(col[0], 1) : ink(col[1], 1)
      c.fillRect(x + (u - x) * q, y + (v - y) * q + z, 0.7 + e, 0.7 + e)
    }
    for (const [i, b] of a.bodies.entries()) {
      const X = b.u * w,
        Y = b.v * h,
        R = r * (1 + 0.29 * k + (b.held ? 0.12 : 0))
      const tile = tiles[i]
      const d = Math.round(clamp(r * (eco ? 2.5 : 3.6), 270, 910))
      if (tile.width !== d) tile.width = tile.height = d
      const ctx = tile.getContext('2d')
      ctx.clearRect(0, 0, d, d)
      ctx.save()
      WorldArt.draw(ctx, s.pair[i], d / 2, d / 2, d * 0.328, t, eco, b.held ? 1 : 0.72)
      ctx.restore()
      c.globalAlpha = bright
      glow(c, X, Y, R * 1.9, R * 1.6, col[i], 0.23)
      c.drawImage(tile, X - R * 1.525, Y - R * 1.525, R * 3.05, R * 3.05)
      const hand = R * (1.09 + 0.018 * sin(t * 1.8))
      disc(c, X, Y, hand, ink(col[i], b.held ? 0.93 : 0.4), 1)
      for (let j = 0; j < 3; j++) {
        const angle = t * 0.33 + i + (j * TAU) / 3
        c.beginPath()
        c.arc(X, Y, hand, angle, angle + 0.43)
        c.strokeStyle = ink(col[i], 0.85)
        c.lineWidth = 1.5
        c.stroke()
        disc(c, X + hand * cos(angle), Y + hand * sin(angle), 2.6, '#fff9d7')
      }
      // Moving chevrons suggest an inward drag without added labels.
      if (!b.held && (B.u - A.u) * w > 2.6 * r) {
        const sign = i ? -1 : 1
        for (let j = 0; j < 2; j++) {
          const tip = X + sign * (hand + 11 + j * 8 + 4 * sin(t * 2))
          stroke(c, tip - sign * 5, Y - 6, tip, Y, '#fff2d5b8', 1.6)
          stroke(c, tip - sign * 5, Y + 6, tip, Y, '#fff2d5b8', 1.6)
        }
      }
    }
    c.restore()
  }

  function sun(c, f, t, k, beat) {
    const r = f * (0.066 + 0.003 * sin(t * 1.7) + 0.0025 * beat)
    glow(c, 0, 0, f * 0.61, f * 0.49, '255,65,21', 0.43)
    glow(c, 0, 0, r * 3.6, r * 3.6, '255,141,35', 0.75)
    glow(c, 0, 0, r * 8, r * 0.12, '255,152,74', 0.78)
    for (let j = 0; j < 200; j++) {
      const [a, b, d, e] = dust[1560 + j]
      const u = TAU * a + t * 0.06
      const ray = r * (1.3 + e ** 3 * 1.82 + 0.31 * sin(t + d * TAU))
      stroke(
        c,
        r * cos(u),
        r * sin(u),
        ray * cos(u),
        ray * sin(u),
        ink(colors[8], 0.08 + b * 0.17),
        0.4 + d * 1.8,
      )
    }
    disc(c, 0, 0, r * 1.1, '#ffbd64', 1.6)
    // The striped Zenith sun stays legible through the other world's light.
    c.save()
    c.globalCompositeOperation = 'source-over'
    disc(c, 0, 0, r, gradient(c, 0, -r, 0, r, ['#fff7ce', '#ffbc4a', '#f04449']))
    for (let j = -12; j <= 12; j++) {
      const y = (j * r) / 13
      const x = sqrt(r * r - y * y)
      stroke(c, -x, y, x, y, ink(cream, 0.77), Math.max(0.65, r * 0.032))
    }
    c.restore()
    glow(c, 0, 0, r * 1.43, r * 0.58, cream, 0.52)
    // Inward arrowheads and the expanding wake share a vanishing point.
    for (let i = 0; i < 6; i++) {
      c.save()
      c.rotate((i * TAU) / 6 + 0.075 * sin(t * 0.23))
      for (let j = 0; j < 8; j++) {
        const a = (j + ((k * 2.35) % 1)) / 8
        const z = (f * 0.089) / (a + 0.046)
        const fade = ease(5 * a) * ease(6 * (1 - a))
        c.beginPath()
        c.moveTo(-z * 0.25, -z * 1.18)
        c.lineTo(0, -z)
        c.lineTo(z * 0.25, -z * 1.18)
        c.strokeStyle = ink('255,113,45', 0.19 * fade)
        c.lineWidth = z * 0.08
        c.stroke()
        c.strokeStyle = ink('255,193,88', 0.91 * fade)
        c.lineWidth = z * 0.018 + 1
        c.stroke()
        c.strokeStyle = ink(cream, fade)
        c.lineWidth = 1
        c.stroke()
        glow(c, 0, -z, z * 0.19, z * 0.08, '255,111,25', fade * 0.56)
      }
      c.restore()
    }
  }

  // Two coherent ripple sources, observed from inside the passage. Each
  // front bends in response to the other emitter, as in The Plane.
  function wakes(c, f, p, eco) {
    const { k, t, yaw, lift } = p
    const dx = f * (0.228 + 0.069 * sin(t * 0.54) + 0.09 * yaw),
      dy = f * (0.054 * sin(k * 0.69) + 0.13 * lift)
    const count = eco ? 8 : 11
    for (const sign of [-1, 1]) {
      const rgb = sign < 0 ? colors[2] : '179,115,255'
      const x = dx * sign,
        y = dy * sign
      const freq = 5.3 + sign * 2.2 * yaw - lift * 2.3
      const q = (k * (1.25 + sign * 0.15)) % 1
      glow(c, x, y, f * 0.35, f * 0.32, rgb, 0.29)
      for (let j = 0; j < count; j++) {
        const a = (j + q) / count
        const r = f * (0.011 + a ** 1.54 * 0.98)
        const alpha = ease(a * 9) * ease(1.38 - a * 1.38)
        const threads = eco ? 3 : 5
        const n = eco ? 94 : 152
        for (let line = 0; line < threads; line++) {
          const side = line - (threads - 1) / 2
          c.beginPath()
          for (let u = 0; u <= n; u++) {
            const ang = (u / n) * TAU,
              C = cos(ang),
              S = sin(ang)
            const distance = sqrt((2 * x + r * C) ** 2 + (2 * y + r * S) ** 2)
            const phase = (distance / f) * freq * TAU - k * 3
            const bend = f * 0.009 * (sin(phase) + 0.59 * sin(ang * 8 + k))
            const z = r + bend + side * f * 0.0054 * (1.15 + sin(phase + ang + t))
            c.lineTo(x + z * C, y + z * S)
          }
          c.strokeStyle = ink(rgb, alpha * (side === 0 ? 0.81 : 0.34))
          c.lineWidth = side === 0 ? 1.45 : 0.76
          c.stroke()
          if (!side) {
            c.strokeStyle = ink(rgb, alpha * 0.075)
            c.lineWidth = f * 0.012
            c.stroke()
          }
        }
      }
      glow(c, x, y, f * 0.092, f * 0.086, rgb, 0.91)
      glow(c, x, y, f * 0.035, f * 0.035, rgb, 1)
      disc(c, x, y, f * 0.008, '#e5fbff')
      disc(c, x, y, f * 0.019, '#afffff', 1)
    }
  }

  function strings(c, f, p, branches) {
    const { k, t, lift } = p
    const paths = branches ? 3 : 1
    for (let i = 0; i < paths; i++) {
      const col = branches ? ['119,220,255', '84,255,166', '255,145,94'][i] : colors[1]
      for (let j = 0; j < 26; j++) {
        c.beginPath()
        for (let n = -90; n <= 90; n++) {
          const u = n / 90,
            X = f * u * 1.6
          const pitch = 18 - lift * 8
          const Y = branches
            ? (i - 1) * (0.18 + 0.03 * sin(k + u * 4)) * Math.tanh(u * 5) +
              0.039 * sin(pitch * u + j * 0.06 + t)
            : sin(u * pitch + j * 0.094 + t) * (0.12 + 0.07 * cos(k + u * 8)) * (1 - exp(-abs(u) * 6))
          const y = Y * f
          c.lineTo(X, y)
          if (j === 13 && n % 7 === 0) {
            const size = 2 + 1.9 * sin(n + k * 3)
            discMarker(c, X, y, size, col)
          }
        }
        c.lineWidth = 0.82
        c.strokeStyle = ink(col, j % 7 === 0 ? 0.75 : branches ? 0.13 : 0.21)
        c.stroke()
      }
    }
  }
  function discMarker(c, x, y, r, col) {
    glow(c, x, y, r * 5, r * 5, col, 0.62)
    const size = Math.min(r, 3)
    c.fillStyle = ink(cream, 0.94)
    c.fillRect(x - size * 0.65, y - size * 0.65, size * 1.3, size * 1.3)
  }

  function architecture(c, id, f, p, eco) {
    const { k, t, lift, yaw } = p
    const col = colors[id]
    const N = eco ? 16 : 25
    const sides = id === 3 ? 8 : id === 9 ? 4 : id === 6 ? 12 : 72
    const angle = id === 3 ? Math.PI / 8 : id === 9 ? Math.PI / 4 + t * 0.17 : t * 0.056
    let last
    for (let i = 0; i < N; i++) {
      const q = 1 - (i + ((k * 1.77) % 1)) / N
      const r = f * (0.052 + 0.087 / (q + 0.037))
      const fade = ease((1 - q) * 8) * ease(q * 5)
      const spin = angle + (id === 6 ? 0.44 * sin(q * 7 + k * 0.7) : id === 9 ? q * 2 : 0)
      const ring = []
      for (let n = 0; n < sides; n++) {
        const a = (TAU * n) / sides + spin
        const edge =
          id === 6
            ? n % 2
              ? 0.52
              : 1
            : id === 4
              ? 1 + 0.24 * sin(a * 3 + t + q * 12) + 0.13 * sin(a * 5 - k)
              : 1
        const x = cos(a) * r * edge * (id === 4 ? 0.79 : 1)
        const y = sin(a) * r * edge * (id === 3 ? 0.69 : 1)
        ring.push([x + r * yaw * 0.28, y + r * lift * 0.22])
      }
      c.beginPath()
      for (const [x, y] of ring) c.lineTo(x, y)
      c.closePath()
      c.lineWidth = id === 3 ? 1.7 : 0.98
      c.strokeStyle = ink(col, fade * (0.42 + 0.32 * cos(q * 17 - k)))
      c.stroke()
      c.lineWidth = 6
      c.strokeStyle = ink(col, 0.058 * fade)
      c.stroke()
      if (last) {
        const stride = id === 4 ? 6 : 1
        for (let j = 0; j < sides; j += stride) {
          const [x, y] = ring[j]
          stroke(c, x, y, ...last[j], ink(col, 0.49 * fade))
          if (id === 6) stroke(c, x, y, ...last[(j + 1) % sides], ink(cream, 0.36 * fade))
          if (id === 3 || id === 9) discMarker(c, x, y, r * 0.013, cream)
        }
      }
      last = ring
    }
  }
  function constellations(c, f, p, orbits) {
    const { k, t, yaw } = p
    for (let i = 0; i < 4; i++) {
      const col = ['255,185,95', '156,129,255', '135,255,201', '255,148,199'][i]
      c.save()
      c.rotate(i * 0.66 + yaw * 0.45 + k * 0.04)
      const r = f * (0.21 + i * 0.081)
      if (orbits) {
        const a = k * [0.32, 0.48, 0.8, 1.12][i] + i
        const x = r * cos(a),
          y = r * 0.47 * sin(a)
        c.beginPath()
        c.ellipse(0, 0, r, r * 0.47, 0, 0, TAU)
        c.strokeStyle = ink(col, 0.71)
        c.lineWidth = 1.24
        c.stroke()
        glow(c, x, y, f * 0.109, f * 0.109, col, 0.71)
        disc(c, x, y, f * 0.022, ink(col, 1))
        disc(c, x - f * 0.005, y - f * 0.005, f * 0.014, ink(cream, 0.54))
        disc(c, x, y, f * 0.034, ink(col, 0.78), 1)
      } else {
        let previous
        for (let j = 0; j < 155; j++) {
          const [a, b, d] = dust[j + i * 165]
          const q = j / 155
          const theta = q * 4.6 + t * 0.16 + i * 0.88
          const len = f * (0.079 + q * 0.61)
          const x = len * cos(theta) + len * 0.19 * (a - 0.5)
          const y = len * sin(theta) * 0.76 + len * 0.21 * (b - 0.5)
          const size = 0.51 + 1.42 * d
          if (j % 14 === 0) {
            if (previous) stroke(c, x, y, ...previous, ink(col, 0.68))
            previous = [x, y]
            discMarker(c, x, y, size * 2, col)
          }
          c.fillStyle = ink(col, 0.68)
          c.fillRect(x, y, size, size)
        }
      }
      c.restore()
    }
  }
  function interior(c, w, h, s, t, eco, mix, beat) {
    const a = s.fusion
    const f = Math.min(w * 0.91, h * 0.83)
    const k = a.flight
    const x = w * (0.5 + 0.34 * a.yaw) + 0.031 * f * sin(k * 0.74)
    const y = h * (0.53 + 0.19 * a.lift) + 0.02 * f * cos(k * 0.49)
    const p = { k, t, yaw: a.yaw, lift: a.lift }
    const [left, right] = s.pair.map((id) => colors[id])
    c.save()
    c.globalAlpha = mix
    c.translate(x, y)
    c.scale(0.26 + 0.74 * mix, 0.26 + 0.74 * mix)
    c.rotate(a.yaw * 0.37 + 0.077 * sin(k * 0.41))
    glow(c, -f * 0.29, 0, f * 0.81, f * 0.58, left, 0.24)
    glow(c, f * 0.29, 0, f * 0.81, f * 0.58, right, 0.24)
    for (let i = 0; i < (eco ? 480 : 950); i++) {
      const [u, v, d, b] = dust[i]
      const z = (u + k * 0.098) % 1
      const q = v * TAU + k * 0.033
      const r = f * (0.075 + z ** 2 * 1.36)
      const X = r * cos(q),
        Y = r * sin(q)
      const tail = 0.006 + 0.047 * b * (1 - a.lift)
      stroke(
        c,
        X,
        Y,
        X * (1 + tail),
        Y * (1 + tail),
        ink(i % 2 ? left : right, (0.19 + 0.61 * d) * sin(Math.PI * z)),
        0.66 + b * 0.9,
      )
    }
    for (const id of s.pair) {
      c.save()
      if (id === 8) sun(c, f, t, k, beat)
      else if (id === 2) wakes(c, f, p, eco)
      else if (id === 1 || id === 5) strings(c, f, p, id === 5)
      else if (id === 7 || id === 10) constellations(c, f, p, id === 7)
      else architecture(c, id, f, p, eco)
      c.restore()
    }
    if (!s.pair.includes(8)) beacon(c, 0, 0, clamp(f * 0.019, 6, 20), t)
    c.restore()
  }
  function draw(c, w, h, s, m, t, dt, eco) {
    const mix = ease(s.fusion.mix)
    c.save()
    c.globalCompositeOperation = 'lighter'
    if (mix > 0.002) interior(c, w, h, s, t, eco, mix, 0.5 + 0.5 * cos(TAU * (m?.phase ?? 0)))
    if (mix < 0.78) twins(c, w, h, s, t, eco, mix)
    if (mix > 0 && mix < 1) {
      const pulse = sin(Math.PI * mix) ** 4
      glow(c, w * 0.5, h * 0.53, w * 0.38, h * 0.44, cream, 0.58 * pulse)
      glow(c, w * 0.5, h * 0.53, w * 0.7, h * 0.027, cream, 0.84 * pulse)
    }
    c.restore()
  }
  return { enter, tick, pointer, action, draw }
})()
window.Confluence = Confluence
