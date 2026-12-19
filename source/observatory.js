// 11D · Observatory. Reconstruct a three-dimensional constellation from
// an opening composition, then project from the listener's moving camera.
;(() => {
  const { min, max, hypot, atan2 } = Math
  const amber = '255,205,130',
    ice = '77,203,255',
    indigo = '140,114,247'
  const hue = [amber, ice, ice, indigo, amber, ice, amber, '75,249,208', indigo, '243,162,246']
  const pairs = [
    [1, 2],
    [1, 3],
    [2, 4],
    [3, 5],
    [3, 4],
    [4, 8],
    [5, 8],
    [5, 6],
    [6, 9],
    [8, 9],
    [8, 7],
    [7, 10],
    [9, 10],
    [4, 7],
  ]
  // screen x, y, optical depth, apparent radius (fraction of the short side)
  const landscape = [
    [0.087, 0.478, 14, 0.062],
    [0.195, 0.604, 11, 0.071],
    [0.285, 0.415, 10, 0.079],
    [0.363, 0.621, 12, 0.063],
    [0.414, 0.302, 15, 0.061],
    [0.59, 0.308, 14, 0.059],
    [0.638, 0.621, 9, 0.076],
    [0.5, 0.492, 7.8, 0.101],
    [0.729, 0.428, 11, 0.076],
    [0.868, 0.562, 12, 0.092],
  ]
  const portrait = [
    [0.16, 0.391, 14, 0.08],
    [0.117, 0.542, 11, 0.078],
    [0.498, 0.389, 10, 0.09],
    [0.186, 0.67, 12, 0.072],
    [0.83, 0.388, 15, 0.081],
    [0.872, 0.516, 14, 0.072],
    [0.637, 0.511, 9, 0.084],
    [0.379, 0.525, 7.8, 0.099],
    [0.503, 0.661, 11, 0.08],
    [0.815, 0.659, 12, 0.087],
  ]
  const zero = () => ({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0 })
  const angle = (x) => atan2(sin(x), cos(x))
  const distance = (o, c) => hypot(o.x - c.x, o.y - c.y, o.z - c.z)
  const rgb = (hue, a) => 'rgba(' + hue + ',' + a + ')'
  function layout(g, w, h) {
    g.w = w
    g.h = h
    g.f = min(w * 0.846, h * 1.17)
    g.mx = w * 0.5
    g.my = h * 0.521
    const compact = w / h < 1.19
    const unit = compact ? min(w, h * 0.527) : h
    g.bodies = (compact ? portrait : landscape).map(([u, v, z, r], j) => {
      if (!compact && h < 630) v = 0.519 + (v - 0.519) * 0.86
      if (compact && h < 692) v = 0.545 + (v - 0.545) * 0.9
      const radius = r * unit * (compact ? 1 : clamp(w / h / 1.52, 0.87, 1.05))
      return {
        id: j + 1,
        x: ((w * u - g.mx) * z) / g.f,
        y: ((g.my - h * v) * z) / g.f,
        z,
        r: (radius * z) / g.f,
      }
    })
    g.camera = zero()
    g.transition = null
    g.destination = 0
    g.home = true
    g.hit = []
  }
  function basis(g) {
    const { yaw, pitch } = g.camera
    g.cy = cos(yaw)
    g.sy = sin(yaw)
    g.cp = cos(pitch)
    g.sp = sin(pitch)
  }
  function project(g, o) {
    const dx = o.x - g.camera.x,
      dy = o.y - g.camera.y,
      dz = o.z - g.camera.z
    const side = dx * g.cy - dz * g.sy,
      ahead = dx * g.sy + dz * g.cy
    const depth = ahead * g.cp + dy * g.sp,
      altitude = dy * g.cp - ahead * g.sp
    const scale = g.f / max(0.075, depth)
    return { x: g.mx + scale * side, y: g.my - scale * altitude, depth, scale, side, altitude }
  }
  function listen(s) {
    const g = s.sky
    basis(g)
    s.links = g.bodies
      .map((o) => {
        const p = project(g, o),
          d = distance(o, g.camera)
        const gain =
          ((0.9 + (0.1 * p.depth) / max(0.1, d)) * clamp((25 - d) / 7)) / (1 + (d / 4.3) ** 2)
        const pan = clamp((p.side * 1.28) / hypot(d, 0.5), -1, 1)
        return { id: o.id, gain, pan }
      })
      .sort((a, b) => b.gain - a.gain)
    // Keep the explicitly chosen partner during the flight, even if we
    // pass another sculpture en route. Audio always follows true distance.
    const order = s.links.map((l) => l.id)
    g.focus = g.destination || order.find((id) => id !== g.pin)
    const first = g.pin || g.focus
    const second = g.focus === first ? order.find((id) => id !== first) : g.focus
    s.pair = [first, second]
    s.x = clamp(0.5 + g.camera.x / 24 + 0.28 * sin(g.camera.yaw))
    s.y = clamp(0.5 - g.camera.z / 38 - 0.2 * sin(g.camera.pitch))
  }
  function arrive(s) {
    s.sky = { pin: 0, drag: null, velocity: 0, age: 0 }
    layout(s.sky, innerWidth, innerHeight)
    listen(s)
  }
  function fly(s, id) {
    const g = s.sky,
      start = { ...g.camera },
      end = zero()
    if (id) {
      const o = g.bodies[id - 1]
      const dx = o.x - start.x,
        dy = o.y - start.y,
        dz = o.z - start.z
      const d = distance(o, start)
      // Approach from within this world's own region, so a nearer light
      // on the same line of sight can't drown out the chosen instrument.
      const gap = min(...g.bodies.filter((b) => b !== o).map((b) => distance(b, o)))
      const back = min(gap * 0.38, 1.85, (g.f * o.r) / min(g.w * 0.3, g.h * 0.194))
      // Use the approach bearing so that a visit from behind stays behind.
      const yaw = d > 0.1 ? atan2(dx, dz) : start.yaw
      const pitch = d > 0.1 ? atan2(dy, hypot(dx, dz)) : start.pitch
      end.x = o.x - back * sin(yaw) * cos(pitch)
      end.y = o.y - back * sin(pitch)
      end.z = o.z - back * cos(yaw) * cos(pitch)
      end.yaw = yaw
      end.pitch = pitch
    }
    end.yaw = start.yaw + angle(end.yaw - start.yaw)
    g.destination = id
    g.home = !id
    g.transition = {
      start,
      end,
      time: 0,
      duration: clamp(0.56 + distance(start, end) * 0.075, 0.63, 1.57),
    }
    g.velocity = 0
    listen(s)
  }
  function pointer(s, type, p) {
    const g = s.sky
    if (type === 'down') {
      g.drag = { x: p.u, y: p.v, yaw: g.camera.yaw, id: p.id, moving: false, thrust: 0 }
      return
    }
    const drag = g.drag
    if (!drag || p.id !== drag.id) return
    if (type === 'move') {
      const x = p.u - drag.x,
        y = drag.y - p.v
      if (hypot(x * g.w, y * g.h) > 7) drag.moving = true
      if (drag.moving) {
        g.home = false
        g.destination = 0
        g.transition = null
        g.camera.yaw = drag.yaw + x * 4.5
        drag.thrust = clamp(y * 5.5, -1, 1)
      }
    } else {
      if (type === 'up' && !drag.moving) {
        const u = p.u * g.w,
          v = p.v * g.h
        const pick =
          p.v > 0.12 &&
          p.v < 0.78 &&
          g.hit.find(
            ({ x, y, r, labelWidth }) =>
              hypot(x - u, y - v) < max(23, r * 1.16) ||
              (abs(x - u) < labelWidth / 2 && abs(v - y - r - 10) < 11),
          )
        fly(s, pick && pick.id !== g.destination ? pick.id : 0)
      }
      g.drag = null
    }
  }
  function tick(s, dt, dx = 0, dy = 0) {
    const g = s.sky
    if (g.w !== innerWidth || g.h !== innerHeight) layout(g, innerWidth, innerHeight)
    g.age += dt
    const c = g.camera
    if (dx || dy) {
      g.transition = null
      g.destination = 0
      g.home = false
      c.yaw += dx * dt * 1.57
    }
    if (g.transition) {
      const tr = g.transition
      tr.time += dt
      const f = clamp(tr.time / tr.duration),
        q = f * f * (3 - 2 * f)
      for (const key in tr.end) c[key] = tr.start[key] + (tr.end[key] - tr.start[key]) * q
      if (f >= 1) g.transition = null
    } else if (!g.home && !g.destination) {
      const thrust = clamp((g.drag?.thrust || 0) - dy, -1, 1)
      g.velocity += (thrust * 5.7 - g.velocity) * (1 - exp(-dt * 11))
      basis(g)
      // Gentle pitch assistance lets two-axis steering follow worlds at
      // different heights. The player always controls forward speed and yaw.
      let steer = 0,
        best = 0.31
      for (const o of g.bodies) {
        const p = project(g, o)
        if (p.depth < 0.9) continue
        const slope = abs(p.side / p.depth) + 0.06 * abs(p.altitude / p.depth)
        if (slope < best) {
          best = slope
          steer = atan2(p.altitude, p.depth)
        }
      }
      const correction = thrust > 0 && best < 0.31 ? steer : -c.pitch * 0.27
      c.pitch = clamp(c.pitch + correction * (1 - exp(-dt * 2.9)), -0.67, 0.67)
      const amount = g.velocity * dt
      c.x = clamp(c.x + amount * g.sy * g.cp, -14, 14)
      c.z = clamp(c.z + amount * g.cy * g.cp, -5, 22)
      c.y = clamp(c.y + amount * g.sp, -7, 7)
    }
    listen(s)
  }
  function action(s) {
    const g = s.sky
    if (!g.pin) {
      g.pin = g.focus
      fly(s, 0)
    } else {
      listen(s)
      enter(12)
    }
  }

  // Bake a star cloud once. Thin parallax layers and physical foreground
  // stars move independently of this distant light.
  function galaxy() {
    const tile = document.createElement('canvas')
    tile.width = 1096
    tile.height = 665
    const c = tile.getContext('2d')
    c.globalCompositeOperation = 'lighter'
    const random = randomSeed(3294)
    for (let i = 0; i < 380; i++) {
      const u = random()
      const x = u * 1100,
        y = 363 + 62 * sin(7 * u + 0.42) + (random() - 0.5) * 135
      const r = 16 + random() ** 3 * 168
      glow(
        c,
        x,
        y,
        r * 1.7,
        r,
        u < 0.28 ? ice : u > 0.74 ? '182,91,219' : indigo,
        0.014 + random() * 0.014,
      )
    }
    for (let i = 0; i < 20060; i++) {
      const u = random(),
        d = (random() - 0.5) * random() ** 2
      const x = u * 1100,
        y = 363 + 61 * sin(7 * u + 0.42) + d * 327 + sin(u * 29) * 14
      const r = 0.18 + random() ** 6 * 0.82
      c.fillStyle = rgb(random() > 0.86 ? amber : '154,205,255', random() * 0.48)
      c.fillRect(x, y, r, r)
    }
    return tile
  }
  let cloud
  const stars = dust
    .slice(0, 2300)
    .map(([x, y, z, q]) => ({ x: (x - 0.5) * 45, y: (y - 0.5) * 22, z: z * 42 - 10, q }))
  function backdrop(c, g, t, eco) {
    cloud ||= galaxy()
    const { w, h, camera: cam } = g
    c.globalCompositeOperation = 'lighter'
    const tx = 0.07 * w * sin(cam.yaw) + w * 0.002 * cam.x
    c.drawImage(cloud, -w * 0.14 - tx, -h * 0.1 + h * 0.15 * cam.pitch, w * 1.28, h * 1.23)
    c.fillStyle = '#c9e1ff'
    for (let i = 0; i < (eco ? 1160 : stars.length); i++) {
      const star = stars[i],
        p = project(g, star)
      if (p.depth < 0.56 || p.x < 0 || p.x > w || p.y < 0 || p.y > h) continue
      const b = star.q
      const size = clamp(0.39 + 0.012 * p.scale * b, 0.4, 2.8)
      c.globalAlpha = (0.36 + 0.34 * sin(t * 0.56 + i) + 0.27 * b) * clamp(p.depth - 0.56)
      c.fillRect(p.x, p.y, size, size)
      if (b > 0.91) glow(c, p.x, p.y, size * 8, size * 8, ice, 0.53)
    }
    c.globalAlpha = 1
  }
  function bridge(c, g, a, b, t, strong) {
    const p0 = project(g, a),
      p1 = project(g, b)
    if (min(p0.depth, p1.depth) < 0.48) return
    const x = p0.x,
      y = p0.y,
      X = p1.x,
      Y = p1.y
    const dx = X - x,
      dy = Y - y
    const len = hypot(dx, dy)
    if (len > g.w * 2) return
    const bow = (a.id % 2 ? 1 : -1) * 0.21
    const cx = (X + x) / 2 + dy * bow,
      cy = (Y + y) / 2 - dx * bow
    for (let i = -1; i < 2; i++) {
      const offset = i * 0.034
      c.beginPath()
      c.moveTo(x, y)
      c.quadraticCurveTo(cx + dy * offset, cy - dx * offset, X, Y)
      c.strokeStyle = rgb(
        strong ? amber : hue[b.id - 1],
        (i === 0 ? 0.29 : 0.11) * (strong ? 1.78 : 1),
      )
      c.lineWidth = i === 0 ? 0.96 : 0.68
      c.stroke()
    }
    for (let i = 0; i < 7; i++) {
      const u = (t * 0.112 + a.id * 0.314 + b.id * 0.721 - i * 0.009 + 1) % 1,
        v = 1 - u
      const ex = x * v * v + 2 * u * v * cx + u * u * X,
        ey = y * v * v + 2 * u * v * cy + u * u * Y
      const alpha = (1 - i / 7) * sin(u * Math.PI)
      c.fillStyle = rgb(strong ? amber : '185,222,255', alpha)
      c.fillRect(ex - 0.73, ey - 0.73, i ? 1.25 : 2, i ? 1.25 : 2)
      if (!i) glow(c, ex, ey, 9, 9, hue[b.id - 1], alpha * 0.8)
    }
  }
  function draw(c, w, h, s, m, t, dt, eco) {
    const g = s.sky
    backdrop(c, g, t, eco)
    for (const [i, j] of pairs) bridge(c, g, g.bodies[i - 1], g.bodies[j - 1], t, false)
    if (g.pin && g.pin !== g.focus) bridge(c, g, g.bodies[g.pin - 1], g.bodies[g.focus - 1], t, true)
    const worlds = []
    let nearest
    for (const o of g.bodies) {
      const p = project(g, o)
      if (o.id === g.focus) nearest = p
      if (p.depth < 0.27) continue
      // Taper magnification for close viewpoints, keeping the complete
      // instrument visible while the stars continue past the listener.
      const projected = o.r * p.scale,
        limit = min(h * 0.197, w * 0.327)
      const r =
        projected < limit * 0.66
          ? projected
          : limit * (1 - 0.34 * exp((0.66 - projected / limit) / 0.34))
      if (p.x < -r || p.x > w + r || p.y < -r || p.y > h + r) continue
      worlds.push({ ...p, r, id: o.id, labelWidth: 0 })
    }
    worlds.sort((a, b) => b.depth - a.depth)
    for (const obj of worlds) {
      const { id, x, y, r, depth } = obj
      const pinned = id === g.pin,
        focus = id === g.focus
      const gain = s.links.find((l) => l.id === id).gain
      c.save()
      c.globalCompositeOperation = 'source-over'
      const edge = clamp((abs(x / w - 0.5) - 0.16) * 6)
      const topShade = 1 - 0.78 * edge * clamp((0.385 - y / h) * 10)
      const baseShade = 1 - 0.84 * clamp((y / h - 0.707) * 6)
      c.globalAlpha = clamp((depth - 0.27) * 1.6) * topShade * baseShade
      glow(c, x, y, r * 1.52, r * 1.52, '0,1,11', 0.85)
      c.globalCompositeOperation = 'lighter'
      glow(c, x, y, r * 2.33, r * 2.33, hue[id - 1], 0.14 + 0.12 * gain)
      c.save()
      WorldArt.draw(c, id, x, y, r, t, eco, gain)
      c.restore()
      if (pinned || focus) {
        const colour = pinned ? amber : '169,224,255'
        c.lineWidth = 1.15
        c.strokeStyle = rgb(colour, pinned ? 0.91 : 0.57)
        for (let j = 0; j < 4; j++) {
          const b = t * 0.12 + (TAU * j) / 4
          c.beginPath()
          c.arc(x, y, r * 1.12, b, b + (pinned ? 0.77 : 0.32))
          c.stroke()
        }
      }
      c.restore()
    }
    c.globalCompositeOperation = 'source-over'
    g.hit = worlds.reverse()
    const labels = []
    const tiny = w < 660 || h < 530
    for (const obj of g.hit) {
      const { x, y, r, id } = obj
      const yy = y + r + (tiny ? 10 : 14)
      if (
        yy > h * 0.748 ||
        yy < h * 0.24 ||
        (yy < h * 0.365 && abs(x / w - 0.5) > 0.2) ||
        r < 10 ||
        x < 16 ||
        x > w - 16
      )
        continue
      const focus = id === g.focus,
        pin = id === g.pin
      const font = tiny ? 10 : clamp(h * 0.014, 11, 14)
      c.font = '500 ' + font + 'px Text, sans-serif'
      const name = WorldArt.names[id]
      const tag =
        id +
        'D' +
        (pin ? '  ·  Pinned' : !tiny && (w > 1040 || focus || r > h * 0.12) ? '  ' + name : '')
      const length = c.measureText(tag).width
      if (labels.some((l) => abs(l.x - x) < (l.width + length) / 2 + 7 && abs(l.y - yy) < font * 1.4))
        continue
      if (worlds.some((o) => o.id !== id && hypot(o.x - x, o.y - yy) < o.r * 1.06 + font)) continue
      labels.push({ x, y: yy, width: length })
      obj.labelWidth = length
      c.fillStyle = pin || focus ? '#ffdc9f' : '#d8e4ffdf'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.strokeStyle = '#040616a8'
      c.lineWidth = 3
      c.strokeText(tag, x, yy)
      c.fillText(tag, x, yy)
    }
    // The nearest voice remains locatable after passing through the cluster.
    if (nearest && !worlds.some((o) => o.id === g.focus) && !g.home) {
      const sign = nearest.side < 0 ? -1 : 1
      const X = sign < 0 ? 24 : w - 24
      c.beginPath()
      c.moveTo(X - sign * 6, h * 0.52 - 8)
      c.lineTo(X, h * 0.52)
      c.lineTo(X - sign * 6, h * 0.52 + 8)
      c.lineWidth = 1.6
      c.strokeStyle = '#ffdfac'
      c.stroke()
      glow(c, X, h * 0.52, 28, 28, amber, 0.34)
    }
  }
  window.Observatory = { enter: arrive, tick, pointer, action, draw }
})()
