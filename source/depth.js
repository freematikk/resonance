// Gesture routing for the deeper interactions. Each instrument owns its
// short-lived simulation, while the host owns navigation and the audio graph.
const Depth = (() => {
  const get = (s) =>
    ({
      1: window.Waves,
      2: window.Waves,
      3: window.Passage,
      6: window.Refraction,
      8: window.Passage,
      9: window.Refraction,
    })[s.room]
  let track = null
  function enter(s) {
    track = null
    Object.assign(s, {
      active: false,
      echo: null,
      duet: -1,
      braid: 0,
      other: null,
      hand: null,
      planetIndex: -1,
      grab: -1,
      gravity: [2, 3, 5, 7],
      spin: [0, 0, 0, 0],
      planetPoints: [],
      starPoints: [],
      dive: -1,
      diveDepth: 0,
      diveAge: 0,
      visited: -1,
      ignorePaint: false,
      trail: [],
    })
    get(s)?.enter(s)
  }
  function actions(s) {
    if (s.room === 4) {
      s.echo = s.echo ? null : { time: s.time, y: s.y, rate: -0.5, age: 0 }
    } else if (s.room === 5) {
      s.duet = s.duet < 0 ? (s.branch + 1) % 3 : -1
    } else if (s.room === 7) {
      if (s.grab >= 0) s.grab = -1
      else {
        s.planetIndex = ((s.planetIndex ?? -1) + 1) % 4
        s.grab = s.planetIndex
      }
    } else if (s.room === 10) {
      dive(s, s.dive === -1 ? Math.floor(s.time * 16) % 16 : -1)
    } else
      get(s)?.pointer(s, 'strike', {
        x: s.x,
        y: s.y,
        u: 0.08 + 0.84 * s.x,
        v: 0.37 + 0.34 * s.y,
        id: -1,
      })
  }
  function dive(s, i) {
    s.dive = i
    if (i >= 0) {
      s.visited = i
      s.diveAge = 0
      const point = s.memories[i]
      s.x = point.x
      s.y = point.y
      s.insidePath = (point.path || [{ x: s.x, y: s.y }]).slice()
      s.origin = point.room || 0
    }
  }
  function nearest(points, p, limit) {
    let pick = -1
    points.forEach(([x, y], i) => {
      const d = Math.hypot(x - p.u * innerWidth, y - p.v * innerHeight)
      if (d < limit) {
        pick = i
        limit = d
      }
    })
    return pick
  }
  function begin(s, p) {
    s.ignorePaint = false
    // Remember the pair before aim() selects the lane under the pointer.
    if (s.room === 5) s.branchPair = [s.branch, s.duet]
    if (s.room === 7) {
      s.grab = nearest(s.planetPoints, p, Math.max(26, innerHeight * 0.033))
      if (s.grab >= 0) {
        s.planetIndex = s.grab
        s.ignorePaint = true
      }
    }
    if (s.room === 10 && s.dive < 0) {
      const i = nearest(s.starPoints, p, Math.max(16, innerWidth * 0.012))
      if (i >= 0) {
        s.ignorePaint = true
        dive(s, i)
      }
    }
  }
  function pointer(s, type, p) {
    if (type === 'down') {
      track = { ...p, branch: s.branch, age: 0 }
      s.trail = []
      if (s.room === 5) {
        const [lead, other] = s.branchPair
        track.partner = s.branch === lead ? other : s.branch === other ? lead : -1
        s.duet = track.partner
      }
    }
    if (s.room === 5 && type === 'move' && track) {
      s.duet = track.branch === s.branch ? track.partner : track.branch
    }
    if (s.room === 4 && type === 'move' && s.echo && track) {
      s.echo.rate = (p.x < track.x ? 1 : -1) * (0.12 + 1.75 * abs(p.x - track.x))
    }
    if (s.room === 7 && s.grab >= 0 && type === 'move') {
      const dx = p.u * innerWidth - s.sun[0],
        dy = p.v * innerHeight - s.sun[1]
      const k = s.grab
      const n = clamp(Math.round(1 + (8 * Math.hypot(dx, dy)) / s.sun[2]), 1, 9)
      s.gravity[k] = n
      const a = Math.atan2(dy, dx)
      s.spin[k] = a - k * 1.9 - 0.23 - s.travel * TAU
      s.hand = [p.u * innerWidth, p.v * innerHeight]
    }
    if (type === 'up' || type === 'cancel') {
      if (s.room === 7) {
        s.grab = -1
        s.hand = null
      }
      track = null
      s.ignorePaint = false
    }
    get(s)?.pointer(s, type, p)
  }
  function tick(s, dt) {
    if (track) track.age += dt
    if (s.room === 4 && s.echo) {
      s.echo.age += dt
      s.echo.time = (1 + s.echo.time + (dt * s.echo.rate) / 8) % 1
    }
    if (s.room === 5) {
      if (s.duet === s.branch) s.duet = -1
      s.braid += ((s.duet >= 0 ? 1 : 0) - s.braid) * (1 - exp(-dt * 5))
      if (s.duet >= 0) s.other = s.duet
    }
    if (s.room === 10) {
      s.diveDepth += ((s.dive >= 0 ? 1 : 0) - s.diveDepth) * (1 - exp(-dt * 4.8))
      s.diveAge += dt
      if (s.dive >= 0 && !s.active && s.insidePath.length > 1) {
        const p = (0.5 - 0.5 * cos(s.diveAge * 1.6)) * (s.insidePath.length - 1),
          n = Math.floor(p),
          a = s.insidePath[n],
          b = s.insidePath[n + 1] || a
        s.x = a.x + (b.x - a.x) * (p - n)
        s.y = a.y + (b.y - a.y) * (p - n)
      }
    }
    get(s)?.tick(s, dt)
  }
  function play(s, m, voice) {
    get(s)?.play(s, m, voice)
    if (s.room === 4 && s.echo) {
      const past = Music.describe({ ...s, ...s.echo })
      const pan = 0.84 * cos(s.echo.time * TAU)
      voice('past', past.hz, 0.133 * past.energy, pan, 0.94, 0.04, 0.09)
      voice('past-octave', past.hz * 2, 0.06 * past.brightness, -pan, 0.9)
      voice(
        'difference',
        Math.max(42, abs(past.hz - m.hz)),
        0.033 * clamp(abs(past.hz - m.hz) / 45),
        0,
        0.8,
        0.14,
        0.1,
      )
    }
    if (s.room === 5 && s.duet >= 0) {
      const b = Music.describe({ ...s, branch: s.duet }),
        p = b.phase
      const pulse = [exp(-2.5 * p), 0.65 + 0.35 * sin(p * Math.PI), exp(-1.8 * p)][s.duet]
      const slot = 'duet' + s.duet + '-' + (b.step % 2)
      const pan = b.step % 2 ? -0.65 : 0.65
      voice(slot, b.hz, 0.158 * pulse, pan, 0.95, 0.03, 0.028)
      voice(slot + 'color', b.hz * [2.01, 1.5, 2][s.duet], 0.061 * pulse * pulse, -pan, 0.8)
      // A shared attack gives the two independent phrases one rhythmic accent.
      voice(slot + 'join', m.hz * 1.5, 0.044 * pulse * exp(-4 * m.phase), pan, 0.89)
    }
    if (s.room === 7 && s.grab >= 0) {
      const planet = m.orbits[s.grab]
      voice('caught', planet.hz, 0.09, cos(planet.angle) * 0.75, 0.93)
      voice('caughtBell', planet.hz * (1 + planet.beats / 8), 0.05, -cos(planet.angle) * 0.75, 0.8)
    }
    if (s.room === 10 && s.diveDepth > 0.01) {
      const root = m.phrase[s.visited],
        k = s.diveDepth
      const pan = sin(s.diveAge * 0.8)
      voice('world-low', root / 2, 0.132 * k, pan * 0.44, 0.93, 0.13, 0.15)
      voice('world-high', m.hz, 0.078 * k, 2 * s.x - 1, 0.85, 0.12, 0.09)
      voice(
        'world-ring',
        root * 1.5,
        k * 0.075 * (0.58 + 0.42 * cos(s.diveAge * 2.1)),
        pan,
        0.99,
        0.072,
        0.12,
      )
      voice('world-echo', root * 3, k * 0.037 * (1 - s.y), -pan, 0.98)
    }
  }
  return { enter, actions, begin, pointer, tick, play }
})()
