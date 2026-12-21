// node journey-sound.cjs   (Playwright, optional CHROMIUM executable path)
// Real Web Audio in offline Chromium. Feed each instrument controlled states
// without waiting for graphics frames. The browser plays to a muted device.
const { existsSync } = require('node:fs')
const { chromium } = require('playwright')
const { join } = require('node:path')
;(async () => {
  const installed = '/usr/bin/chromium'
  const executablePath = process.env.CHROMIUM || (existsSync(installed) ? installed : undefined)
  const browser = await chromium.launch({ executablePath, args: ['--mute-audio'] })
  const page = await browser.newPage({ offline: true })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  try {
    await page.setContent('<button onclick="Music.start()">Begin</button>')
    for (const name of ['audio', 'score'])
      await page.addScriptTag({ path: join(__dirname, '..', name + '.js') })
    await page.evaluate(() => {
      window.Depth = { play() {} }
    })
    await page.click('button')
    await page.waitForFunction(() => Music.ctx?.state === 'running')
    const results = await page.evaluate(async () => {
      const result = { tests: [] }
      const j = {
        beat: 0,
        merge: 0,
        pair: [1, 2],
        light: 1,
        blend: 0,
        transpose: 1,
        lag: 3,
        reset: 1,
        gap: 85.75,
        pulses: [],
        veil: 0,
        fly: { ratio: 1, x: 0, y: 0.2, dir: 1 },
        speed: 82,
        scatter: 0,
        singers: [0.2, 0.4, 0.6, 0.8].map((x) => ({ x, y: 0.4, level: 1 })),
        path: [
          { x: 0.5, y: 0.4 },
          { x: 0.7, y: 0.6 },
        ],
        focus: { x: 0.5, y: 0.5 },
        city: { layers: [0.4, 0.2, 0.3, 0.5].map((gain) => ({ pan: 0, gain })) },
        home: { age: -1, charge: 0 },
      }
      const s = {
        room: 13,
        journey: j,
        volume: 0.32,
        playing: true,
        muted: false,
        memories: Array.from({ length: 16 }, (_, i) => ({ x: ((i * 3) % 11) / 10, y: i / 17 })),
      }
      const wait = (ms) => new Promise((r) => setTimeout(r, ms))
      const m = () => Music.describe(s),
        update = () => Music.update(s)
      const room = (n) => {
        s.room = n
        j.reset++
        update()
      }
      const pass = (condition, text) => {
        result.tests.push([!!condition, text])
      }
      const ctx = Music.ctx,
        L = Music.left,
        R = Music.right
      L.smoothingTimeConstant = R.smoothingTimeConstant = 0
      const interval = setInterval(update, 15)
      const tolerance = (0.6 * ctx.sampleRate) / L.fftSize
      const signal = (a) => {
        const arr = new Float32Array(a.fftSize)
        a.getFloatTimeDomainData(arr)
        return arr
      }
      const rms = (a) => Math.sqrt(a.reduce((a, b) => a + b * b, 0) / a.length)
      const peak = (a) => Math.max(...a.map(Math.abs))
      const bins = (a) => {
        const arr = new Float32Array(a.frequencyBinCount)
        a.getFloatFrequencyData(arr)
        return arr
      }
      const band = (arr, hz) => {
        const k = Math.round((hz * L.fftSize) / ctx.sampleRate)
        return Math.max(...arr.slice(k - 1, k + 2))
      }
      const meter = async (waitMs = 400) => {
        update()
        await wait(waitMs)
        const l = signal(L),
          r = signal(R),
          left = rms(l),
          right = rms(r),
          freq = bins(left > right ? L : R)
        const peakDB = Math.max(...freq),
          hz = (freq.indexOf(peakDB) * ctx.sampleRate) / L.fftSize
        return {
          hz,
          left,
          right,
          peak: Math.max(peak(l), peak(r)),
          third: band(freq, 660),
          bins: freq.filter((x) => x > peakDB - 24).length,
          readout: m().hz,
        }
      }
      await wait(300)
      result.rate = ctx.sampleRate
      const start = ctx.currentTime
      // Capture consecutive analyser windows in the context's sample clock.
      // Measure the first peak above the quiet background in each onset.
      const fs = ctx.sampleRate
      const track = new Float32Array(fs)
      j.pulses.push({ gap: j.gap, age: 0.23 })
      update()
      const onset = j.pulses[0].audioAt
      while (ctx.currentTime - start < 0.87) {
        const elapsed = ctx.currentTime - start
        const frame = signal(R)
        const count = Math.round(elapsed * fs)
        track.set(frame.slice(Math.max(0, frame.length - count)), Math.max(0, count - frame.length))
        if (elapsed > 0.19) j.gap = 240
        await wait(24)
      }
      const detect = (from, to) => {
        for (let i = Math.round(from * fs); i < to * fs; i++) {
          if (Math.abs(track[i]) > 0.016) return i / fs
        }
        return NaN
      }
      const call = detect(0, 0.2),
        reply = detect(0.3, 0.74)
      result.canyon = { call, reply, delay: reply - call, scheduled: onset - start }
      pass(
        Math.abs(call - result.canyon.scheduled) < 0.025 && j.pulses[0].audioAt === onset,
        'New pulse received a stable audio timestamp',
      )
      pass(
        Math.abs(result.canyon.delay - 0.5) < 0.015,
        'Return delayed by 500 ms, even when cliff moved',
      )
      room(14)
      const clear = await meter(500)
      j.veil = 1
      const dark = await meter()
      result.veil = { clear, dark, cutoff: m().cutoff }
      pass(clear.third - dark.third > 18 && m().cutoff === 124, 'Veil attenuates third harmonic')
      j.fly.ratio = 1.18
      j.fly.x = -0.93
      room(15)
      const up = await meter()
      j.fly.ratio = 0.84
      j.fly.x = 0.93
      const down = await meter()
      result.flight = { up, down }
      pass(
        Math.abs(up.hz - up.readout) < tolerance &&
          Math.abs(down.hz - down.readout) < tolerance &&
          up.left > up.right * 3 &&
          down.right > down.left * 3,
        'Flyby changes pitch and side',
      )
      room(16)
      const focused = await meter()
      j.scatter = 1
      j.focus.x = 0.94
      const dust = await meter(600)
      result.dust = { focused, dust }
      pass(
        dust.bins > focused.bins * 2 && dust.right > dust.left,
        'Grains broaden spectrum and follow focus',
      )
      room(17)
      const choir = await meter(),
        notes = m().singers.map((v) => v.hz),
        steps = m().singers.map((v) => v.step)
      const noteDB = notes.map((hz) => Math.max(band(bins(L), hz), band(bins(R), hz)))
      result.round = { choir, notes, steps, noteDB }
      pass(
        steps.join() === '0,13,10,7' && noteDB.every((db) => db > -57),
        'Four singer pitches in delayed round',
      )
      room(18)
      j.singers.forEach((v, i) => (v.level = i === 3 ? 1 : 0))
      const solo = await meter()
      j.singers[3].level = 0
      const shaded = await meter(480)
      result.eclipse = { solo, shaded }
      pass(
        Math.abs(solo.hz - notes[3]) < tolerance && shaded.peak < 0.00002,
        'Shadow isolates one singer then silences all',
      )
      j.singers.forEach((v) => (v.level = 1))
      j.veil = 0.14
      j.city.layers.forEach((a, i) => {
        a.gain = i === 1 ? 1 : 0
        a.pan = -0.88
      })
      room(19)
      const west = await meter()
      j.city.layers.forEach((a, i) => {
        a.gain = i === 3 ? 1 : 0
        a.pan = 0.88
      })
      const east = await meter()
      result.city = { west, east }
      pass(
        east.right > east.left * 2 && west.left > west.right * 2,
        'City district gain and stereo',
      )
      j.city.layers.forEach((a, i) => {
        a.gain = [0.5, 0.2, 0.4, 0.3][i]
        a.pan = (i - 1) / 3
      })
      j.pair = [9, 10]
      j.light = 0.85
      j.merge = 0.85
      j.transpose = 1.13
      j.blend = 0.53
      // Compare the score at two different journey clocks, then seek
      // through every movement and measure actual output at each stop.
      room(20)
      const settings = (t) => {
        j.home.age = t
        const d = m()
        return [d.section, d.step, d.phase, d.hz, d.singers]
      }
      const times = [0, 1.4, 4.2, 6.2, 10, 12, 14.25, 19.75, 21.6, 24.85, 26.25, 31.4]
      const score = times.map(settings)
      j.beat = 78.19875
      pass(
        JSON.stringify(score) === JSON.stringify(times.map(settings)) && score[5][1] === 0,
        'Personal piece repeats on release clock',
      )
      settings(-1)
      const idle = await meter(530)
      result.home = { idle, sections: {} }
      j.reset++
      for (const age of [0, 4.75, 6.2, 9.85, 13.75, 21.7, 26, 31.6]) {
        settings(age)
        let base = ctx.currentTime
        const advance = setInterval(
          () => (j.home.age = Math.min(31.99, age + (ctx.currentTime - base))),
          10,
        )
        const snapshot = await meter(365)
        clearInterval(advance)
        result.home.sections[age] = [m().section, snapshot]
      }
      const tail = result.home.sections['31.6'][1]
      pass(
        Math.abs(idle.hz - m().homeHz) < tolerance &&
          Math.abs(tail.hz - idle.hz) < tolerance &&
          tail.bins <= 5,
        'Finale settles to personal sine',
      )
      pass(
        Object.values(result.home.sections).every(([_, a]) => a.peak > 0.0002 && a.peak < 0.25),
        'Every movement audible, within headroom',
      )
      const previous = m().homeHz
      s.memories[0].x = 1
      pass(Math.abs(m().homeHz - previous) > 1, 'Genesis edit changes final note')
      room(16)
      s.tuner = { mode: 'pure', hz: 963 }
      const pure = await meter()
      s.muted = true
      const mute = await meter()
      s.muted = false
      s.tuner.mode = 'off'
      s.x = 0.5
      room(1)
      const original = await meter()
      result.original = { pure, mute, original }
      pass(
        Math.abs(pure.hz - 963) < tolerance &&
          pure.bins <= 5 &&
          mute.peak < 0.00002 &&
          Math.abs(original.hz - 220) < tolerance,
        'Pure, mute and exit to original 1D',
      )
      clearInterval(interval)
      return result
    })
    console.log(
      JSON.stringify({ results, errors }, (k, v) => (typeof v === 'number' ? +v.toFixed(6) : v), 2),
    )
    if (errors.length || results.tests.some(([ok]) => !ok)) process.exitCode = 1
  } finally {
    await browser.close()
  }
})()
