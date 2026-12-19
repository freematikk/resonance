// Run with Playwright available. The optional mobile argument uses real Chromium
// touch input. node checks/warp.cjs [path/to/Resonance.html] [mobile]
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const args = process.argv.slice(2)
const mobile = args.includes('mobile')
const file = args.find((a) => a !== 'mobile') || path.resolve(__dirname, '../../Resonance.html')
const width = mobile ? 390 : 1400,
  height = mobile ? 844 : 880

;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
    args: ['--mute-audio'],
  })
  try {
    const page = await browser.newPage({
      offline: true,
      hasTouch: mobile,
      isMobile: mobile,
      viewport: { width, height },
    })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    const key = (k) => page.keyboard.press(k)
    const button = (selector) =>
      mobile ? page.locator(selector).tap() : page.locator(selector).click()
    const aim = (x, y) =>
      mobile ? page.touchscreen.tap(x * width, y * height) : page.mouse.click(x * width, y * height)
    const reset = () => (mobile ? button('#reset') : key('r'))
    const toggle = () => (mobile ? button('#special') : key('e'))
    const state = () =>
      page.evaluate(() => ({
        room: s.room,
        speed: s.warp?.speed,
        model: Music.describe(s).speed,
        shown: parseFloat(document.querySelector('#num').textContent),
        travel: s.travel,
        lane: s.passage?.name,
        x: s.x,
      }))
    // Touch coordinates can round to a whole CSS pixel on the steep ramp.
    async function settle(target, tolerance = 0.25) {
      await page.waitForFunction(
        ([goal, error]) => Math.abs(s.warp.speed - goal) <= error,
        [target, tolerance],
        { timeout: 40000 },
      )
      const data = await state()
      assert.equal(data.room, 8)
      assert(Math.abs(data.model - data.speed) < 0.001, 'audio model speed')
      assert(Math.abs(data.shown - data.speed) <= 0.55, 'visible speed')
      assert(Math.abs(data.speed - target) <= tolerance, JSON.stringify(data))
      console.log(target + 'x', data)
    }

    // Measure the existing second toggle, without adding a separate flight.
    // Capture the gesture before the game handles it so a delayed Playwright
    // response cannot hide the first few frames of acceleration.
    async function checkAcceleration() {
      await page.evaluate((isTouch) => {
        const samples = []
        window.flightTrace = { samples, finished: false }
        const start = () => {
          const t0 = s.passage.elapsed
          function record() {
            const time = s.passage.elapsed - t0
            const speed = s.warp.speed
            samples.push({ time, speed })
            if (speed >= 99.999 || time > 12) window.flightTrace.finished = true
            else requestAnimationFrame(record)
          }
          record()
        }
        const target = isTouch ? document.querySelector('#special') : window
        target.addEventListener(isTouch ? 'click' : 'keydown', start, { capture: true, once: true })
      }, mobile)
      await toggle()
      await page.waitForFunction(() => window.flightTrace.finished, null, { timeout: 40000 })
      const frames = await page.evaluate(() => window.flightTrace.samples)
      const end = frames.at(-1)
      const report = [0, 2, 4, 6, 8, 10].map((t) => frames.find((f) => f.time >= t))
      console.log('Acceleration, simulated seconds and speed', [...report, end])
      assert(Math.abs(frames[0].speed - 8) < 0.01, 'starts at cruise')
      assert(Math.abs(end.speed - 100) < 0.01, 'reaches maximum speed')
      // The simulation caps a frame at 0.25 s. Allow an extra frame of
      // rounding at either boundary, independent of real-world render time.
      assert(Math.abs(end.time - 10.5) <= 0.5, '8x to 100x should take about 10.5 seconds')
      for (let i = 1; i < frames.length; i++) {
        const prev = frames[i - 1],
          next = frames[i]
        const dt = next.time - prev.time
        const octaveChange = Math.log2(next.speed / prev.speed)
        assert(dt >= 0 && octaveChange >= -1e-6, 'monotonic acceleration')
        assert(octaveChange <= 0.8 * dt + 0.001, 'no abrupt speed jump at ' + next.time)
      }
      for (const stop of [16, 32, 64]) {
        const near = frames.find((f) => Math.abs(f.speed / stop - 1) < 0.1)
        assert(near, 'passes through the ' + stop + 'x range')
        console.log('Intermediate ' + stop + 'x', near)
      }
    }

    async function capture(label, expected) {
      // Compare distance to the game's integrated frame time. Long stalls
      // on software renderers may be capped by the animation loop.
      const data = await page.evaluate(async () => {
        const start = s.travel,
          clock = s.passage.elapsed
        const left = new Float32Array(Music.left.fftSize)
        const right = new Float32Array(Music.right.fftSize)
        let lp = 0,
          rp = 0,
          diff = 0,
          peak = 0,
          count = 0
        const until = performance.now() + 6000
        do {
          await new Promise(requestAnimationFrame)
          Music.left.getFloatTimeDomainData(left)
          Music.right.getFloatTimeDomainData(right)
          for (let i = 0; i < left.length; i++) {
            const a = left[i],
              b = right[i]
            lp += a * a
            rp += b * b
            diff += (a - b) ** 2
            peak = Math.max(peak, Math.abs(a), Math.abs(b))
          }
          count += left.length
        } while (s.passage.elapsed - clock < 0.52 && performance.now() < until)
        return {
          rate: (s.travel - start) / (s.passage.elapsed - clock),
          rms: [Math.sqrt(lp / count), Math.sqrt(rp / count)],
          stereo: Math.sqrt(diff / count),
          peak,
        }
      })
      console.log(label, data)
      assert(Math.abs(data.rate - expected) < 1.1, 'actual travel rate')
      assert(data.rms.every((r) => r > 0.0001) && data.stereo > 0.00001, 'stereo signal')
      assert(data.peak < 1, 'unclipped post-master samples')
      const name = (mobile ? 'warp-mobile-' : 'warp-desktop-') + label + '.png'
      await page.screenshot({ path: path.join(__dirname, 'captures', name) })
    }

    await page.goto(pathToFileURL(path.resolve(file)).href)
    if (mobile) await button('nav button:nth-of-type(8)')
    else await key('8')
    await page.waitForFunction(() => s.room === 8 && s.warp && s.passage)
    const initial = await state()
    assert(initial.speed > 0 && initial.speed <= 8 && initial.model <= 8)
    console.log('Initial', initial)
    await aim(0.5, 0.37)
    await settle(8, 0.55)
    await page.waitForFunction(() => Music.ctx?.state === 'running', null, { timeout: 5000 })
    await aim(0.5, 0.275)
    await settle(32, 0.85)
    await capture('32', 32)
    await aim(0.5, 0.17)
    await settle(100)
    await page.waitForFunction(() => s.passage.name === 'Zenith', null, { timeout: 40000 })
    await capture('100-Zenith', 100)

    await toggle()
    await settle(8, 0.005)
    await checkAcceleration()
    await settle(100)
    if (!mobile) {
      await page.keyboard.down('ArrowDown')
      try {
        await page.waitForFunction(() => s.warp.speed < 95, null, { timeout: 40000 })
      } finally {
        await page.keyboard.up('ArrowDown')
      }
    }
    for (const [x, lane] of [
      [0.23, 'Helix'],
      [0.79, 'Petal'],
    ]) {
      await reset()
      await settle(initial.speed)
      assert.equal((await state()).lane, '')
      await aim(x, 0.17)
      await settle(100)
      await page.waitForFunction((name) => s.passage.name === name, lane, { timeout: 40000 })
      await capture('100-' + lane, 100)
    }
    await reset()
    await settle(initial.speed)
    assert.deepEqual(errors, [])
    console.log('FLIGHT OK', mobile ? 'touch' : 'desktop')
  } finally {
    await browser.close()
  }
})().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
