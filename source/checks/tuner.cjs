/**
 * node source/checks/tuner.cjs [path/to/Resonance.html | https://…] [desktop|mobile]
 *
 * Requires Playwright and Chromium (set CHROMIUM to override its path).
 * Local files run offline. Input is exclusively through real browser events.
 * --mute-audio silences the browser's speakers, not its Web Audio analysers.
 * This check neither changes game state via script nor writes test artifacts.
 */
const assert = require('node:assert/strict')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const { chromium } = require('playwright')

const args = process.argv.slice(2)
const mobile = args.includes('mobile')
const input =
  args.find((arg) => !['desktop', 'mobile'].includes(arg)) ||
  path.resolve(__dirname, '../../Resonance.html')
const url = /^(https?|file):/i.test(input) ? new URL(input) : pathToFileURL(path.resolve(input))
const local = url.protocol === 'file:'
const viewport = mobile ? { width: 390, height: 844 } : { width: 1366, height: 820 }

// Executed in the browser. Reading raw samples avoids changing the analysers'
// smoothing settings. Rising-edge interpolation resolves fractions of an FFT bin.
// A separate fit at the expected frequency detects leakage from any other voices.
function measure(target) {
  const rate = Music.ctx.sampleRate
  const natural = Music.describe(s).hz
  function channel(analyser) {
    const samples = new Float32Array(analyser.fftSize)
    analyser.getFloatTimeDomainData(samples)
    let sum = 0,
      peak = 0
    const crossings = []
    for (let i = 0; i < samples.length; i++) {
      const x = samples[i]
      peak = Math.max(peak, Math.abs(x))
      sum += x * x
      if (i && x >= 0 && samples[i - 1] < 0) crossings.push(i - x / (x - samples[i - 1]))
    }
    const cycles = crossings.length - 1
    const frequency = cycles > 0 ? (rate * cycles) / (crossings.at(-1) - crossings[0]) : 0

    // The Hann window keeps a nearby room frequency out of the reference reading.
    function amplitude(hz) {
      let re = 0,
        im = 0,
        weight = 0
      for (let i = 0; i < samples.length; i++) {
        const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (samples.length - 1))
        const phase = ((2 * Math.PI * hz) / rate) * i
        re += w * samples[i] * Math.cos(phase)
        im += w * samples[i] * Math.sin(phase)
        weight += w
      }
      return (2 * Math.hypot(re, im)) / weight
    }

    // Least-squares sine and cosine coefficients work over partial periods,
    // including the few cycles available at the bottom of the tuner's range.
    let ss = 0,
      cc = 0,
      sc = 0,
      xs = 0,
      xc = 0
    for (let i = 0; i < samples.length; i++) {
      const phase = ((2 * Math.PI * target) / rate) * i
      const a = Math.sin(phase),
        b = Math.cos(phase)
      ss += a * a
      cc += b * b
      sc += a * b
      xs += samples[i] * a
      xc += samples[i] * b
    }
    const fitted = (cc * xs * xs + ss * xc * xc - 2 * sc * xs * xc) / (ss * cc - sc * sc)
    const residue = sum ? Math.sqrt(Math.max(0, 1 - fitted / sum)) : 1
    return {
      frequency,
      residue,
      rms: Math.sqrt(sum / samples.length),
      peak,
      reference: amplitude(target),
      roomTone: amplitude(natural),
    }
  }
  return {
    rate,
    natural,
    room: s.room,
    mode: s.tuner.mode,
    hz: s.tuner.hz,
    muted: s.muted,
    channels: [channel(Music.left), channel(Music.right)],
  }
}

