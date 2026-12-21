// Home. A single point opens into a moving, sixteen-petalled map of the
// score. Every outer vertex is one Genesis memory. Each pair has its own
// colours, rotational symmetry, orbit, and final pitch.
const HomeArt = (() => {
  const gold = '255,178,75',
    teal = '66,226,239',
    rose = '255,90,139',
    violet = '147,97,255'
  const colors = [
    '',
    gold,
    teal,
    '65,141,255',
    '64,251,164',
    violet,
    rose,
    '135,156,255',
    '255,123,45',
    '203,126,255',
    '255,206,138',
  ]
  const ink = (col, a) => 'rgba(' + col + ',' + a + ')'
  const ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
  const fade = (t, start, end, ramp = 1) => ease((t - start) / ramp) * ease((end - t) / ramp)
  // Revisit the actual street corner the listener left. A small independent
  // buffer keeps the city crossfade isolated from the luminous line work.
  let street, lastFrame
  function reprise(c, w, h, s, m, t, dt, gain) {
    if (gain <= 0) return
    const k = Math.min(1, Math.sqrt(438000 / (w * h)))
    if (!street || street.width !== Math.ceil(w * k) || street.height !== Math.ceil(h * k)) {
      street = document.createElement('canvas')
      street.width = Math.ceil(w * k)
      street.height = Math.ceil(h * k)
      lastFrame = null
    }
    if (!lastFrame || t - lastFrame > 0.065) {
      const b = street.getContext('2d', { alpha: false })
      b.setTransform(street.width / w, 0, 0, street.height / h, 0, 0)
      b.save()
      City.draw(b, w, h, s, m, t, dt, true)
      b.restore()
      lastFrame = t
    }
    c.save()
    c.globalAlpha = gain * 0.84
    c.drawImage(street, 0, 0, w, h)
    c.restore()
  }
  function draw(c, w, h, s, m, t, dt, eco) {
    const j = s.journey,
      a = j.home,
      age = a.age,
      b = a.holding ? a.charge : 0
    const open = fade(age, 0, 32, 1.9),
      round = fade(age, 10, 29, 2),
      eclipse = fade(age, 19.5, 25, 1.4)
    const left = colors[j.pair[0]],
      right = colors[j.pair[1]]
    const short = Math.min(w, h),
      r = Math.min(w * 0.367, h * 0.29)
    const x = w * 0.5,
      y = h * 0.523
    const pulse = age < 0 ? 0.3 + 0.25 * sin(t * 1.9) : exp(-m.phase * 4)
    const city = fade(age, 23.25, 29.7, 1.6)
    reprise(c, w, h, s, m, t, dt, city)
    c.translate(x, y)
    c.globalCompositeOperation = 'lighter'
    glow(c, 0, 0, w * 0.51, r * (1.1 + open), violet, 0.1 + 0.11 * open)
    glow(c, 0, 0, r * 1.26, r * 1.18, gold, 0.08 + 0.19 * b + 0.15 * open)
    // The thread of the Line survives the whole arrangement.
    for (const sign of [-1, 1]) {
      const rgb = sign < 0 ? left : right
      const width = w * 0.56
      const g = gradient(c, 0, 0, width * sign, 0, [
        '#fff9dc',
        ink(gold, 0.8),
        ink(rgb, 0.72),
        ink(rgb, 0.18),
        ink(rgb, 0),
      ])
      c.strokeStyle = g
      const n = eco ? 21 : 38
      for (let i = 0; i < n; i++) {
        const f = i / n,
          ph = t * 0.83 + sign * f * 3
        c.beginPath()
        for (let k = 0; k <= 120; k++) {
          const u = k / 120
          const vibration =
            sin(u * (21 + m.homeHz * 0.025) - ph + sin(u * 4 - t) * 1.3) *
            cos(f * 3 + u * 4 + t * 0.32)
          const env = sin(u * Math.PI) ** 0.82 * exp(-u * 0.86)
          const amp = 0.2 + 0.05 * sin(ph) + b * 0.41 + open * 0.59
          c.lineTo(width * sign * u, r * env * amp * (vibration + 0.47 * sin(9 * u - ph * 2)))
        }
        c.globalAlpha = (eco ? 0.28 : 0.17) * (1 - 0.42 * open)
        c.lineWidth = 0.86
        c.stroke()
      }
      c.globalAlpha = 1
      glow(c, width * sign * 0.52, 0, width * 0.63, r * 0.27, rgb, 0.13 + 0.1 * open)
    }
    if (b || open) {
      for (let i = 0; i < (eco ? 360 : 875); i++) {
        const [u, v, q, z] = dust[i]
        const phase = (v + (a.holding ? t : -age) * (0.083 + q * 0.29)) % 1
        const l = phase < 0 ? phase + 1 : phase
        const d = r * (0.06 + 1.57 * (1 - l)),
          angle = TAU * u + t * 0.084 + 0.56 * l
        const col = z < j.blend ? right : left
        const dx = d * cos(angle),
          dy = d * sin(angle)
        const intensity = sin(l * Math.PI) * (b + open)
        const sz = 0.32 + q * q * 1.72
        c.fillStyle = ink(col, intensity * 0.93)
        c.fillRect(dx, dy, sz, sz)
        if (i % 13 === 0) glow(c, dx, dy, sz * 6, sz * 6, col, intensity * 0.44)
      }
    }
    if (open) {
      c.save()
      const sizeFactor = 1 - 0.45 * city
      c.scale(r * open * sizeFactor, r * open * sizeFactor)
      c.globalAlpha = open
      const motion = age * 0.178,
        scatter = fade(age, 7, 14, 2) * (0.44 + 0.56 * j.scatter)
      const notes = s.memories,
        facets = 3 + (j.pair[0] % 6)
      glow(c, 0, 0, 2, 1.6, left, 0.11)
      glow(c, 0, 0, 1.5, 2, right, 0.13)
      for (let n = 0; n < 6; n++) {
        const p = ((age * 0.5 + n) / 6) % 1
        const radius = 0.045 + 1.24 * p
        disc(c, 0, 0, radius, ink(n % 2 ? right : left, 0.6 * (1 - p)), 0.0031)
      }
      // In the opening bars the halo follows the actual canyon delay.
      const ping = fade(age, 0, 6)
      if (ping) {
        const f = (age % 2) / m.delay
        if (f < 1) disc(c, 0, 0, 0.03 + 1.04 * (1 - abs(1 - 2 * f)), ink(gold, 0.6 * ping), 0.008)
      }
      const count = eco ? 21 : 36,
        samples = eco ? 234 : 386
      for (let i = 0; i < count; i++) {
        const f = i / count,
          col = i % 3 === 0 ? gold : i % 3 === 1 ? left : right
        c.beginPath()
        for (let k = 0; k <= samples; k++) {
          const v = (TAU * k) / samples
          const a = v + motion + f * 0.46
          const petal = sin(v * facets + f * 3.2 + age * 0.45)
          const fold = cos(v * (j.pair[1] + 3) - f * 4.5 - age * 0.6)
          const rad =
            0.46 +
            0.25 * f +
            (0.22 + 0.1 * round) * petal +
            0.14 * fold +
            0.055 * pulse +
            0.13 * scatter * sin(v * 39 + f * 11)
          c.lineTo(rad * cos(a), rad * sin(a))
        }
        c.strokeStyle = ink(col, (eco ? 0.31 : 0.202) * (1 - eclipse * 0.63))
        c.lineWidth = 0.0037
        c.stroke()
      }
      c.rotate(-motion * 0.47)
      const nodes = notes.map((p, i) => {
        const angle = (i * TAU) / 16 - Math.PI * 0.5
        const radius = 0.78 + 0.35 * p.x + 0.052 * cos(i + t)
        return { x: radius * cos(angle), y: radius * sin(angle), col: i % 2 ? right : left }
      })
      for (const [i, p] of nodes.entries()) {
        const q = nodes[(i + 1 + j.lag) % 16],
          hot = i === m.step
        const bright = (hot ? 1 : 0.41) * (1 - notes[i].y * 0.44)
        c.beginPath()
        c.moveTo(p.x, p.y)
        c.quadraticCurveTo(q.x * 0.27, q.y * 0.27, q.x, q.y)
        c.lineWidth = hot ? 0.006 : 0.0029
        c.strokeStyle = ink(p.col, bright)
        c.stroke()
        glow(c, p.x, p.y, hot ? 0.24 : 0.124, hot ? 0.24 : 0.124, p.col, bright)
        disc(c, p.x, p.y, hot ? 0.025 : 0.01, '#fff5d3')
        disc(c, p.x, p.y, 0.041, ink(p.col, bright), 0.0037)
      }
      if (round)
        for (const [k, v] of m.singers.entries()) {
          const a = nodes[v.step],
            z = nodes[(v.step + 1) % 16]
          const x = a.x + (z.x - a.x) * m.phase,
            y = a.y + (z.y - a.y) * m.phase
          const gain = v.level * round
          glow(c, x, y, 0.22, 0.22, k % 2 ? rose : teal, gain)
          disc(c, x, y, 0.048, ink(gold, gain), 0.007)
        }
      c.rotate(motion * 0.47)
      // The same stroke the singers followed returns across the score.
      const trace = fade(age, 11, 22.5, 1.7)
      if (trace) {
        c.save()
        c.globalAlpha = trace
        for (let i = 0; i < 6; i++) {
          c.beginPath()
          for (const p of j.path) c.lineTo((p.x - 0.5) * 2.44, (p.y - 0.49) * 2.57 + 0.018 * i)
          c.strokeStyle = ink(i % 2 ? left : right, 0.49)
          c.lineWidth = 0.006
          c.stroke()
        }
        for (let k = 0; k < 4; k++) {
          const p = Journey.point(j.path, (m.beat - j.lag * k) / 16)
          glow(
            c,
            (p.x - 0.5) * 2.44,
            (p.y - 0.49) * 2.57,
            0.157,
            0.157,
            k % 2 ? teal : gold,
            m.singers[k].level,
          )
        }
        c.restore()
      }
      for (let k = 0; k < 2; k++) {
        const a = age * 0.63 + k * Math.PI
        const flight = fade(age, 4, 8, 0.7)
        const u = 0.54 * cos(a),
          v = 0.34 * sin(a)
        const xx = k ? u : u + (m.fly.x - u) * flight
        const yy = k ? v : v + (-m.fly.y - v) * flight
        const scale = r * open,
          radius = (0.18 + 0.095 * cos(a + age * 0.42) + 0.08 * (1 - round)) * scale
        c.save()
        c.scale(1 / scale, 1 / scale)
        c.globalAlpha = open * (1 - round * 0.49)
        WorldArt.draw(c, j.pair[k], xx * scale, yy * scale, radius, t, eco)
        c.restore()
      }
      if (eclipse) {
        const d = (j.shadow - 0.5) * 1.52
        glow(c, d, 0, 0.85, 0.85, rose, 0.88 * eclipse)
        c.globalCompositeOperation = 'source-over'
        disc(c, d, 0, (j.width + 0.27) * eclipse, '#09091ae6')
        disc(c, d, 0, (j.width + 0.27) * eclipse, ink(gold, eclipse), 0.008)
      }
      c.restore()
    }
    const size = clamp(short * 0.015, 6, 16) * (1 + 0.07 * sin(t * 1.74) + b * 0.71 + open * 0.22)
    glow(c, 0, 0, short * 0.28, size * 0.98, gold, 0.56)
    glow(c, 0, 0, size * 0.68, size * 9, gold, 0.52)
    beacon(c, 0, 0, size, t, a.holding)
    if (a.holding) {
      c.beginPath()
      c.arc(0, 0, size * 2.55, -Math.PI * 0.5, TAU * b - Math.PI * 0.5)
      c.strokeStyle = '#fff6df'
      c.lineWidth = 2
      c.stroke()
    }
  }
  return { draw }
})()
