const $ = (id) => document.getElementById(id)
const canvas = $('world'),
  c = canvas.getContext('2d', { alpha: false })
const svg = (d, extra = '') =>
  '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + d + '"/>' + extra + '</svg>'
const speaker = svg('M3 10v4m4-8v12m5-16v20m5-15v10m4-8v6')
const icons = [
  svg('M2 12h20', '<circle cx="12" cy="12" r="2.2" fill="currentColor"/>'),
  svg('m2 12 10-7 10 7-10 7zM7 8.5l10 7m0-7-10 7'),
  svg('m3 7 9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10'),
  svg('M12 6v6l4 2M3 8l-1 5 5-1M2 13a10 10 0 1 1 3 6'),
  svg(
    'M2 12h18m-16 0C12 12 10 4 18 4m-14 8c8 0 6 8 14 8',
    '<circle cx="20" cy="4" r="1.7"/><circle cx="21" cy="12" r="1.7"/><circle cx="20" cy="20" r="1.7"/>',
  ),
  svg('M12 2l9 15H3zM12 22 3 7h18z'),
  svg(
    'M2 12a10 6 0 1 0 20 0 10 6 0 1 0-20 0 M12 2a5 10 0 1 0 0 20 5 10 0 1 0 0-20',
    '<circle cx="12" cy="12" r="1.5" fill="currentColor"/>',
  ),
  svg(
    'M12 2 22 8 20 18 12 22 3 17 2 7zM12 7l5 3-1 5-5 2-4-3 1-5zM12 2v5m5 3 5-2m-6 7 4 3m-9-1 1 5M7 14l-4 3m5-8L2 7',
  ),
  svg('M12 2 22 12 12 22 2 12zM12 2l5 10-5 10-5-10zM2 12h20M12 2v20'),
  svg(
    'M2 13C3 1 21 0 20 12c-1 8-12 8-12 1 0-4 5-5 6-2M22 11C21 23 3 24 4 12c1-8 12-8 12-1 0 4-5 5-6 2',
  ),
  svg(
    'M2 12Q12 -1 22 12Q12 25 2 12Z',
    '<circle cx="12" cy="12" r="3.6"/><circle cx="5" cy="5" r="1.2"/><circle cx="19" cy="19" r="1.2"/>',
  ),
  '<svg aria-hidden="true" viewBox="0 0 24 24"><ellipse cx="9" cy="12" rx="6" ry="9" transform="rotate(-27 9 12)"/><ellipse cx="15" cy="12" rx="6" ry="9" transform="rotate(27 15 12)"/></svg>',
  ...Galleries.icons.map((path) => svg(path)),
]
const arrow = svg('M2 12h20M7 7l-5 5 5 5m10-10 5 5-5 5')
const move = svg('M2 12h20M7 7l-5 5 5 5m10-10 5 5-5 5M12 2v20M8 6l4-4 4 4M8 18l4 4 4-4')
function sineIcon(hz) {
  const points = Array.from(
    { length: 65 },
    (_, i) => i + ' ' + (10 - 7 * sin((((i * TAU) / 64) * hz) / 110)).toFixed(2),
  )
  return (
    '<svg viewBox="0 0 64 20" aria-hidden="true"><polyline points="' +
    points.join(' ') +
    '"/></svg>'
  )
}
const rooms = [
  {
    title: 'The Line',
    desc: 'Move right for a higher pitch and tighter waves.',
    label: 'Frequency',
    hint: 'Tap or flick the line',
    keys: '← →',
    lesson:
      'A single sine wave. Move along one axis to change its frequency. Watch the waves get closer together as the pitch rises. Flick to send a pair of pulses toward the ends. They meet again and sound a harmonic. A faster flick excites a higher one.',
    draw: drawLine,
  },
  {
    title: 'The Plane',
    desc: 'Move right to raise gold’s pitch, up to raise blue’s.',
    label: 'Gold wave',
    hint: 'Tap to plant ripples · Drag to listen',
    keys: 'Arrow keys',
    lesson:
      'Control two frequencies at once. The ripples overlap, sometimes reinforcing each other and sometimes cancelling out. Tap to plant up to four fading notes. Move between them to find quiet pockets.',
    draw: drawPlane,
  },
  {
    title: 'The Room',
    desc: 'Walk into a light to hear it from inside.',
    label: 'Nearest voice',
    hint: 'Drag sideways to turn, up to walk',
    keys: 'WASD + ← →',
    lesson:
      'Drag sideways to turn. Drag up or down and hold to walk. Arrow keys turn and walk, A and D sidestep. Each light sings from a fixed place. The readout shows how far to turn to face the nearest light.',
    draw: drawSpace,
  },
  {
    title: 'Time',
    desc: 'Scrub eight seconds. Drag up for a brighter tone.',
    label: 'Playhead',
    hint: 'Drag to freeze',
    keys: 'Space to pause or play',
    lesson:
      'The glowing rings trace a note changing over eight seconds. Scrub left or right to freeze it. Move up to add brighter overtones. Watch the loops grow more intricate. Press play or Space to resume. Split time leaves a second voice moving backward. Drag to stretch the second clock or change its direction.',
    draw: drawTime,
  },
  {
    title: 'Branches',
    desc: 'Three versions of one phrase. Right raises pitch.',
    label: 'Lead note',
    hint: 'Drag across paths to mix',
    keys: '↑ ↓',
    lesson:
      'Tap Glass for bells, Tide for slow swells or Ember for warm pulses. Each bead is one note. Each path keeps the same eight-second clock. Move left or right to transpose it. Drag between two paths to hear both. Tap a name to separate them.',
    draw: drawBranches,
  },
  {
    title: 'The Fold',
    desc: 'Move right for longer echoes. Up raises pitch.',
    label: 'Echo spacing',
    hint: 'Hold to split the mirrors',
    keys: 'Arrow keys',
    lesson:
      'The mirrors repeat your movement. Every pluck bounces between the left and right channels. Slide slowly from one edge to the other and listen for the space opening up. Hold and drag to send a chain of harmonized echoes through the mirrors.',
    draw: drawFold,
  },
  {
    title: 'Orbits',
    desc: 'Raise the tempo by moving up. Right lifts all four notes.',
    label: 'Orbit time',
    hint: 'Catch a planet and move its orbit',
    keys: 'Arrow keys',
    lesson:
      'The four planets play 2, 3, 5 and 7 times per orbit. Each marker sounds a note. Listen for the instant all four rhythms meet again. Catch a planet and drag it farther out to give it more beats. E catches or releases the next planet. While caught, arrow keys change the beat count.',
    draw: drawOrbits,
  },
  {
    title: 'Flight',
    desc: 'Steer for pitch. Climb past 8× to enter warp.',
    label: 'Flight speed',
    hint: 'Choose a lane · Push up',
    keys: 'Arrow keys',
    lesson:
      'The tunnel stretches into the distance. Each gate sends sound past your ears. Climb to speed up the pulses, then pull down to slow them down. Push up in the left, middle or right lane to enter a new flight path. Pull fully down to surface. Keep climbing past 8× to turn the pulses into a chord and stretch the stars into rivers of light. Release the arrow keys to hold your speed. Space holds the current speed during acceleration. Tap Warp or press E to reach 100×, then Cruise or E to ease back to 8×. This number measures travel through the artwork. It has no physical units.',
    draw: Warp.draw,
  },
  {
    title: 'The Prism',
    desc: 'Bring eight voices into tune at the center.',
    label: 'Detuning',
    hint: 'Hold the center to enter',
    keys: 'Arrow keys',
    lesson:
      'This is a moving projection of a four-dimensional shape with eight vertices. The four pairs of voices split as you turn it. At the center each pair sings in unison. Move up to widen the stereo field. Hold at the center to enter the shape, then turn to isolate a voice. Release to return.',
    draw: drawPrism,
  },
  {
    title: 'Genesis',
    desc: 'Your movements return as a song. Draw to rewrite it.',
    label: 'Loop note',
    hint: 'Draw a melody or tap a star',
    keys: 'Arrow keys',
    lesson:
      'The last movements you made in other rooms become a sixteen-note constellation. Each star plays in turn. Hold to write over the glowing star and play a higher melody. Right raises pitch. Up makes notes brighter. Release to hear your loop. Tap a star to enter its soundscape and retrace its original gesture. Drag inside to change that note.',
    draw: drawCosmos,
  },
  {
    title: 'Observatory',
    desc: 'Fly closer to bring a world’s music forward.',
    hint: 'Tap a world to fly closer',
    keys: 'Arrows to fly',
    label: 'Nearest voice',
    lesson:
      'Ten worlds share one sky. The three strongest voices reach you in stereo. Tap one to fly toward it, or drag sideways to turn and up or down to travel. Empty sky brings you home. Pin a world with E or the Pin button. Choose another and press E again to take the pair into Confluence.',
    draw: Observatory.draw,
  },
  {
    title: 'Confluence',
    desc: 'Pull two worlds together to enter their music.',
    hint: 'Drag together',
    keys: 'E to merge',
    label: 'First voice',
    lesson:
      'Choose two different worlds. Pull either toward the other, use two fingers, or press Merge. Their pitches settle into a chord. Steer sideways to transpose it and shift the balance. Move up to reveal higher harmonics and travel faster. Change either world as you fly. E merges or separates the pair.',
    draw: Confluence.draw,
  },
  ...Galleries.rooms,
]
let w, h, dpr
// Rooms 1, 2, 4 and 5 use normalized axes. In the chamber, x and z are
// coordinates on the floor and yaw is the camera's heading in radians.
const s = { volume: 0.32, playing: false, muted: false }
// A volatile score. No gesture history leaves this page. A starter phrase
// supplies any empty places when visitors go straight to the last room.
const opening = [
  0.12, 0.39, 0.6, 0.78, 0.54, 0.28, 0.4, 0.66, 0.22, 0.46, 0.7, 0.93, 0.65, 0.51, 0.37, 0.19,
]
function newScore() {
  return opening.map((x, i) => ({ x, y: 0.52 + 0.32 * sin(i * 1.56) }))
}
s.memories = newScore()
s.journey = Journey.create()
let cursor = 0,
  lastGesture = null,
  stamp = 0
