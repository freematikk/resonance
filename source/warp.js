// Flight uses one continuous throttle. Moving at a constant rate in square
// root of speed gives both the early and late part of the climb time to read.
const Warp = (() => {
  const rise = 10.5,
    brake = 2.7,
    start = Math.sqrt(8),
    range = 10 - start
  const speedAt = (q) => (q === 1 ? 100 : q === 0 ? 8 : (start + range * q) ** 2)
  const levelAt = (v) => clamp((sqrt(v) - start) / range)
  function enter(s) {
    s.warp = {
      push: 0,
      speed: 1 + 7 * (1 - s.y),
      phase: 0,
      age: 0,
      blend: 0,
      steer: s.x,
      bank: 0,
      run: 0,
      flow: 0,
      course: 0,
    }
  }
  function aim(s, v) {
    // The original throttle occupies the middle third. The strip above it
    // doubles speed at each stop until the 100x limit.
    let octave = clamp((0.37 - v) / 0.0475, 0, Math.log2(100 / 8))
    if (abs(octave - Math.round(octave)) < 0.065) octave = Math.round(octave)
    s.warp.push = levelAt(8 * 2 ** octave)
  }
  function toggle(s) {
    const w = s.warp
    w.push = w.push > 0.999 ? 0 : 1
    s.y = 0
    s.passage.arm = true
  }
  function hold(s) {
    const w = s.warp
    w.push = w.run
    s.y = clamp((8 - w.speed) / 7)
  }
  function tick(s, dt, dy) {
    const w = s.warp
    if (dy) {
      if (w.run > 0 || w.push > 0 || (dy < 0 && s.y <= 0)) {
        // Use current speed rather than a pending destination so release
        // holds the speed you see, and braking cancels an automatic climb.
        w.push = clamp(w.run - (dy * dt) / (dy < 0 ? rise : brake))
        s.y = 0
      } else s.y = clamp(s.y + dt * dy * 0.47)
    }
    const old = w.speed
    if (w.push === 0 && w.run === 0) {
      w.speed = 1 + 7 * (1 - s.y)
    } else if (old < 8 && w.push > 0) {
      w.speed = Math.min(8, old + dt * 5)
    } else {
      w.run = clamp(w.push, w.run - dt / brake, w.run + dt / rise)
      w.speed = speedAt(w.run)
    }
    w.blend = w.run
    const velocity = (old + sqrt(old * w.speed) + w.speed) / 3
    s.travel += dt * velocity
    // The audible pulse gently joins the sustained chord. The architecture
    // and near-field traffic continue to accelerate independently of it.
    w.phase += dt * Math.min(velocity, 8 + 2 * w.blend)
    w.flow += dt * (Math.min(velocity, 8) * 0.068 + velocity / 18)
    w.course += dt * (Math.min(velocity, 8) + Math.max(0, velocity - 8) * 0.157)
    w.age += dt
    w.steer += (s.x - w.steer) * (1 - exp(-dt * 5))
    w.bank += dt * (0.11 + 0.24 * w.blend + 0.49 * (w.steer - 0.5))
  }

  const colors = [
    ['48,208,255', '71,92,255', '114,255,218', '194,133,255'],
    ['255,157,55', '250,67,53', '255,236,132', '59,173,255'],
    ['255,76,162', '139,77,255', '255,168,122', '111,222,255'],
  ]
  const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
  // A single vanishing point for the sun, chevrons and warp aperture.
  function view(s, width, h) {
    const w = s.warp,
      steer = s.x * 2 - 1,
      f = Math.min(width * 0.74, h * 0.88)
    const p = s.passage,
      k = p.clock,
      q = smooth((w.run - 0.35) / 0.65)
    const x = width * (0.5 + 0.196 * steer) + f * 0.069 * sin(0.18 * k + p.spin)
    const y = h * (0.495 + 0.12 * (1 - s.y)) + f * 0.054 * cos(0.16 * k)
    const bank = steer * 0.41 + 0.19 * sin(k * 0.4)
    const X = width * (0.5 + 0.17 * (2 * w.steer - 1)) + f * 0.054 * sin(w.bank * 1.7)
    const Y = h * (0.535 + 0.036 * cos(w.bank * 1.95))
    return {
      x: x + q * (X - x),
      y: y + q * (Y - y),
      bank: bank + q * (steer * 0.24 + 0.08 * sin(w.bank * 2) - bank),
    }
  }

  // Each pair of inward-pointing tips has a fixed place in the tunnel.
  // Projection makes the closest ones sweep past the viewer. Broad tails
  // preserve their direction when the distance per frame gets large.
  function traffic(c, width, h, s, eco) {
    const w = s.warp,
      p = s.passage,
      q = w.run
    const { x, y, bank } = view(s, width, h)
    const route = p.index,
      zenith = route === 1
    const amount = p.inside * (zenith ? 1 : smooth(q * 1.9))
    if (amount < 0.005) return
    const f = Math.min(width * 0.87, h * 0.93)
    const [light, , hot, cool] = colors[route]
    c.save()
    c.translate(x, y)
    c.rotate(bank)
    c.globalCompositeOperation = 'lighter'
    c.globalAlpha = amount
    c.lineJoin = 'round'
    // Long perspective rails make the passing distances easy to judge.
    const lanes = zenith ? 4 : route === 0 ? 3 : 6
    const advance = w.flow
    const head = Math.floor(advance)
    const turn = zenith ? 0 : w.bank * 0.7
    const ink = (rgb, a) => 'rgba(' + rgb + ',' + a + ')'
    function vShape(r, half, height, offset) {
      c.beginPath()
      c.moveTo(-half, -r - height - offset)
      c.lineTo(0, -r - offset)
      c.lineTo(half, -r - height - offset)
    }
    for (let side = 0; side < lanes; side++) {
      c.save()
      const angle = zenith
        ? Math.PI * (side >> 1) + (side % 2 ? 1 : -1) * 0.52
        : (side * TAU) / lanes + turn
      c.rotate(angle)
      const hue = zenith ? light : side % 2 ? cool : light
      for (const sign of [-1, 1]) {
        const v = sign * (zenith ? 0.31 : 0.235)
        stroke(c, v * f * 0.13, -f * 0.13, v * f * 1.5, -f * 1.5, ink(hue, 0.08 + 0.13 * q), 1)
      }
      for (let j = 8; j >= 0; j--) {
        // The arrows race into the sun while the stars rush past you.
        const z = 0.22 + j + (advance - head)
        const r = (f * 0.8) / z
        if (r > Math.hypot(width, h) * 0.76) continue
        const faded = clamp((z - 0.22) / 0.69) * clamp((8.3 - z) / 2.7)
        const inner = f * (0.128 - 0.048 * q)
        const opacity =
          faded * clamp((r - inner) / (f * 0.063)) * (0.8 + 0.2 * cos((j - head) * 2.12))
        if (opacity < 0.01) continue
        const half = r * (zenith ? 0.33 : 0.24)
        const height = r * (zenith ? 0.21 : 0.15)
        const thickness = Math.max(1, r * (0.012 + 0.012 * q))
        const exposure = r * Math.min(0.68, (0.024 + 0.052 * (w.speed / 20)) / z)
        c.globalAlpha = amount * opacity
        // Tapered surfaces and a second edge behind the illuminated nose.
        for (const sign of [-1, 1]) {
          const edge = half * sign
          c.beginPath()
          c.moveTo(0, -r)
          c.lineTo(edge, -r - height)
          c.lineTo(edge * (1 + exposure / r), -r - height - exposure)
          c.lineTo(0, -r - exposure)
          c.closePath()
          c.fillStyle = ink(hue, 0.097 + 0.067 * q)
          c.fill()
          stroke(c, edge, -r - height, edge * 1.4, -(r + height) * 1.4, ink(hue, 0.33), 0.94)
        }
        vShape(r, half, height, 0)
        c.lineWidth = thickness * 4
        c.strokeStyle = ink(hue, 0.09)
        c.stroke()
        c.lineWidth = thickness
        c.strokeStyle = ink(hue, 0.78)
        c.stroke()
        c.lineWidth = Math.max(1, thickness * 0.37)
        c.strokeStyle = ink('255,247,223', 0.96)
        c.stroke()
        vShape(r, half * 1.042, height * 1.042, r * 0.047)
        c.lineWidth = 1
        c.strokeStyle = ink(hot, 0.58)
        c.stroke()
        glow(c, 0, -r, r * 0.126, r * 0.08, hot, 0.65)
      }
      c.globalAlpha = amount
      c.restore()
    }
    // Closest traffic streams from the same center. Star trails lengthen
    // continuously with velocity. The blur is integrated along each path.
    c.globalAlpha = amount
    const length = 88,
      count = eco ? 320 : 540
    for (let j = 0; j < count; j++) {
      const [a, b, d, l] = dust[j + 3450]
      const z = (length * a + length - (s.travel % length)) % length
      if (z < 1.25) continue
      const r = (f * (5 + 16 * b)) / z
      if (r > Math.hypot(width, h) * 0.9) continue
      const theta = TAU * d + turn * 0.2
      const dx = r * cos(theta),
        dy = r * sin(theta)
      const span = Math.min(0.85, (0.28 + w.speed * (0.057 + 0.085 * l)) / (z + 0.05 * w.speed))
      const alpha =
        (0.14 + 0.6 * l ** 3) * clamp((length - z) / 21) * clamp((r / f - 0.125 + 0.04 * q) * 10)
      const col = j % 4 === 0 ? cool : j % 2 ? hot : light
      stroke(c, dx, dy, dx * (1 - span), dy * (1 - span), ink(col, alpha), 0.5 + l * 1.3)
      if (l > 0.89) glow(c, dx, dy, 4 + 4 * q, 4 + 4 * q, col, 0.63 * alpha)
    }
    c.restore()
  }
  function draw(c, width, h, s, m, t, dt, eco) {
    const w = s.warp
    // Keep the original route readable all the way to the late warp entry.
    const mix = smooth((w.run - 0.48) / 0.51)
    if (mix < 1) drawFlight(c, width, h, s, m, t, dt, eco)
    if (mix > 0) aperture(c, width, h, s, eco, mix)
    traffic(c, width, h, s, eco)
  }
  function aperture(c, width, h, s, eco, mix) {
    const w = s.warp
    const route = s.passage.index
    const [ice, shade, flare, cold] = colors[route]
    const steer = 2 * w.steer - 1,
      focus = w.blend
    const f = Math.min(width * 0.94, h * 0.95)
    const dist = s.travel,
      roll = w.bank
    const { x, y } = view(s, width, h)
    const core = f * (0.028 + 0.034 * focus + 0.009 * sin(roll * 2.6))
    const scale = Math.hypot(width, h) * 0.8
    c.save()
    c.globalAlpha = mix
    c.globalCompositeOperation = 'source-over'
    c.fillStyle = '#020412'
    c.fillRect(0, 0, width, h)
    c.globalCompositeOperation = 'lighter'
    glow(c, x, y, f * 1.03, f * 0.73, shade, 0.32)
    glow(c, x, y, f * 0.52, f * 0.45, ice, 0.24)
    // Map a moving shell to the view. The camera advances through the same
    // depth field as the flakes, threads and braided light carried by it.
    const sections = eco ? 38 : 58,
      rings = []
    const twist = route === 0 ? 1.65 : route === 1 ? -0.8 : 1.02
    for (let j = 0; j <= sections; j++) {
      const u = j / sections
      const radius = core * 0.82 + scale * u ** 2.75
      const z = 240 / (1 + 19 * u ** 2.75)
      const a = roll + twist * (1 - u) ** 2 + 0.19 * sin(roll * 1.69 + u * 4)
      rings.push({
        u,
        radius,
        z,
        a,
        x: x + radius * (0.25 * sin(a * 2 + u * 2) - steer * 0.23),
        y: y + radius * (0.19 * cos(a * 1.37 + u * 2.23)),
        wave: 0.64 + 0.36 * cos((dist + z) * 0.072),
      })
    }
    function trace(col, alpha, weight) {
      c.lineWidth = weight
      c.strokeStyle = 'rgba(' + col + ',' + alpha + ')'
      c.stroke()
    }
    // Route-specific shells fold over the distant aperture. Their depth
    // spacing grows with speed to keep motion legible on a small screen.
    const spokes = eco ? 84 : 132
    for (let n = 0; n < 15; n++) {
      const z = 14 + ((n * 19 + 285 - (dist % 285)) % 285)
      const R = core * 0.59 + (f * 14) / z
      const turn = roll + 0.003 * z
      const opacity = clamp((299 - z) / 99) * clamp((z - 14) / 40) * 0.19
      c.beginPath()
      for (let j = 0; j <= spokes; j++) {
        const a = (TAU * j) / spokes
        const shape =
          route === 0
            ? 1 + 0.32 * sin(a * 3 + turn * 3)
            : route === 1
              ? 1 + 0.077 * cos(8 * a)
              : 1 + 0.28 * cos(6 * a + turn)
        const radius = R * shape
        c.lineTo(x + radius * cos(a + turn), y + radius * sin(a + turn))
      }
      trace(n % 3 ? ice : cold, opacity, 0.85)
    }
    // Luminous rivers bend with the route. Their crests travel toward the
    // viewer along the actual depth coordinate, not a screen-space scroll.
    const groups = [5, 8, 6][route],
      strands = eco ? 16 : 24
    const tracks = []
    for (let g = 0; g < groups; g++) {
      const base = (TAU * g) / groups
      const col = g % 4 === 1 ? cold : g % 2 ? flare : ice
      const lane = rings.map(({ u, radius, z, a, x, y, wave }) => {
        const b = base + a + 0.23 * sin(base * 2.1 + 5 * u + roll)
        const fold =
          route === 0
            ? 0.56 * sin(5 * u + base * 2 + roll)
            : route === 1
              ? 0.12 * sin(base + u * 3)
              : 0.38 * cos(6.65 * u + roll)
        const theta = b + fold
        const width =
          (0.056 + 0.29 * u) * (0.65 + 0.35 * sin(g + 5 * u + roll)) * (route === 1 ? 0.62 : 1)
        const r = radius * (1 + 0.065 * wave)
        const co = cos(theta),
          si = sin(theta)
        return [x + r * co, y + r * si, -r * si * width, r * co * width, wave]
      })
      tracks.push(lane)
      for (let j = 0; j < strands; j++) {
        const q = (j / (strands - 1)) * 2 - 1
        c.beginPath()
        for (let n = 0; n <= sections; n++) {
          const [px, py, dx, dy, v] = lane[n]
          const k = q * (0.62 + 0.38 * v) + 0.19 * sin(q * 4 + n * 0.21 + roll)
          c.lineTo(px + dx * k, py + dy * k)
        }
        const hot = j === 0 || j === strands - 1
        trace(j % 5 === 0 ? shade : col, hot ? 0.69 : 0.16 + 0.19 * (1 - abs(q)), hot ? 1.4 : 0.75)
        if (j % 5 === 0) trace(col, 0.065, 8)
      }
    }
    // Moving dashes on the crests. Interpolation keeps the leading edges
    // attached to the continuous ribbons even when frame times vary.
    for (let j = 0; j < (eco ? 100 : 204); j++) {
      const [u, q, b, d] = dust[j + 1090]
      const z = ((u * 228 + 228 - (dist % 228)) % 228) + 12
      const k = sections * ((240 / z - 1) / 19) ** (1 / 2.75)
      const start = Math.floor(k)
      if (start >= sections - 1) continue
      const line = tracks[j % groups]
      const v = (q - 0.5) * 1.38
      const span = (0.27 + 1.25 * d + focus * 1.4) * (k / sections)
      c.beginPath()
      for (let a = 0; a < 4; a++) {
        const t = Math.min(sections - 0.001, k + (span * a) / 3)
        const n = Math.floor(t),
          r = t - n
        const A = line[n],
          B = line[n + 1]
        c.lineTo(
          (A[0] + A[2] * v) * (1 - r) + (B[0] + B[2] * v) * r,
          (A[1] + A[3] * v) * (1 - r) + (B[1] + B[3] * v) * r,
        )
      }
      trace(b > 0.61 ? '255,244,224' : flare, (0.26 + 0.59 * b) * clamp(k / 16), 0.67 + 1.37 * d)
    }
    // Individual stars leave longer exposure trails at higher velocity.
    const travel = dist % 211
    const count = eco ? 1020 : 1620
    for (let j = 0; j < count; j++) {
      const [a, b, q, l] = dust[j + 1550]
      const z = (211 * a + 211 - travel) % 211
      if (z < 2) continue
      const theta = TAU * b + roll * 0.38 + twist * z * 0.003
      const r = (f * (2.7 + 43 * q)) / z
      const dx = r * cos(theta),
        dy = r * sin(theta)
      const X = x + dx,
        Y = y + dy
      if (X < 0 || X > width || Y < 0 || Y > h) continue
      const fade = clamp((211 - z) / 56) * clamp((r - core * 0.84) / core) * (0.17 + 0.73 * l * l)
      const tail = (1 + (0.043 + 0.088 * l) * w.speed) / z
      const len = Math.min(0.74, tail / (1 + tail))
      const col = j % 7 === 0 ? cold : j % 4 === 0 ? flare : ice
      stroke(
        c,
        X,
        Y,
        X - dx * len + dy * len * 0.08,
        Y - dy * len - dx * len * 0.08,
        'rgba(' + col + ',' + fade + ')',
        0.46 + l * 1.25,
      )
      if (l > 0.92) glow(c, X, Y, 6, 6, col, fade * 0.82)
    }
    // The dark aperture gives the eye a stable destination. Rings shear
    // and flatten as you bank, with separate silhouettes for each route.
    glow(c, x, y, core * 4.3, core * 4.3, ice, 0.68)
    glow(c, x, y, core * 2.6, core * 2.6, flare, 0.7)
    c.translate(x, y)
    c.rotate(0.26 * steer + 0.15 * sin(roll * 2))
    const rim = core * (0.92 + 0.08 * sin(roll * 3))
    for (let j = 0; j < 16; j++) {
      const r = rim * (1.03 + 0.04 * j + 0.008 * j * j)
      c.beginPath()
      c.ellipse(0, 0, r, r * (0.95 - 0.034 * j), roll * 0.6 + j * 0.047, 0, TAU)
      trace(j % 3 ? ice : flare, 0.64 - 0.031 * j, j % 5 === 0 ? 1.45 : 0.64)
    }
    glow(c, 0, 0, f * 0.53, core * 0.15, flare, 0.94)
    c.globalCompositeOperation = 'source-over'
    disc(c, 0, 0, rim, 'rgba(2,2,19,' + (0.52 + 0.47 * focus) + ')')
    c.globalCompositeOperation = 'lighter'
    disc(c, 0, 0, rim, 'rgba(255,244,237,.98)', 1.6)
    for (let j = 0; j < 32; j++) {
      const r = rim * (1.34 + 0.065 * j)
      c.beginPath()
      c.ellipse(0, 0, r, r * (0.072 + j * 0.002), 0, 0, Math.PI)
      trace(j % 3 ? flare : ice, 0.54 - j * 0.014, j % 8 ? 0.79 : 1.8)
    }
    glow(c, 0, 0, rim * 0.21, rim * 0.21, cold, 0.68)
    disc(c, 0, 0, 1.48, '#ffffff')
    c.restore()
    c.save()
    c.globalAlpha = mix
    c.fillStyle = gradient(c, 0, 0, 0, h, [
      '#020410ec',
      '#03061795',
      '#02051400',
      '#02051448',
      '#020412f4',
    ])
    c.fillRect(0, 0, width, h)
    c.restore()
  }
  return { enter, aim, toggle, hold, tick, draw, view }
})()
