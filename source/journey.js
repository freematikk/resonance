// The traveling score belongs to this page. A room reset only reinitializes its
// own instrument. Transient pointer state and scheduled notes never cross doors.
const Journey = (() => {
  let hand = null
  const restFlight = (dir = 1, y = 0.19) => ({
    x: -0.91 * dir,
    dir,
    y,
    ratio: 1,
    moving: false,
    dragging: false,
  })
  const emptyHome = () => ({ age: -1, holding: false, charge: 0, played: false })
  const defaultPath = () =>
    Array.from({ length: 129 }, (_, i) => {
      const a = (TAU * i) / 128
      return { x: 0.5 + 0.364 * sin(a), y: 0.547 - 0.084 * sin(a * 2) - 0.049 * cos(a) }
    })
  function reset(j, room) {
    switch (room) {
      case 13:
        j.gap = 130
        j.pulses = []
        break
      case 14:
        j.veil = 0.29
        break
      case 15:
        j.lastDirection = 1
        j.speed = 72
        j.fly = restFlight()
        break
      case 16:
        j.scatter = 0
        j.focus = { x: 0.5, y: 0.5 }
        break
      case 17:
        j.path = defaultPath()
        j.lag = 3
        j.rate = 2
        break
      case 18:
        j.shadow = 0.41
        j.width = 0.146
        break
      case 19:
        j.city = City.create()
        break
      case 20:
        j.home = emptyHome()
        break
    }
  }
  function create() {
    const j = {
      pair: [2, 8],
      merge: 0,
      blend: 0.5,
      light: 0.5,
      transpose: 1,
      beat: 0,
      reset: 0,
      singers: Array.from({ length: 4 }, () => ({ x: 0.5, y: 0.5, level: 1 })),
    }
    for (let n = 13; n <= 20; n++) reset(j, n)
    return j
  }
  function capture(s) {
    const j = s.journey
    j.pair = s.pair.slice()
    j.blend = s.x
    j.transpose = 2 ** (s.x - 0.5)
    j.light = 1 - s.y
    j.merge = s.fusion.mix
    j.chord = { joined: s.fusion.joined, mix: j.merge, x: s.x, y: s.y }
  }
  function restore(s) {
    const a = s.journey.chord
    if (!a) return
    s.x = a.x
    s.y = a.y
    s.fusion.joined = a.joined
    s.fusion.mix = a.mix
    if (a.joined) for (const b of s.fusion.bodies) b.u = 0.5
    Confluence.tick(s, 0)
  }
  function enter(s) {
    const j = s.journey
    hand = null
    j.reset++
    j.pulses = []
    j.fly = restFlight(j.fly.dir, j.fly.y)
    j.home.holding = false
    j.home.age = -1
    j.home.charge = 0
    if (s.room === 19 || !j.city.layers?.length) City.tick(s, 0, 0, 0, 0)
    place(s)
  }
  function pulse(j) {
    // Each call owns its original distance, even if the cliff moves again.
    if (j.pulses.length < 6 && !(j.pulses.at(-1)?.age < 0.14)) j.pulses.push({ age: 0, gap: j.gap })
  }
  function sling(j, dir) {
    const f = j.fly
    f.x = -dir * clamp(Math.abs(f.x), 0.83, 1.065)
    j.lastDirection = dir
    f.dir = dir
    f.moving = true
    f.dragging = false
  }
  function launch(j) {
    if (j.home.age >= 0) return
    j.home.holding = false
    j.home.age = 0
    j.home.charge = Math.max(0.25, j.home.charge)
    j.home.played = true
    j.reset++
  }
  function action(s) {
    const j = s.journey
    switch (s.room) {
      case 13:
        pulse(j)
        break
      case 14:
        j.veil = j.veil >= 0.5 ? 0 : 1
        break
      case 15:
        sling(j, j.fly.x <= 0 ? 1 : -1)
        break
      case 16:
        j.scatter = j.scatter >= 0.5 ? 0 : 1
        j.focus = { x: 0.5 + 0.33 * j.scatter, y: 0.5 }
        break
      case 17:
        j.lag = (j.lag % 4) + 1
        break
      case 18:
        j.shadow = j.shadow === 0 ? 0.5 : 0
        j.width = Math.min(j.width, 0.15)
        break
      case 19:
        reset(j, 19)
        City.tick(s, 0, 0, 0, 0)
        break
      case 20:
        if (j.home.age < 0) launch(j)
        else {
          j.home.age = -1
          j.home.charge = 0
          j.reset++
        }
        break
    }
  }

  // Arc-length resampling keeps the singers spaced even on hurried strokes.
  function fit(points) {
    const a = [...points],
      lengths = [0]
    for (let i = 1; i < a.length; i++)
      lengths.push(lengths.at(-1) + Math.hypot(a[i].x - a[i - 1].x, a[i].y - a[i - 1].y))
    if (lengths.at(-1) < 0.04) return null
    const closed = Math.hypot(a.at(-1).x - a[0].x, a.at(-1).y - a[0].y) < 0.07
    let k = 1
    const p = Array.from({ length: 129 }, (_, i) => {
      const d = (lengths.at(-1) * i) / 128
      while (k < a.length - 1 && lengths[k] < d) k++
      const f = (d - lengths[k - 1]) / (lengths[k] - lengths[k - 1] || 1)
      return { x: a[k - 1].x * (1 - f) + a[k].x * f, y: a[k - 1].y * (1 - f) + a[k].y * f }
    })
    if (closed) p[128] = { ...p[0] }
    return closed ? p : p.concat(p.slice(0, -1).reverse())
  }
  function point(path, u) {
    const k = (u - Math.floor(u)) * (path.length - 1),
      i = Math.floor(k),
      f = k - i
    const a = path[i],
      b = path[i + 1] || a
    return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f }
  }
  function place(s) {
    const j = s.journey
    for (let i = 0; i < 4; i++) {
      const beat = s.room === 20 && j.home.age >= 0 ? j.home.age * 2 - 24 : j.beat
      const u = (beat - i * j.lag) / 16
      const p = point(j.path, u)
      const x = 0.2 + i * 0.2
      const cover = clamp((abs(j.shadow - x) - j.width + 0.035) / 0.07)
      const singing = s.room === 17
      j.singers[i] = {
        x: singing ? p.x : s.room === 18 ? x : x * 0.47 + p.x * 0.53,
        y: singing
          ? p.y
          : s.room === 18
            ? 0.552 + 0.058 * sin(i * 1.64 + 1.1) + 0.18 * (p.y - 0.5)
            : p.y,
        level: singing ? 1 : cover,
        u,
      }
    }
  }
  function pen(s, on) {
    if (s.room !== 17) return
    if (on && !hand) {
      const { x, y } = s.journey.singers[0]
      pointer(s, 'down', { u: x, v: y, id: -1 })
      hand.pen = { u: x, v: y, id: -1 }
    } else if (!on && hand?.pen) pointer(s, 'up', hand.pen)
  }
  function hold(s, on) {
    const j = s.journey
    if (s.room !== 20 || j.home.age >= 0) return
    if (on) j.home.holding = true
    else if (j.home.holding) launch(j)
  }
  function cancel(s) {
    hand = null
    if (s.room === 20 && s.journey.home.holding) {
      s.journey.home.holding = false
      s.journey.home.charge = 0
    }
    if (s.room === 15 && s.journey.fly.dragging)
      s.journey.fly = restFlight(s.journey.fly.dir, s.journey.fly.y)
  }
  function pointer(s, type, p) {
    const j = s.journey,
      start = type === 'down',
      end = type === 'up'
    if (type === 'cancel') return cancel(s)
    if (start)
      hand = { ...p, gap: j.gap, path: [], walk: 0, turn: 0, last: p.u, side: p.u < 0.5 ? -1 : 1 }
    if (!hand) return
    const dx = p.u - hand.u,
      dy = p.v - hand.v
    switch (s.room) {
      case 13: {
        j.gap = clamp(hand.gap + (dx * hand.side * 200) / 0.28, 40, 240)
        if (end) pulse(j)
        break
      }
      case 14:
        j.veil = clamp((p.v - 0.35) / 0.36)
        break
      case 15: {
        const f = j.fly
        f.dragging = true
        f.moving = false
        f.ratio = 1
        const dir = abs(dx) > 0.04 ? Math.sign(dx) : -hand.side
        f.dir = dir
        // The gesture aims the trail. The comet pulls back on its launcher
        // instead of teleporting across the sky at release.
        f.x = -dir * (0.86 + 0.185 * clamp(abs(dx) * 1.8))
        f.aim = clamp(p.u)
        if (Math.hypot(dx, dy) > 0.02) {
          j.speed = 20 + 75 * clamp(abs(dx) * 1.8)
          f.y = clamp(abs(p.v - 0.5) * 1.55, 0.1, 0.38)
        }
        if (end) sling(j, dir)
        break
      }
      case 16: {
        j.focus = { x: clamp(p.u), y: clamp(p.v) }
        j.scatter = clamp(Math.hypot(p.u - 0.5, p.v - 0.5) * 3)
        break
      }
      case 17: {
        const last = hand.path.at(-1)
        if (!last || Math.hypot(last.x - p.u, last.y - p.v) > 0.004) {
          hand.path.push({ x: clamp(p.u, 0.045, 0.955), y: clamp(p.v, 0.32, 0.64) })
          if (hand.path.length > 512) hand.path = hand.path.filter((_, i) => !(i % 2))
          j.path = fit(hand.path) || j.path
        }
        break
      }
      case 18:
        j.shadow = clamp(p.u)
        j.width = Math.min(0.28, 0.095 + 0.19 * clamp((p.v - 0.28) / 0.44))
        break
      case 19:
        hand.turn += (p.u - hand.last) * 3.95
        hand.last = p.u
        hand.walk = clamp(-dy / 0.19, -1, 1)
        break
      case 20:
        if (start) hold(s, true)
        if (end) hold(s, false)
        break
    }
    if (end) {
      if (s.room === 19) City.tick(s, 0, hand.turn, 0, 0)
      hand = null
    }
  }
  function tick(s, dt, dx, dy, side = 0) {
    const j = s.journey
    j.beat += dt * j.rate
    switch (s.room) {
      case 13:
        j.gap = clamp(j.gap + (dx - dy) * dt * 105, 40, 240)
        for (const p of j.pulses) {
          if (p.audioAt !== undefined && Music.ctx)
            p.age = Math.max(0, Music.ctx.currentTime - p.audioAt)
          else if (p.started) p.age += dt
          p.started = true
        }
        j.pulses = j.pulses.filter((p) => p.age < (p.gap * 2) / 343 + 0.7)
        break
      case 14:
        j.veil = clamp(j.veil + (dx + dy) * dt * 0.75)
        break
      case 15: {
        const f = j.fly
        j.speed = clamp(j.speed - dy * dt * 49, 20, 95)
        if (!f.moving && dx) sling(j, dx)
        if (f.moving) {
          // One horizontal unit represents 80 m. Positive radial velocity
          // means recession from the listener, lowering the observed pitch.
          f.x += (dt * f.dir * j.speed) / 80
          const radial = (j.speed * f.dir * f.x) / Math.hypot(f.x, f.y)
          f.ratio = 343 / (343 + radial)
          if (abs(f.x) > 1.35) j.fly = restFlight(-f.dir, f.y)
        }
        break
      }
      case 16:
        if (dx || dy) {
          j.scatter = clamp(j.scatter + (dx - dy) * dt * 0.78)
          j.focus = { x: 0.5 + 0.333 * j.scatter, y: 0.5 }
        }
        break
      case 17:
        if (hand?.pen) {
          hand.pen.u = clamp(hand.pen.u + dx * dt * 0.38, 0.045, 0.955)
          hand.pen.v = clamp(hand.pen.v + dy * dt * 0.29, 0.32, 0.64)
          pointer(s, 'move', hand.pen)
        } else j.rate = clamp(j.rate + (dx - dy) * dt * 1.2, 1.2, 3.5)
        break
      case 18:
        j.shadow = clamp(j.shadow + dx * dt * 0.5)
        j.width = clamp(j.width + dy * dt * 0.18, 0.095, 0.285)
        break
      case 19:
        City.tick(
          s,
          dt,
          dx * dt * 1.74 + (hand?.turn || 0),
          clamp((hand?.walk || 0) - dy, -1, 1),
          side,
        )
        if (hand) hand.turn = 0
        break
      case 20: {
        const a = j.home
        if (a.holding) a.charge = clamp(a.charge + dt * 0.8)
        if (a.age >= 0) {
          a.age += dt
          if (a.age >= 32) {
            a.age = -1
            a.charge = 0
          }
        }
        break
      }
    }
    place(s)
  }
  return { create, enter, reset, capture, restore, action, hold, pen, pointer, cancel, tick, point }
})()