function tracePoint(x, y) {
  const prev = s.trail.at(-1)
  if (prev && Math.hypot(prev.x - x, prev.y - y) < 0.001) return false
  s.trail.push({ x, y })
  if (s.trail.length > 42) s.trail.shift()
  return true
}
function remember() {
  if (s.ignorePaint) return
  if (s.room === 10) {
    const i = s.dive >= 0 ? s.dive : Math.floor(s.time * 16) % 16
    tracePoint(s.x, s.y)
    s.memories[i] = { x: s.x, y: s.y, room: 10, path: s.trail.slice() }
    if (s.dive >= 0) {
      s.insidePath = s.trail.slice()
      s.origin = 10
    }
    return
  }
  let x = s.x,
    y = s.y
  if (s.room === 3) {
    x = (s.x + 8) / 16
    y = (s.z + 8) / 16
  }
  if (s.room === 4) x = s.time
  if (s.room === 5) y = 0.2 + s.branch * 0.3
  const moved = tracePoint(x, y)
  if (
    lastGesture &&
    lastGesture.room === s.room &&
    (elapsed - stamp < 0.25 || Math.hypot(lastGesture.x - x, lastGesture.y - y) < 0.085)
  ) {
    // Finish the current stroke even when it is too short for a new note.
    if (moved && s.trail.length > 1) {
      const previous = s.memories[(cursor + 15) % 16]
      if (previous.room === s.room) previous.path = s.trail.slice()
    }
    return
  }
  lastGesture = { room: s.room, x, y }
  stamp = elapsed
  s.memories[cursor] = { x, y, room: s.room, path: s.trail.slice() }
  cursor = (cursor + 1) % 16
}
const keys = new Set()
// Preserve even a tap that starts and ends between animation frames.
const taps = new Set()
let pointer = null,
  walking = 0,
  before = 0,
  elapsed = 0