async function run(browser) {
  const page = await browser.newPage({
    viewport,
    isMobile: mobile,
    hasTouch: mobile,
    offline: local,
  })
  page.setDefaultTimeout(6000)
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  if (local)
    page.on('request', (request) => {
      if (/^https?:/i.test(request.url())) errors.push('Network request ' + request.url())
    })
  const key = (k) => page.keyboard.press(k)
  const press = (sel) => (mobile ? page.locator(sel).tap() : page.locator(sel).click())
  const tuner = page.locator('#tuner'),
    field = page.locator('#hz')
  async function show() {
    if (!(await tuner.isVisible())) await press('#tune')
    await field.waitFor({ state: 'visible' })
  }
  async function close() {
    if (await tuner.isVisible()) await press('#tuneClose')
    await tuner.waitFor({ state: 'hidden' })
  }
  async function room(n) {
    await close()
    if (mobile) await press('nav button:nth-of-type(' + n + ')')
    else await key(n > 12 ? 'Shift+Digit' + (n - 12) : n < 10 ? String(n) : ['0', '-', '='][n - 10])
    await page.waitForFunction((n) => s.room === n, n)
  }
  async function move() {
    const { width, height } = viewport
    const point = (x) => ({ x: width * x, y: height * 0.54 })
    if (mobile) {
      const session = await page.context().newCDPSession(page)
      try {
        const touch = (type, x) =>
          session.send('Input.dispatchTouchEvent', {
            type,
            touchPoints: type === 'touchEnd' ? [] : [{ ...point(x), id: 1 }],
          })
        await touch('touchStart', 0.23)
        for (const x of [0.36, 0.51, 0.66, 0.81]) await touch('touchMove', x)
        await touch('touchEnd')
      } finally {
        await session.detach()
      }
    } else {
      await page.mouse.move(width * 0.23, height * 0.54)
      await page.mouse.down()
      await page.mouse.move(width * 0.81, height * 0.54, { steps: 6 })
      await page.mouse.up()
    }
    await page.waitForFunction(() => s.x > 0.8)
  }
  async function read(label, hz, mode) {
    await page.waitForFunction(
      (mode) =>
        s.tuner.mode === mode &&
        s.playing &&
        Music.ctx?.state === 'running' &&
        Music.left &&
        Music.right,
      mode,
    )
    // Cover the full analyser window and let finite pitch/gain ramps settle.
    const ready = await page.evaluate(
      () => Music.ctx.currentTime + 0.25 + Music.left.fftSize / Music.ctx.sampleRate,
    )
    await page.waitForFunction((t) => Music.ctx.currentTime >= t, ready, { polling: 40 })
    const row = await page.evaluate(measure, hz)
    assert.equal(row.mode, mode, label)
    if (mode !== 'off')
      assert.ok(Math.abs(row.hz - hz) < 1e-6, label + ' applied frequency ' + row.hz)
    console.log(label, JSON.stringify(row))
    return row
  }
  async function pure(label, hz = 963) {
    const row = await read(label, hz, 'pure')
    assert.ok(!row.muted, label + ' should be audible')
    for (const [i, ch] of row.channels.entries()) {
      const side = label + (i ? ' right' : ' left')
      assert.ok(ch.rms > 0.001 && ch.peak < 1, side + ' level')
      assert.ok(Math.abs(ch.frequency - hz) < 0.004, side + ' measured ' + ch.frequency + ' Hz')
      assert.ok(ch.residue < 0.005, side + ' contains other frequencies')
    }
    assert.ok(Math.abs(row.channels[0].rms - row.channels[1].rms) < 0.0005, label + ' centered')
    return row
  }
  async function typeHz(value) {
    await show()
    await press('#hz')
    await key('Control+a')
    await page.keyboard.type(String(value), { delay: 20 })
    assert.equal(Number(await field.inputValue()), value, 'Frequency field entry')
    // All digits and navigation keys above must stay inside the editor.
    const before = await page.evaluate(() => s.x)
    await key('ArrowLeft')
    await key('ArrowRight')
    await key('Enter')
    const state = await page.evaluate(() => ({ room: s.room, x: s.x }))
    assert.equal(state.room, 1, 'Frequency entry changed rooms')
    assert.equal(state.x, before, 'Editing moved the instrument')
  }

  await page.goto(url.href, { waitUntil: 'domcontentloaded', timeout: 30000 })
  await page.locator('#tune').waitFor({ state: 'visible' })
  assert.equal(await page.evaluate(() => s.tuner.mode), 'off')
  assert.ok(await page.evaluate(() => !Music.ctx), 'Unexpected audio before a gesture')
  if (mobile || (await tuner.isVisible())) await show()
  else {
    await key('t')
    await field.waitFor({ state: 'visible' })
  }
  assert.equal(Number(await field.inputValue()), 963)
  await press('#tunePure')
  await close()
  const initial = await pure('Initial pure tone')
  await move()
  const moved = await pure('Line after drag')
  assert.ok(Math.abs(initial.natural - moved.natural) > 40, 'Room pitch did not move')
  for (const n of [2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20]) {
    await room(n)
    await pure('Locked in ' + n + 'D')
    assert.equal(await page.locator('#num').textContent(), '963')
    assert.equal(await page.locator('#unit').textContent(), 'Hz')
  }
  await room(8)
  await move()
  await pure('Flight after steering')
  if (mobile) await press('#reset')
  else await key('r')
  await page.waitForFunction(() => s.room === 8 && s.x === 0.5)
  await pure('Flight reset')
  await press('#audio')
  const silent = await read('Master mute', 963, 'pure')
  assert.ok(
    silent.muted && silent.channels.every((ch) => ch.rms < 0.00001),
    'Mute left audible output',
  )
  await press('#audio')
  await pure('Unmute')

  await room(1)
  await show()
  await press('#tuneBlend')
  await close()
  const blend = await read('Blended line', 963, 'blend')
  assert.ok(
    blend.channels.every((ch) => ch.reference > 0.001 && ch.roomTone > 0.001),
    'Blend must include both the instrument and reference in stereo',
  )
  await show()
  await press('#tuneOff')
  await close()
  const normal = await read('Ordinary line', 963, 'off')
  assert.ok(
    normal.channels.every((ch) => ch.roomTone > 0.001 && ch.reference < 0.0001),
    'Stopping the tuner must leave the room playing without the reference',
  )

  await show()
  await press('[data-hz="528"]')
  await pure('Preset from off', 528)
  for (const invalid of ['', '19.99', '2000.01', '123.456', 'Infinity']) {
    await field.fill(invalid)
    await key('Enter')
    assert.equal(await field.getAttribute('aria-invalid'), 'true')
    assert.equal(await page.evaluate(() => s.tuner.hz), 528, 'Invalid entry changed playback')
  }
  await typeHz(731.25)
  await pure('Custom decimal', 731.25)
  await show()
  await press('#tuneUp')
  assert.equal(Number(await field.inputValue()), 731.26)
  await pure('Up one hundredth', 731.26)
  await show()
  await press('#tuneDown')
  assert.equal(Number(await field.inputValue()), 731.25)
  await pure('Down one hundredth', 731.25)
  for (const hz of [20, 2000]) {
    await typeHz(hz)
    await pure('Range endpoint', hz)
    await show()
    // Both disabling the button and clamping its step enforce the endpoints.
    const step = hz === 20 ? '#tuneDown' : '#tuneUp'
    if (await page.locator(step).isEnabled()) await press(step)
    assert.equal(Number(await field.inputValue()), hz, 'Step must stay within range')
    assert.equal(await page.evaluate(() => s.tuner.hz), hz, 'Reference must stay within range')
  }
  await close()
  assert.deepEqual(errors, [])
  console.log(
    'PASS',
    mobile ? 'mobile' : 'desktop',
    'tuner gestures, reference, mix, mute, return and range',
  )
}

;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
    args: ['--mute-audio'],
  })
  try {
    await run(browser)
  } finally {
    await browser.close()
  }
})().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
