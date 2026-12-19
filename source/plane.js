/* Two coherent ripple fields on one plane. The luminous interference pattern
   is the square of their combined displacement; filament lines mark crests. */
;(() => {
  'use strict'
  const TAU = 2 * Math.PI
  const tile = document.createElement('canvas')
  const ink = tile.getContext('2d')
  let pixels
  const cosine = new Float32Array(4096)
  for (let i = 0; i < cosine.length; i++) cosine[i] = Math.cos((TAU * i) / cosine.length)

  const amber = { color: '255,175,89', phase: 0.4 }
  const cyan = { color: '80,245,241', fringe: '69,115,255', phase: 0.1 }
  function position(p, x, y, hz, unit, dt) {
    p.x = x
    p.y = y
    // Compress the pitch range to keep even the shortest ripples legible.
    const rate = Math.sqrt(hz / 220)
    p.spacing = (unit * 0.096) / rate
    p.phase = (p.phase + dt * rate * 0.48) % 1
  }

  // Sample broad light on a small canvas. All detail on top stays at native DPI.
  function water(ctx, w, h, unit, eco) {
    const scale = Math.min(0.68, Math.sqrt((eco ? 70000 : 128000) / (w * h)))
    const W = Math.ceil(w * scale),
      H = Math.ceil(h * scale)
    if (!pixels || W !== tile.width || H !== tile.height) {
      tile.width = W
      tile.height = H
      pixels = ink.createImageData(W, H)
    }
    const data = pixels.data
    const ax = amber.x * scale,
      ay = amber.y * scale
    const bx = cyan.x * scale,
      by = cyan.y * scale
    const ka = 4096 / (amber.spacing * scale),
      kb = 4096 / (cyan.spacing * scale)
    const pa = amber.phase * 4096,
      pb = cyan.phase * 4096
    const decay = 1 / (unit * scale * 0.217) ** 2
    let ptr = 0
    for (let y = 0; y < H; y++) {
      const ya = (y - ay) ** 2,
        yb = (y - by) ** 2
      const fade = 1 / (1 + ((y / H - 0.53) * 3.8) ** 6)
      for (let x = 0; x < W; x++) {
        const da = (x - ax) ** 2 + ya,
          db = (x - bx) ** 2 + yb
        const a = 1 / (1 + da * decay),
          b = 1 / (1 + db * decay)
        const va = cosine[(Math.sqrt(da) * ka - pa) & 4095]
        const vb = cosine[(Math.sqrt(db) * kb - pb) & 4095]
        const sum = (va * a + vb * b) / (a + b)
        const light = sum * sum
        const crest = light * light * light * (1 + sum)
        const cross = a * b * light * light * 380
        const mag = 7 + 31 * light + 45 * crest
        data[ptr++] = fade * (a * mag * 1.24 + b * mag * 0.21 + cross)
        data[ptr++] = fade * (a * mag * 0.48 + b * mag * 1.42 + cross * 1.34)
        data[ptr++] = fade * (a * (9 + 31 * light) + b * (34 + mag * 1.14) + cross * 1.67)
        data[ptr++] = 255
      }
    }
    ink.putImageData(pixels, 0, 0)
    ctx.drawImage(tile, 0, 0, w, h)
  }

  function glow(ctx, x, y, r, color, alpha) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, 'rgba(' + color + ',' + alpha + ')')
    g.addColorStop(0.32, 'rgba(' + color + ',' + alpha * 0.26 + ')')
    g.addColorStop(1, 'rgba(' + color + ',0)')
    ctx.fillStyle = g
    ctx.fillRect(x - r, y - r, r * 2, r * 2)
  }

  function filaments(ctx, a, b, unit, h, t, eco) {
    const reach = unit * 0.68
    const dx = a.x - b.x,
      dy = a.y - b.y
    const scale = Math.min(1.2, unit / 750)
    const ramp = ctx.createLinearGradient(0, 0, 0, h)
    ramp.addColorStop(0.13, 'rgba(' + a.color + ',0)')
    ramp.addColorStop(0.4, 'rgb(' + a.color + ')')
    ramp.addColorStop(0.64, 'rgb(' + a.color + ')')
    ramp.addColorStop(0.9, 'rgba(' + a.color + ',0)')
    // Keeping the faintest lines within a device pixel avoids expensive
    // wide-stroke tessellation on high-DPI software canvases.
    const hair = eco ? 0.96 / ctx.getTransform().a : 1.08
    const solid = 'rgb(' + a.color + ')'
    ctx.fillStyle = a === amber ? '#ffddb2' : '#bafafa'
    for (let wave = a.phase; wave < reach / a.spacing; wave++) {
      const radius = wave * a.spacing
      const strength = Math.min(1, wave * 1.5) * (1 - radius / reach) ** 1.55
      if (strength < (eco ? 0.028 : 0.003)) continue
      const mid = a.y / h
      ctx.strokeStyle = mid - radius / h > 0.4 && mid + radius / h < 0.64 ? solid : ramp
      // Keep the particle angles stable as a ring expands and during bends.
      const n = eco ? 50 + 27 * Math.floor(wave) : 64 + 44 * Math.floor(wave)
      const points = []
      const bend = scale * Math.min(1, wave)
      for (let j = 0; j <= n; j++) {
        const angle = (j / n) * TAU
        const c = Math.cos(angle),
          s = Math.sin(angle)
        const dist = Math.sqrt((dx + radius * c) ** 2 + (dy + radius * s) ** 2)
        const other = Math.cos(TAU * (dist / b.spacing - b.phase))
        const billow =
          Math.sin(angle * 5 + radius * 0.009 + t * 0.64) + 0.5 * Math.sin(angle * 9 - t * 0.46)
        points.push({ c, s, other, billow })
      }
      // An opposing wave gently deflects the line into a bundle of strands.
      const stride = eco ? (strength < 0.11 ? 6 : strength < 0.28 ? 3 : 2) : 1
      for (let thread = -6; thread <= 6; thread += stride) {
        const weight = thread === 0 ? 1.08 : 0.68
        ctx.lineWidth = Math.min(hair, weight)
        const alpha = thread === 0 ? 0.88 : 0.33 * stride
        ctx.globalAlpha = Math.min(1, (strength * alpha * weight) / ctx.lineWidth)
        ctx.beginPath()
        for (let j = 0; j <= n; j++) {
          const { c, s, other, billow } = points[j]
          const r =
            radius +
            bend *
              (other * 5 +
                billow * 1.8 +
                thread * (1.6 + other * 1.8 + billow * 1.5) +
                thread ** 2 * 0.16)
          const x = a.x + c * r,
            y = a.y + s * r
          ctx.lineTo(x, y)
        }
        ctx.stroke()
      }
      ctx.globalAlpha = strength
      for (let j = 0; j < n; j++) {
        const { c, s, other, billow } = points[j]
        const size = (0.89 + 0.44 * other) * (1 + Math.cos(j * 81.2 + t * 1.5))
        const r = radius + bend * (other * 5 + billow * 1.8 + 27 * Math.sin(j * 77 + 0.3 * t))
        ctx.fillRect(a.x + c * r, a.y + s * r, size, size)
      }
    }
    ctx.globalAlpha = 1
  }

  function source(ctx, p, unit, t) {
    const x = p.x,
      y = p.y
    const size = 4.8 * Math.max(0.8, Math.min(1.3, unit / 730))
    glow(ctx, x, y, size * 15, p.fringe, 0.54)
    glow(ctx, x, y, size * 5, p.color, 1)
    ctx.strokeStyle = 'rgb(' + p.color + ')'
    ctx.lineWidth = 1
    ctx.globalAlpha = 0.73
    ctx.beginPath()
    ctx.arc(x, y, size * (2.4 + 0.13 * Math.sin(t * 2.5)), 0, TAU)
    ctx.stroke()
    ctx.globalAlpha = 1
    ctx.beginPath()
    ctx.arc(x, y, size, 0, TAU)
    ctx.fillStyle = 'white'
    ctx.fill()
  }

  // The fixed luminous bands trace the loud antinodes of each planted note.
  // The animated ripples pass through this standing interference pattern.
  function garden(ctx, w, h, unit, s, t, eco) {
    const hair = Math.min(1, 0.94 / ctx.getTransform().a)
    const radius = unit * 0.43
    for (const d of s.drops) {
      const x = w * (0.08 + 0.84 * d.x),
        y = h * (0.37 + 0.34 * d.y)
      const gap = d.spacing * unit
      const col = 'rgb(' + d.color + ')'
      const tide = 0.5 + 0.5 * cos(d.age * 2.6)
      const appear = clamp(d.age * 5)
      const age = d.age * 0.79
      const iris = clamp(d.age * 1.6)
      const power = d.fade * (0.73 + 0.27 * d.level)
      const extent = radius * iris
      ctx.fillStyle = col
      ctx.strokeStyle = col
      const full = eco ? 2 : 4
      for (let k = 1; k * gap < extent; k++) {
        const r = k * gap
        const fade = power * (1 - r / (extent + 0.001)) ** 1.1
        ctx.lineWidth = gap * 0.23
        ctx.globalAlpha = fade * 0.083
        ctx.beginPath()
        ctx.arc(x, y, r, 0, TAU)
        ctx.stroke()
        ctx.lineWidth = hair
        for (let j = -full; j <= full; j++) {
          const v = j / full
          ctx.globalAlpha = fade * (j === 0 ? 0.95 : 0.44)
          ctx.beginPath()
          const n = eco ? 64 : 110
          for (let i = 0; i <= n; i++) {
            const angle = (i / n) * TAU
            const dr = r + gap * v * (0.075 + 0.06 * sin(angle * (3 + d.slot) + t + k))
            ctx.lineTo(x + dr * cos(angle), y + dr * sin(angle))
          }
          ctx.stroke()
        }
        ctx.globalAlpha = fade
        for (let i = 0; i < 75; i++) {
          const [a, b, c] = dust[i + k * 80]
          const angle = a * TAU + age * (0.45 + b * 0.17) * (k % 2 ? -1 : 1)
          const R = r + gap * 0.17 * sin(t * b + i)
          const size = 0.72 + c * 1.8
          ctx.fillRect(x + R * cos(angle), y + R * sin(angle), size, size)
        }
      }
      for (let k = age % 1; k * gap < extent; k++) {
        const r = k * gap
        ctx.globalAlpha = power * 0.42 * (1 - r / radius) ** 2
        ctx.lineWidth = 1.65
        ctx.beginPath()
        ctx.arc(x, y, r, 0, TAU)
        ctx.stroke()
      }
      // A visible splash marks a fresh tap, even under the gold cursor.
      if (d.age < 1.15) {
        const f = d.age / 1.15
        const ring = 21 + unit * 0.22 * (1 - (1 - f) ** 2)
        ctx.globalAlpha = (1 - f) ** 1.5
        ctx.lineWidth = 1.7
        ctx.beginPath()
        ctx.arc(x, y, ring, 0, TAU)
        ctx.stroke()
        for (let i = 0; i < 96; i++) {
          const [a, b, c] = dust[i]
          const angle = TAU * a
          const r = ring * (0.9 + b * 0.2)
          ctx.fillRect(x + r * cos(angle), y + r * sin(angle), c * 2.8, c * 2.8)
        }
      }
      ctx.globalAlpha = power
      glow(ctx, x, y, unit * 0.17, d.color, 0.33)
      glow(ctx, x, y, 35 + 22 * tide, d.color, 0.84)
      glow(ctx, x, y, 12, d.color, 0.96)
      const r = 13 + 5 * d.level + 8 * (1 - appear)
      ctx.lineWidth = 1.35
      ctx.beginPath()
      ctx.arc(x, y, r, 0, TAU)
      ctx.stroke()
      ctx.beginPath()
      for (let i = 0; i <= 4; i++) {
        const a = (i * TAU) / 4 + age * 0.53
        ctx.lineTo(x + r * 0.73 * cos(a), y + r * 0.73 * sin(a))
      }
      ctx.stroke()
      ctx.fillStyle = '#fff9ee'
      ctx.beginPath()
      ctx.arc(x, y, 3.2 + 2.7 * d.level, 0, TAU)
      ctx.fill()
      ctx.globalAlpha = 1
    }
  }

  window.drawPlane = function drawPlane(ctx, w, h, s, m, t, dt, eco = false) {
    const unit = Math.min(w * 1.12, h)
    position(amber, w * (0.08 + 0.84 * s.x), h * (0.37 + 0.34 * s.y), m.hz, unit, dt)
    position(cyan, w * 0.32, h * 0.565, m.hz2, unit, dt)
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    water(ctx, w, h, unit, eco)
    filaments(ctx, cyan, amber, unit, h, t, eco)
    filaments(ctx, amber, cyan, unit, h, t, eco)
    if (s.drops?.length) garden(ctx, w, h, unit, s, t, eco)
    source(ctx, cyan, unit, t)
    if (s.drops?.length) {
      const radius = clamp(w * 0.018, 15, 28)
      ctx.globalCompositeOperation = 'source-over'
      glow(ctx, amber.x, amber.y, radius * 3, '4,6,24', 0.96 - 0.44 * s.waveGain)
      ctx.beginPath()
      ctx.arc(amber.x, amber.y, radius * 1.23, -Math.PI * 0.5, TAU * s.waveGain - Math.PI * 0.5)
      ctx.strokeStyle = '#ffde97'
      ctx.lineWidth = 2
      ctx.stroke()
    }
    beacon(ctx, amber.x, amber.y, clamp(w * 0.009, 8, 16), t, s.active)
    ctx.restore()
  }
})()