// The new rooms share their own controls. Keep 5D's branch selection independent.
const connected = () =>
  s.room === 11 ? Observatory : s.room === 12 ? Confluence : s.room >= 13 ? Journey : null
const touches = new Map()
let savedPair = [2, 8],
  transition = null
const pairSelectors = [$('pairA'), $('pairB')]
function syncPair() {
  pairSelectors.forEach((el, i) => {
    el.value = String(s.pair[i])
  })
}
pairSelectors.forEach((el, i) => {
  WorldArt.names
    .slice(1)
    .forEach((name, j) => el.add(new Option(j + 1 + 'D · ' + name, String(j + 1))))
  el.onchange = () => {
    listen()
    const id = Number(el.value)
    if (s.pair[1 - i] === id) s.pair[1 - i] = s.pair[i]
    s.pair[i] = id
    savedPair = s.pair.slice()
    syncPair()
    el.blur()
  }
})
const nav = document.querySelector('nav')
const paths = [0, 1, 2].map((branch) => {
  const btn = document.createElement('button')
  btn.textContent = Music.describe({ room: 5, branch, x: 0.5, time: 0 }).name
  btn.onclick = () => {
    listen()
    s.branch = branch
    s.duet = -1
  }
  $('paths').append(btn)
  return btn
})
const picker = $('roomPicker')
picker.onchange = () => {
  picker.blur()
  enter(Number(picker.value))
}
const choices = rooms.map((r, i) => {
  const btn = document.createElement('button')
  btn.title = i + 1 + 'D · ' + r.title
  picker.add(new Option(btn.title, String(i + 1)))
  btn.setAttribute('aria-label', btn.title)
  btn.innerHTML = '<i>' + icons[i] + '</i>' + (i + 1) + 'D'
  if (i) nav.append(document.createElement('b'))
  nav.append(btn)
  const entry = document.createElement('button')
  entry.innerHTML = '<strong>' + (i + 1) + 'D</strong><span>' + r.lesson + '</span>'
  const name = document.createElement('b')
  name.textContent = r.title
  entry.lastChild.prepend(name)
  $('lessons').append(entry)
  btn.onclick = entry.onclick = () => {
    if ($('guide').open) $('guide').close()
    enter(i + 1)
  }
  return btn
})
// The entire strip fits on wide screens. On narrow ones, the active
// room stays within reach, with a native picker for longer jumps.
function revealRoom() {
  const el = choices[s.room - 1]
  if (el) nav.scrollLeft = el.offsetLeft + (el.offsetWidth - nav.clientWidth) / 2
}
nav.onwheel = (e) => {
  if (nav.scrollWidth > nav.clientWidth && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
    e.preventDefault()
    nav.scrollLeft += e.deltaY
  }
}
$('logo').innerHTML = Array.from(
  { length: 8 },
  (_, i) =>
    '<ellipse cx="22" cy="22" rx="10" ry="20" transform="rotate(' + (-48 + i * 14) + ' 22 22)"/>',
).join('')
$('speaker').innerHTML = speaker
$('full').innerHTML = svg('M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6')
$('help').innerHTML = svg('M12 11v6m0-10v.5', '<circle cx="12" cy="12" r="9.4"/>')
$('resetIcon').innerHTML = svg('M3 4v6h6M3 10a9 9 0 1 1 2 8')
$('nextIcon').innerHTML = svg('M1 12h21m-6-6 6 6-6 6')
$('close').innerHTML = svg('M5 5l14 14M19 5 5 19')
$('reset').onclick = () => {
  if (s.room === 10) s.memories = entryScore.map((p) => ({ ...p }))
  if (s.room >= 13) Journey.reset(s.journey, s.room)
  enter(s.room, true)
}
let entryScore = []
const eye = svg('M2 12Q12 -3 22 12Q12 27 2 12Z', '<circle cx="12" cy="12" r="3.3"/>')
$('immerse').innerHTML = eye
$('immerse').onclick = () => {
  tuner.toggle(false, false)
  const hidden = document.body.classList.toggle('immersive')
  $('immerse').title = hidden ? 'Show controls (I)' : 'Hide controls (I)'
  $('immerse').setAttribute('aria-label', $('immerse').title)
  $('immerse').innerHTML = hidden ? svg('M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6') : eye
}
$('next').onclick = () => enter((s.room % rooms.length) + 1)
// Chromium can suppress its compatibility click immediately after a fast
// canvas swipe. Complete a deliberate touch on the same button at lift-off.
// Cancel the compatibility click so a single tap never advances twice.
for (const btn of [$('next'), $('reset'), $('special')]) {
  btn.addEventListener(
    'touchend',
    (event) => {
      if (!event.cancelable || event.touches.length || event.changedTouches.length !== 1) return
      const touch = event.changedTouches[0]
      event.preventDefault()
      if (btn.contains(document.elementFromPoint(touch.clientX, touch.clientY))) btn.click()
    },
    { passive: false },
  )
}
$('help').onclick = () => {
  tuner.toggle(false, false)
  stop()
  $('guide').showModal()
}
$('close').onclick = () => $('guide').close()
$('full').hidden = !document.fullscreenEnabled
$('full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    notice('Fullscreen is unavailable here.')
  }
}
function notice(msg) {
  $('notice').textContent = msg
  setTimeout(() => ($('notice').textContent = ''), 3400)
}
function showClock() {
  $('clock').innerHTML = s.running ? svg('M8 6v12m8-12v12') : svg('M7 4l12 8-12 8z')
  $('clock').setAttribute('aria-label', s.running ? 'Freeze time' : 'Play time')
  $('clock').title = $('clock').getAttribute('aria-label')
}
$('clock').onclick = () => {
  listen()
  s.running = !s.running
  showClock()
}
function enter(room, resetting = false) {
  tuner.toggle(false, false)
  const from = s.room
  const crossing =
    from !== room &&
    from &&
    (from >= 11 || room >= 11) &&
    !matchMedia('(prefers-reduced-motion:reduce)').matches
  if (crossing) {
    const frame = document.createElement('canvas')
    frame.width = canvas.width
    frame.height = canvas.height
    frame.getContext('2d').drawImage(canvas, 0, 0)
    transition = { frame, age: 0 }
  } else transition = null
  if (from === 12) Journey.capture(s)
  const newPair = from === 11 && s.sky.pin && room === 12
  if (room === 12) {
    if (newPair) savedPair = s.pair.slice()
    s.pair = savedPair.slice()
    syncPair()
  }

  if (room === 10 && s.room !== 10) entryScore = s.memories.map((p) => ({ ...p }))
  stop()
  Object.assign(s, {
    room,
    x: room === 3 ? 0 : room === 2 ? 0.62 : 0.5,
    y: room === 2 ? 0.42 : 0.5,
    z: 6,
    yaw: 0,
    time: 0,
    travel: 0,
    branch: 1,
    running: true,
  })
  Depth.enter(s)
  connected()?.enter(s)
  if (room === 12 && !resetting && !newPair) Journey.restore(s)
  if (room >= 13) s.pair = s.journey.pair.slice()
  measured = sampleTime = 0
  if (eco !== lightRooms.has(room)) {
    eco = lightRooms.has(room)
    resize()
  }
  const r = rooms[room - 1]
  canvas.style.cursor = [3, 15, 19, 20].includes(room)
    ? 'grab'
    : [1, 13].includes(room)
      ? 'ew-resize'
      : room === 14
        ? 'ns-resize'
        : room === 17
          ? 'crosshair'
          : 'move'
  $('dimension').textContent =
    room >= 4 ? room + 'D · Artistic interpretation' : 'Dimension 0' + room
  $('title').textContent = r.title
  $('hint').innerHTML =
    (room === 1 || room === 4 ? arrow : move) +
    '<span id="instruction">' +
    r.hint +
    '</span>' +
    '<span class="shortcut">' +
    r.keys +
    '</span>'
  $('clock').hidden = room !== 4
  $('special').hidden = room < 13 && ![4, 5, 8, 10, 11, 12].includes(room)
  for (const el of pairSelectors) el.hidden = room !== 12
  $('paths').hidden = room !== 5
  showClock()
  $('nextName').textContent = room === rooms.length ? 'Back to 1D' : 'Next dimension'
  choices.forEach((el, i) =>
    i + 1 === room ? el.setAttribute('aria-current', 'step') : el.removeAttribute('aria-current'),
  )
  document.body.dataset.room = room
  document.body.classList.toggle('journey', room >= 13)
  picker.value = String(room)
  revealRoom()
  display(Music.describe(s))
  if (!matchMedia('(prefers-reduced-motion:reduce)').matches) {
    if (!crossing) canvas.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 410 })
    $('heading').animate(
      [
        { opacity: 0, transform: 'translateY(5px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 400 },
    )
  }
}
function audioUI() {
  tuner.report()
  $('audioText').hidden = s.playing
  $('audio').title = s.playing ? (s.muted ? 'Unmute' : 'Mute') : 'Enable sound'
  $('audio').setAttribute('aria-label', $('audio').title)
  $('volume').hidden = !s.playing
  $('volume').style.setProperty('--v', s.volume * 100 + '%')
  $('speaker').innerHTML = s.muted ? svg('M2 9h4l6-5v16l-6-5H2zM16 9l6 6m0-6-6 6') : speaker
}
async function listen() {
  if (s.playing && Music.ctx?.state === 'running') return
  try {
    await Music.start()
    s.playing = true
    audioUI()
  } catch {
    notice('Could not start audio. Try enabling sound again.')
  }
}
$('audio').onclick = () => {
  if (s.playing) {
    s.muted = !s.muted
    if (!s.muted && s.volume === 0) {
      s.volume = 0.32
      $('volume').value = 32
    }
    audioUI()
  }
  listen()
}
$('volume').oninput = (e) => {
  s.volume = e.target.value / 100
  s.muted = !s.volume
  audioUI()
  listen()
}
$('special').onclick = () => {
  listen()
  if (connected()) connected().action(s)
  else Depth.actions(s)
}
function coordinates(e) {
  const u = e.clientX / w,
    v = e.clientY / h
  return { id: e.pointerId, u, v, x: clamp((u - 0.08) / 0.84), y: clamp((v - 0.37) / 0.34) }
}
function aim(e) {
  if (s.ignorePaint) return
  const x = clamp((e.clientX / w - 0.08) / 0.84),
    y = clamp((e.clientY / h - 0.37) / 0.34)
  if (s.room === 3) {
    s.yaw = pointer.yaw + ((e.clientX - pointer.x) / Math.min(w, 880)) * 3.6
    const dy = (pointer.y - e.clientY) / Math.min(h * 0.24, 170)
    walking = clamp(dy, -1, 1)
  } else if (s.room === 4) {
    if (s.running) {
      s.running = false
      showClock()
    }
    s.time = x
    s.y = y
  } else {
    s.x = x
    if (s.room === 2 || s.room >= 6) s.y = y
    if (s.room === 8) Warp.aim(s, e.clientY / h)
    if (s.room === 9 && abs(s.x - 0.5) < 0.022) s.x = 0.5
    if (s.room === 5) {
      s.branch = clamp(Math.round((e.clientY / h - 0.54) / 0.136) + 1, 0, 2)
      const a = w < 620 ? 0.205 : 0.128,
        span = 0.925 - a
      s.x = clamp(((e.clientX / w - a) / span - 0.14) / 0.81)
    }
  }
}
canvas.onpointerdown = (e) => {
  if (e.button !== 0) return
  if (connected()) {
    if (touches.size >= (s.room === 12 ? 2 : 1)) return
    listen()
    canvas.setPointerCapture(e.pointerId)
    const p = coordinates(e)
    touches.set(e.pointerId, p)
    connected().pointer(s, 'down', p)
    return
  }
  if (pointer) return
  listen()
  canvas.setPointerCapture(e.pointerId)
  pointer = { x: e.clientX, y: e.clientY, yaw: s.yaw, id: e.pointerId }
  Depth.begin(s, coordinates(e))
  aim(e)
  Depth.pointer(s, 'down', coordinates(e))
  remember()
}
canvas.onpointermove = (e) => {
  if (connected() && touches.has(e.pointerId)) {
    const p = coordinates(e)
    touches.set(e.pointerId, p)
    connected().pointer(s, 'move', p)
    return
  }
  if (e.pointerId === pointer?.id) {
    aim(e)
    Depth.pointer(s, 'move', coordinates(e))
  }
}
canvas.onpointerup = (e) => {
  if (connected() && touches.delete(e.pointerId)) {
    connected().pointer(s, 'up', coordinates(e))
    return
  }
  if (e.pointerId !== pointer?.id) return
  Depth.pointer(s, 'up', coordinates(e))
  release()
}
function release() {
  walking = 0
  pointer = null
}
function stop() {
  if (s.room >= 13) Journey.cancel(s)
  for (const p of touches.values()) connected()?.pointer(s, 'cancel', p)
  touches.clear()
  if (pointer) Depth.pointer(s, 'cancel', { id: pointer.id, x: s.x, y: s.y })
  keys.clear()
  taps.clear()
  release()
}
canvas.onlostpointercapture = canvas.onpointercancel = (e) => {
  if (connected() && touches.delete(e.pointerId)) connected().pointer(s, 'cancel', coordinates(e))
  if (e.pointerId === pointer?.id) {
    Depth.pointer(s, 'cancel', coordinates(e))
    release()
  }
}
window.addEventListener('blur', stop)
document.addEventListener('visibilitychange', () => {
  stop()
  before = 0
  if (document.hidden) Music.update({ ...s, muted: true })
})
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey || e.target.tagName === 'SELECT') return
  if ($('guide').open) {
    if (!e.repeat && e.key.toLowerCase() === 'm' && s.playing) $('audio').click()
    return
  }
  const k = e.key.toLowerCase()
  if (k === 'escape' && !$('tuner').hidden) {
    tuner.toggle(false)
    return
  }
  if (e.target === $('hz')) return
  if (k === 't' && !e.repeat) {
    tuner.toggle()
    return
  }
  if (e.target.type === 'range' && k.startsWith('arrow')) return
  if ($('tuner').contains(e.target) && k === ' ') return
  if (e.shiftKey && /^Digit[1-8]$/.test(e.code)) {
    if (!e.repeat) enter(12 + Number(e.code.slice(-1)))
    return
  }
  if (k === ' ' && s.room === 17) {
    e.preventDefault()
    if (!e.repeat) {
      listen()
      Journey.pen(s, true)
    }
    return
  }
  if (k === ' ' && s.room === 20) {
    e.preventDefault()
    if (!e.repeat) {
      listen()
      Journey.hold(s, true)
    }
    return
  }
  if (k === 'e' && !e.repeat) {
    listen()
    if (connected()) connected().action(s)
    else Depth.actions(s)
    return
  }
  if (s.room === 7 && s.grab >= 0 && k.startsWith('arrow')) {
    e.preventDefault()
    if (!e.repeat)
      s.gravity[s.grab] = clamp(
        s.gravity[s.grab] + (['arrowup', 'arrowright'].includes(k) ? 1 : -1),
        1,
        9,
      )
    return
  }
  if (k.startsWith('arrow') || ['w', 'a', 's', 'd'].includes(k)) {
    e.preventDefault()
    listen()
    keys.add(k)
    if (!e.repeat) taps.add(k)
    if (!e.repeat && s.room === 5) {
      if (['arrowup', 'w'].includes(k)) s.branch = clamp(s.branch - 1, 0, 2)
      if (['arrowdown', 's'].includes(k)) s.branch = clamp(s.branch + 1, 0, 2)
    }
    return
  }
  if (e.repeat) return
  if (/^[0-9]$/.test(k)) enter(+k || 10)
  if (k === '-' || k === '_') enter(11)
  if (k === '=' || k === '+') enter(12)
  if (k === 'i') $('immerse').click()
  if (k === ']') $('next').click()
  if (k === '[') enter(((s.room + rooms.length - 2) % rooms.length) + 1)
  if (k === 'r') $('reset').click()
  if (k === 'm') $('audio').click()
  if (k === 'f' && !$('full').hidden) $('full').click()
  if (k === 'h' || k === '?') $('help').click()
  if (k === ' ' && s.room === 8) {
    e.preventDefault()
    Warp.hold(s)
  }
  if (k === ' ' && s.room === 4) {
    e.preventDefault()
    $('clock').click()
  }
})
window.addEventListener('keyup', (e) => {
  keys.delete(e.key.toLowerCase())
  if (e.key === ' ' && s.room === 17) Journey.pen(s, false)
  if (e.key === ' ' && s.room === 20) Journey.hold(s, false)
})
function advance(dt) {
  const pressed = (...names) => +names.some((n) => keys.has(n) || taps.has(n))
  const dx = pressed('arrowright', 'd') - pressed('arrowleft', 'a')
  const dy = pressed('arrowdown', 's') - pressed('arrowup', 'w')
  s.active = !!pointer || touches.size > 0 || keys.size > 0 || taps.size > 0
  if (connected()) {
    s.travel += dt
    s.time = (s.travel / 8) % 1
    if (s.room === 19)
      Journey.tick(
        s,
        dt,
        pressed('arrowright') - pressed('arrowleft'),
        dy,
        pressed('d') - pressed('a'),
      )
    else connected().tick(s, dt, dx, dy)
    return
  }
  if (s.room === 3) {
    s.yaw += (pressed('arrowright') - pressed('arrowleft')) * dt * 1.8
    const side = pressed('d') - pressed('a'),
      forward = clamp(walking - dy, -1, 1)
    s.x = clamp(s.x + dt * 4 * (forward * sin(s.yaw) + side * cos(s.yaw)), -8, 8)
    s.z = clamp(s.z + dt * 4 * (-forward * cos(s.yaw) + side * sin(s.yaw)), -8, 8)
  } else if (s.room === 4) {
    if (dx) {
      if (s.running) {
        s.running = false
        showClock()
      }
      s.time = clamp(s.time + dt * dx * 0.27)
    }
    if (s.running) s.time = (s.time + dt / 8) % 1
    s.y = clamp(s.y + dt * dy * 0.53)
  } else {
    s.x = clamp(s.x + dt * dx * 0.32)
    if (s.room === 8) Warp.tick(s, dt, dy)
    else if (s.room === 2 || s.room >= 6) s.y = clamp(s.y + dt * dy * 0.47)
    if (s.room === 5 || s.room === 10) s.time = (s.time + dt / 8) % 1
    if (s.room === 6) s.travel += dt
    if (s.room === 7) s.travel += dt * (0.05 + 0.15 * (1 - s.y))
  }
}
let lastDetail = ''
const units = { 4: 's', 6: 'ms', 7: 's', 8: '×', 9: 'cents' }
function display(m) {
  const pure = s.tuner.mode === 'pure'
  let value = m.hz.toFixed(1)
  if (s.room === 4) value = (s.time * 8).toFixed(2)
  if (s.room === 6) value = Math.round(m.delay * 1000).toString()
  if (s.room === 7) value = (1 / (0.05 + 0.15 * (1 - s.y))).toFixed(1)
  if (s.room === 8) value = m.speed >= 99.99 ? '100' : m.speed.toFixed(1)
  if (s.room === 9) value = m.detune.toFixed(1)
  if (s.room === 10) value = m.note.toFixed(1)
  if (s.room === 10 && s.dive >= 0) value = m.phrase[s.dive].toFixed(1)
  const gallery = s.room >= 13 ? Galleries.display(s, m) : null
  if (gallery) value = gallery.value
  const unit = gallery ? gallery.unit : units[s.room] || 'Hz'
  const readout = pure ? tuner.fmt(s.tuner.hz) : value
  const label = pure ? 'Pure tone' : gallery?.label || rooms[s.room - 1].label
  const suffix = pure ? 'Hz' : unit
  if ($('num').textContent !== readout) $('num').textContent = readout
  if ($('property').textContent !== label) $('property').textContent = label
  if ($('unit').textContent !== suffix) $('unit').textContent = suffix
  let d
  if (s.room === 1) d = sineIcon(m.hz) + (s.harmonic > 1 ? 'Harmonic ' + s.harmonic : 'Sine wave')
  if (s.room === 2) d = 'Blue · ' + m.hz2.toFixed(1) + ' Hz'
  if (s.room === 3) {
    const a = m.sources.find((v) => v.hz === m.hz)
    const angle = Math.round((Math.atan2(a.pan, a.front) * 180) / Math.PI)
    const turn = abs(angle) < 3 ? 'ahead' : abs(angle) + '° ' + (angle > 0 ? 'right' : 'left')
    const distance = Math.hypot(s.x - a.x, s.z - a.z)
    d = distance < 0.15 ? 'At the source' : distance.toFixed(1) + ' away · ' + turn
  }
  if (s.room === 4) d = m.hz.toFixed(1) + ' Hz · ' + (s.running ? m.stage : 'Held')
  if (s.room === 5) {
    d = m.name + ' · ' + (m.step + 1) + ' / ' + m.phrase.length
    paths.forEach((btn, i) => {
      const pressed = String(i === s.branch || i === s.duet)
      if (btn.getAttribute('aria-pressed') !== pressed) btn.setAttribute('aria-pressed', pressed)
    })
  }
  if (s.room === 6) d = m.hz.toFixed(1) + ' Hz · Stereo'
  if (s.room === 7) d = m.hz.toFixed(1) + ' Hz · Root'
  if (s.room === 8) d = m.hz.toFixed(1) + ' Hz · Pitch'
  if (s.room === 9) d = m.detune < 0.01 ? 'In tune' : 'Stereo · ' + Math.round(m.spread * 100) + '%'
  if (s.room === 10) d = 'Star ' + (m.step + 1) + ' / 16'
  let clue = rooms[s.room - 1].hint,
    action = ''
  if (s.room === 2 && s.drops.length)
    clue =
      'Find quiet pockets · ' + s.drops.length + (s.drops.length === 1 ? ' ripple' : ' ripples')
  if (s.room === 3 && s.passage.name) {
    clue = 'Turn to mix harmonics · Walk out to return'
    d = s.passage.name + ' · Harmonic ' + s.passage.harmonic
  }
  if (s.room === 4) {
    action = s.echo ? 'Merge' : 'Split time'
    if (s.echo) {
      clue = 'Drag to stretch time'
      d =
        m.hz.toFixed(1) +
        ' Hz · ' +
        (s.echo.rate < 0 ? '−' : '+') +
        abs(s.echo.rate).toFixed(1) +
        '×'
    }
  }
  if (s.room === 5) {
    action = s.duet < 0 ? 'Blend' : 'Separate'
    if (s.duet >= 0) {
      d = m.name + ' + ' + ['Glass', 'Tide', 'Ember'][s.duet]
      clue = 'Drag sideways to tune both'
    }
  }
  if (s.room === 6 && s.refraction.inside) {
    d = s.refraction.hz.toFixed(1) + ' Hz · ' + s.refraction.side
    clue = 'Drag to tune · Release to close'
  }
  if (s.room === 7) {
    d = s.gravity.join(' · ') + ' beats'
    if (s.grab >= 0) clue = 'Pull outward to add beats'
  }
  if (s.room === 8) {
    d = m.hz.toFixed(1) + ' Hz · ' + (s.passage.name || s.passage.target)
    action = s.warp.push > 0.999 ? 'Cruise · 8×' : 'Warp · 100×'
    if (s.passage.name) clue = 'Pull down to return'
    if (s.warp.blend > 0.01) clue = 'Steer · Pull down to slow'
    if (s.warp.push > 0.999)
      clue = s.warp.speed < 99.99 ? 'Accelerating · Pull down to slow' : 'Steer through the chord'
  }
  if (s.room === 9 && s.refraction.inside) {
    clue = 'Turn through voices · Release to exit'
    d = 'Voice ' + s.refraction.vertex + ' · ' + s.refraction.hz.toFixed(0) + ' Hz'
  }
  if (s.room === 10) {
    action = s.dive < 0 ? 'Enter star' : 'Return'
    if (s.dive >= 0) {
      d = 'Star ' + (s.dive + 1) + ' · ' + (s.origin ? s.origin + 'D' : 'Origin')
      clue = 'Drag to reshape this star'
    }
  }
  if (s.room === 11) {
    const g = s.sky
    const near = s.links[0].id
    d = near + 'D · ' + WorldArt.names[near]
    action = g.pin ? 'Combine · 12D' : 'Pin ' + g.focus + 'D'
    if (g.pin)
      clue = g.home
        ? 'Pinned ' + g.pin + 'D · Choose another'
        : 'Pair ' + s.pair[0] + 'D and ' + s.pair[1] + 'D'
    else if (!g.home) clue = 'Tap empty sky to return'
  }
  let desc = rooms[s.room - 1].desc
  if (s.room === 12) {
    const joined = s.fusion.joined
    desc = joined
      ? 'Move right to raise both pitches. Lift for brighter harmonics.'
      : rooms[11].desc
    d = 'Second · ' + m.hz2.toFixed(1) + ' Hz'
    action = joined ? 'Separate' : 'Merge'
    clue = joined ? 'Steer for pitch · Lift for speed' : 'Pull together or tap Merge'
  }
  if ((s.room === 6 || s.room === 9) && s.refraction.latched)
    clue = 'Arrow keys to explore · E to exit'
  if (gallery) {
    d = gallery.detail
    action = gallery.action
    if (gallery.clue) clue = gallery.clue
    if (gallery.desc) desc = gallery.desc
    if (s.room === 20) {
      const shortcut = $('hint').querySelector('.shortcut')
      const key = s.journey.home.age < 0 ? 'Hold Space' : 'E to stop'
      if (shortcut.textContent !== key) shortcut.textContent = key
    }
  }
  if (pure) {
    desc = 'Move the light. The pitch stays locked.'
    d = s.muted
      ? 'Muted'
      : unit === 'Hz'
        ? 'Sine wave · Locked'
        : rooms[s.room - 1].label + ' · ' + value + ' ' + unit
  }
  if ($('description').textContent !== desc) $('description').textContent = desc
  if ($('special').textContent !== action) $('special').textContent = action
  if ($('instruction').textContent !== clue) $('instruction').textContent = clue
  if (d !== lastDetail) {
    $('detail').innerHTML = d
    lastDetail = d
  }
}
function resize() {
  w = innerWidth
  h = innerHeight
  const pixels = eco ? 1296000 : 2350000
  dpr = Math.min(devicePixelRatio, eco ? 1.45 : 2, Math.sqrt(pixels / (w * h)))
  canvas.width = Math.round(w * dpr)
  canvas.height = Math.round(h * dpr)
  c.setTransform(dpr, 0, 0, dpr, 0, 0)
  revealRoom()
}
// Lower the cost of filaments and supersampling only on slower renderers.
// Choose once per room so quality does not oscillate during play.
const lightRooms = new Set()
let eco = false,
  measured = 0,
  sampleTime = 0
