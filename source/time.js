/* The same eight-second score drives the synth and the geometry. Each
   transverse loop is a snapshot of the tone, seen at an oblique angle. */
;(() => {
  'use strict'
  function section(ctx, s, u, x, h, width, index, active) {
    const { hz, energy, brightness } = Music.describe({ room: 4, time: u, y: s.y })
    const dist = Math.abs(s.time - u)
    const heat = Math.exp(-dist * 29)
    const radius = energy * h * 0.128
    const cy = h * (0.517 - 0.064 * Math.log2(hz / 275))
    const turn = u * TAU * 1.64 + (hz - 220) * 0.004
    const side = Math.min(0.56, (width / h) * 0.54)
    const gold = s.time >= u
    const palette = gold
      ? ['#f89947aa', '#ff8863', '#ffe9a6', '#ffe987', '#ff9063']
      : ['#449aeaaa', '#46e7da', '#ccffb2', '#47edb2', '#3790db']
    const paint = gradient(ctx, x, cy - radius * 1.3, x, cy + radius * 1.3, palette)
    ctx.strokeStyle = active ? '#fff2c8' : paint
    ctx.fillStyle = gold ? '#ffdc97' : '#baffdb'
    ctx.beginPath()
    const N = 104
    for (let j = 0; j <= N; j++) {
      const a = (j / N) * TAU
      const q = a + turn
      // The two, three, five and seven-lobed ripples track the overtone mix.
      const bend =
        0.43 * sin(2 * q) +
        0.25 * sin(3 * q) +
        0.13 * brightness * sin(5 * q) +
        0.06 * brightness * sin(7 * q)
      const r = radius * (0.87 + bend * brightness * 0.86 + 0.09 * cos(q))
      const px = x + side * r * (cos(a) + 0.29 * sin(a) * sin(turn))
      const py = cy + r * sin(a)
      ctx.lineTo(px, py)
      if (!active && j % 5 === 0) {
        const [a, b, d, e] = dust[(index * 211 + j) % dust.length]
        const spread = 3 + d * d * radius * 0.56
        const size = 0.55 + e ** 4 * 1.4
        ctx.globalAlpha = 0.18 + 0.68 * e
        ctx.fillRect(px + (a - 0.5) * spread, py + (b - 0.5) * spread, size, size)
      }
    }
    ctx.lineWidth = active ? 1.7 : index % 6 ? 0.74 : 1.12
    ctx.globalAlpha = active ? 1 : 0.36 + 0.41 * heat + 0.09 * cos(index * 0.28)
    ctx.stroke()
    if (active || index % 3 === 0) {
      ctx.lineWidth = active ? 6 : 4
      ctx.globalAlpha = active ? 0.2 : 0.075 + 0.09 * heat
      ctx.stroke()
    }
    ctx.globalAlpha = 1
  }

  window.drawTime = function drawTime(ctx, w, h, s, m, t, dt, eco) {
    const start = w * 0.08,
      width = w * 0.84
    const x = start + width * s.time,
      y = h * (0.37 + 0.34 * s.y)
    const rail = h * (h < 611 ? 0.712 : 0.728)
    const N = Math.round(clamp(width / (eco ? 8.6 : 6.5), 74, eco ? 165 : 235))
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    glow(ctx, w * 0.51, h * 0.5, width * 0.81, h * 0.34, '23,168,126', 0.15)
    glow(
      ctx,
      x * 0.5 + start * 0.5,
      h * 0.515,
      width * s.time * 0.64 + 1,
      h * 0.19,
      '255,117,55',
      0.14,
    )
    glow(
      ctx,
      (w - start + x) * 0.5,
      h * 0.49,
      width * (1 - s.time) * 0.65 + 1,
      h * 0.19,
      '26,226,144',
      0.13,
    )
    glow(ctx, x, h * 0.515, width * 0.24, h * 0.32, '255,152,49', 0.22)
    for (let i = 0; i <= N; i++) {
      const u = i / N
      section(ctx, s, u, start + width * u, h, width, i, false)
    }
    section(ctx, s, s.time, x, h, width, N, true)
    if (s.echo) {
      const past = s.echo,
        px = start + width * past.time,
        py = h * (0.37 + 0.34 * past.y)
      const cyan = '114,179,255'
      const arc = Math.min(h * 0.15, Math.abs(x - px) * 0.32)
      for (let i = 0; i < 29; i++) {
        const v = i / 28
        ctx.beginPath()
        for (let j = 0; j <= 90; j++) {
          const q = j / 90
          const bend =
            arc * sin(q * Math.PI) * (0.7 * cos(v * TAU + t) + 0.3 * sin(q * TAU * 2 + t + v * 4))
          ctx.lineTo(px + q * (x - px), py + (y - py) * q + bend)
        }
        ctx.strokeStyle = 'rgba(' + cyan + ',.31)'
        ctx.lineWidth = 0.86
        ctx.stroke()
      }
      section(ctx, { ...s, ...past }, past.time, px, h, width, N, true)
      glow(ctx, px, h * 0.51, 24, h * 0.28, cyan, 0.57)
      stroke(ctx, px, h * 0.33, px, rail, '#bbeaff', 1.7)
      glow(ctx, px, py, 63, 63, cyan, 0.93)
      disc(ctx, px, py, 8, '#c4fcff')
      disc(ctx, px, py, 17, '#abfaff', 1)
      disc(ctx, px, py, 28 + 5 * sin(t * 2), '#6be8ff94', 1)
    }
    // Time ticks along the full phrase.
    stroke(ctx, start, rail, start + width, rail, '#a1ccb460')
    stroke(ctx, start, rail, x, rail, '#ffd784e0')
    ctx.fillStyle = '#dfe5da'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'top'
    ctx.font = '11px monospace'
    const count = width < 550 ? 32 : 128
    for (let i = 0; i <= count; i++) {
      const px = start + (width * i) / count,
        major = i % (count / 8) === 0
      stroke(ctx, px, rail, px, rail - (major ? 9 : 4), major ? '#fffadaae' : '#b7ecd953', 0.9)
      if (h >= 735 && i % (count / 4) === 0) ctx.fillText((i * 8) / count + 's', px, rail + 6)
    }
    glow(ctx, x, h * 0.52, 15, h * 0.26, '255,178,67', 0.42)
    const cursor = gradient(ctx, x, h * 0.28, x, rail, ['#ffd78500', '#ffdea9', '#fff2b3', '#ffe99f'])
    stroke(ctx, x, h * 0.28, x, rail, cursor, 1.35)
    disc(ctx, x, rail, 3.3, '#ffcf78')
    beacon(ctx, x, y, clamp(w * 0.008, 7, 14), t, s.active)
    ctx.restore()
  }
})()
