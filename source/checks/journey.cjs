// Exercise the assembled instrument through real user controls. Run with no
// arguments for the offline file. An optional URL selects the loopback build.
const { chromium } = require('playwright')
const path = require('node:path'),
  assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const url =
  process.argv.find((v) => /^https?:/.test(v)) ||
  pathToFileURL(path.join(__dirname, '../../Resonance.html')).href
const mobile = process.argv.includes('mobile')
const width = mobile ? 390 : 1200,
  height = mobile ? 844 : 760
;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
    args: ['--mute-audio'],
  })
  try {
    const page = await browser.newPage({
      offline: url.startsWith('file:'),
      viewport: { width, height },
      hasTouch: mobile,
      isMobile: mobile,
    })
    const errors = []
    page.on('pageerror', (e) => {
      console.error(e)
      errors.push(e.message)
    })
    page.on('request', (r) => {
      if (!r.url().startsWith(url) && !r.url().startsWith('data:')) errors.push(r.url())
    })
    page.setDefaultTimeout(8500)
    const wait = (n) => page.waitForTimeout(n)
    const key = (k) => page.keyboard.press(k)
    const tap = (q) => (mobile ? page.tap(q) : page.click(q))
    const state = () =>
      page.evaluate(() => {
        const j = s.journey,
          m = Music.describe(s),
          a = Music.left,
          b = Music.right
        const signal = (node) => {
          if (!node) return null
          node.smoothingTimeConstant = 0
          const wave = new Float32Array(node.fftSize),
            spec = new Float32Array(node.frequencyBinCount)
          node.getFloatTimeDomainData(wave)
          node.getFloatFrequencyData(spec)
          const rms = Math.sqrt(wave.reduce((a, b) => a + b * b, 0) / wave.length)
          const peak = Math.max(...wave, -Math.min(...wave))
          const frequency = (spec.indexOf(Math.max(...spec)) * Music.ctx.sampleRate) / node.fftSize
          return { rms, peak, frequency }
        }
        return {
          room: s.room,
          pair: j.pair,
          blend: j.blend,
          transpose: j.transpose,
          light: j.light,
          merge: j.merge,
          memory: s.memories.map(({ x, y }) => [x, y]),
          phrase: m.phrase,
          lag: j.lag,
          path: j.path[0],
          gap: j.gap,
          cutoff: m.cutoff,
          scatter: j.scatter,
          level: j.singers.map((v) => v.level),
          zone: j.city.zone,
          travel: j.city.travel,
          hz: m.hz,
          home: m.homeHz,
          age: j.home.age,
          section: m.section,
          ratio: j.fly.ratio,
          speed: j.speed,
          L: signal(a),
          R: signal(b),
        }
      })
    const report = async (name) => {
      await wait(360)
      const a = await state()
      assert.equal(errors.length, 0)
      assert(a.L.peak < 0.92 && a.R.peak < 0.92, 'headroom in ' + name)
      assert(a.L.rms + a.R.rms > 0.0001, 'sound in ' + name)
      console.log(
        name,
        a.room,
        a.hz.toFixed(2),
        'measured L/R peaks',
        a.L.frequency,
        a.R.frequency,
        'RMS',
        a.L.rms.toFixed(4),
        a.R.rms.toFixed(4),
      )
      return a
    }
    const next = async (room) => {
      assert.equal(await page.evaluate(() => s.room), room === 1 ? 20 : room - 1)
      if (mobile) await tap('#next')
      else await key(']')
      try {
        await page.waitForFunction((n) => s.room === n, room)
      } catch (e) {
        console.error(
          await page.evaluate(() => [
            s.room,
            document.activeElement.id,
            innerWidth,
            innerHeight,
            window.touchTrace,
          ]),
        )
        throw e
      }
    }
    const jump = async (n) => {
      if (mobile) await page.selectOption('#roomPicker', String(n))
      else
        await key(n > 12 ? 'Shift+Digit' + (n - 12) : n < 10 ? String(n) : ['0', '-', '='][n - 10])
      await page.waitForFunction((n) => s.room === n, n)
    }
    const action = () => (mobile ? tap('#special') : key('e'))
    const cdp = await page.context().newCDPSession(page)
    const point = async (type, u, v) => {
      const x = Math.round(u * width),
        y = Math.round(v * height)
      if (mobile)
        return cdp.send('Input.dispatchTouchEvent', {
          type: 'touch' + type,
          touchPoints: type === 'End' ? [] : [{ id: 1, x, y }],
        })
      if (type === 'Start') {
        await page.mouse.move(x, y)
        return page.mouse.down()
      }
      if (type === 'Move') return page.mouse.move(x, y)
      return page.mouse.up()
    }
    const drag = async (a, b, c, d, ms = 0) => {
      await point('Start', a, b)
      for (let k = 1; k <= 6; k++) await point('Move', a + ((c - a) * k) / 6, b + ((d - b) * k) / 6)
      await wait(ms)
      await point('End', c, d)
      // Allow the final touch frame to paint before tapping a control.
      await page.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
      )
    }
    const paint = async (x, y) => {
      await jump(10)
      await action()
      await page.waitForFunction(() => s.dive >= 0)
      await drag(0.51, 0.51, x, y, 140)
      await action()
      return (await state()).memory
    }
    const choose = async (a, b, x, y) => {
      await jump(12)
      if (await page.evaluate(() => s.fusion.joined)) await action()
      await page.selectOption('#pairA', String(a))
      await page.selectOption('#pairB', String(b))
      await action()
      await page.waitForFunction(() => s.fusion.mix > 0.999)
      await drag(0.5, 0.53, x, y)
      await next(13)
      const z = await state()
      assert.deepEqual(z.pair, [a, b])
      assert.equal(z.merge, 1)
      return z
    }
    await page.addInitScript(() => {
      window.touchTrace = []
      for (const type of ['pointerdown', 'pointerup', 'pointercancel', 'click']) {
        window.addEventListener(
          type,
          (event) => {
            window.touchTrace.push([
              type,
              event.target.closest('button, canvas, select')?.id,
              event.clientX,
              event.clientY,
              s.room,
            ])
            if (window.touchTrace.length > 12) window.touchTrace.shift()
          },
          true,
        )
      }
    })
    await page.goto(url + '?room=10')
    await page.waitForFunction(() => s.room === 10)
    assert.equal(await page.evaluate(() => !!Music.ctx), false)
    assert.equal(await page.locator('nav button').count(), 20)
    await tap('#audio')
    const original = await state()
    const first = await paint(0.22, 0.63)
    assert.notDeepEqual(original.memory, first, 'Edited a Genesis note')
    const chord = await choose(3, 7, 0.31, 0.61)
    assert(
      chord.blend < 0.35 &&
        chord.light < 0.45 &&
        Math.abs(chord.transpose - 2 ** (chord.blend - 0.5)) < 0.0001,
    )
    assert.deepEqual(chord.memory, first)
    await drag(0.81, 0.5, 0.95, 0.49)
    const canyon = await report('Canyon')
    assert(canyon.gap > 200)
    await next(14)
    await drag(0.29, 0.36, 0.3, 0.74)
    assert.equal((await report('Veil')).cutoff, 124)
    await next(15)
    await drag(0.13, 0.53, 0.82, 0.52)
    const fly = await report('Approach')
    assert(fly.ratio > 1.07)
    await page.waitForFunction(() => s.journey.fly.ratio < 0.95)
    const far = await report('Recede')
    assert(far.ratio < 0.95 && far.hz < fly.hz)
    await next(16)
    await drag(0.5, 0.5, 0.9, 0.5)
    assert.equal((await report('Dust')).scatter, 1)
    await action()
    assert.equal((await report('Gather')).scatter, 0)
    await drag(0.5, 0.5, 0.71, 0.57)
    await next(17)
    await drag(0.13, 0.59, 0.85, 0.39)
    await action()
    const choir = await report('Choir')
    assert(choir.path.x < 0.17 && choir.lag === 4)
    await next(18)
    await drag(0.23, 0.52, 0.5, 0.57)
    const eclipse = await report('Eclipse')
    assert.deepEqual(eclipse.level, [1, 0, 0, 1])
    await next(19)
    const city = await report('Echo street')
    assert.equal(city.zone, 0)
    assert.deepEqual(city.memory, first)
    assert.deepEqual(city.phrase, choir.phrase)
    assert.equal(city.gap, canyon.gap)
    assert.deepEqual(city.path, choir.path)
    if (!mobile) await page.keyboard.down('w')
    else {
      await point('Start', 0.52, 0.62)
      await point('Move', 0.52, 0.34)
    }
    await page.waitForFunction(() => s.journey.city.z < -9, null, { timeout: 16000 })
    if (!mobile) await page.keyboard.up('w')
    else await point('End', 0.52, 0.34)
    const walk = await report('Choir street')
    assert.equal(walk.zone, 3)
    assert(walk.travel > 30)
    await tap('#immerse')
    assert(!(await page.isVisible('nav')))
    await tap('#immerse')
    await next(20)
    const home = await report('Home')
    assert(Math.abs(home.L.frequency - home.home) < 7)
    assert.equal(home.age, -1)
    await point('Start', 0.5, 0.523)
    await wait(840)
    assert(await page.evaluate(() => s.journey.home.charge > 0.15))
    await point('End', 0.5, 0.523)
    const stages = []
    const start = Date.now()
    for (;;) {
      const a = await state()
      if (a.age < 0) break
      if (stages.at(-1) !== a.section) {
        stages.push(a.section)
        console.log(a.age.toFixed(2), a.section, a.L.rms.toFixed(4))
      }
      assert(Date.now() - start < 68000, 'Home must finish')
      assert(a.L.peak < 0.95 && a.R.peak < 0.95)
      await wait(190)
    }
    assert.deepEqual(stages, ['Canyon', 'Passage', 'Stardust', 'Choir', 'Eclipse', 'City', 'Home'])
    const end = await report('Final tone')
    assert.equal(end.home, home.home)
    assert(Math.abs(end.L.frequency - end.home) < 6 && Math.abs(end.R.frequency - end.home) < 6)
    await action()
    assert.equal((await report('Replay')).section, 'Canyon')
    await tap('#audio')
    await wait(500)
    const muted = await state()
    assert(muted.L.rms + muted.R.rms < 0.00001)
    await tap('#audio')
    await next(1)
    const line = await report('Return')
    assert.deepEqual(line.memory, first)
    await jump(12)
    assert(await page.evaluate(() => s.fusion.joined && s.x < 0.35))
    await jump(19)
    const saved = await state()
    assert.equal(saved.zone, 3)
    assert.deepEqual(saved.pair, chord.pair)
    assert.deepEqual(saved.level, eclipse.level)
    assert.equal(saved.gap, canyon.gap)
    await action()
    assert.equal((await state()).zone, 0)
    const second = await paint(0.87, 0.4)
    assert.notDeepEqual(first, second)
    const other = await choose(8, 1, 0.84, 0.41)
    assert.notEqual(other.home, home.home)
    await jump(19)
    const change = await report('New city')
    assert.notDeepEqual(change.phrase, city.phrase)
    assert.notEqual(change.hz, city.hz)
    await jump(20)
    const result = await report('New home')
    assert(Math.abs(result.L.frequency - end.L.frequency) > 30)
    assert.deepEqual(result.memory, second)
    assert.deepEqual(errors, [])
    console.log('PASS', mobile ? 'mobile' : 'desktop', url, home.home, result.home)
  } finally {
    await browser.close()
  }
})().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