function frame(ms) {
  const dt = before ? Math.min(0.25, (ms - before) / 1000) : 0
  before = ms
  if (!document.hidden) {
    if (!eco && measured < 28 && ++measured > 6) {
      sampleTime += dt
      if (measured === 28 && sampleTime > 22 / 28) {
        lightRooms.add(s.room)
        eco = true
        resize()
      }
    }
    elapsed += dt
    advance(dt)
    Depth.tick(s, dt)
    if (s.active && s.room <= 10) remember()
    taps.clear()
    const m = Music.describe(s)
    Music.update(s, m)
    display(m)
    if (s.room !== 19) background(c, w, h, elapsed)
    c.save()
    const visual = s.room === 1 && s.tuner.mode === 'pure' ? { hz: s.tuner.hz } : m
    rooms[s.room - 1].draw(c, w, h, s, visual, elapsed, dt, eco)
    c.restore()
    if (transition) {
      transition.age += dt
      const a = clamp(transition.age / 0.88)
      c.save()
      c.globalAlpha = 1 - a * a * (3 - 2 * a)
      c.drawImage(transition.frame, 0, 0, w, h)
      c.restore()
      if (a === 1) transition = null
    }
  }
  requestAnimationFrame(frame)
}
window.addEventListener('resize', resize)
const tuner = createTuner(s, listen, stop)
resize()
const landing = Number(new URLSearchParams(location.search).get('room'))
enter(Number.isInteger(landing) && landing >= 1 && landing <= rooms.length ? landing : 1)
audioUI()
if (tuner.cue !== null) tuner.toggle(true)
requestAnimationFrame(frame)
