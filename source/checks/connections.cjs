// node connections.cjs [Resonance.html] [desktop|mobile]
// No network or hardware audio needed. Override CHROMIUM or RESONANCE_SHOTS as desired.
const { chromium } = require('playwright')
const path = require('node:path')
const { existsSync } = require('node:fs')
const { pathToFileURL } = require('node:url')
const assert = require('node:assert/strict')
const url = pathToFileURL(
  path.resolve(process.argv[2] || path.join(__dirname, '../../Resonance.html')),
).href
const shots = process.env.RESONANCE_SHOTS || path.join(__dirname, 'captures')

async function run(browser, mobile) {
  const mode = mobile ? 'mobile' : 'desktop'
  const width = mobile ? 390 : 1400,
    height = mobile ? 844 : 880
  const page = await browser.newPage({
    offline: true,
    hasTouch: mobile,
    isMobile: mobile,
    viewport: { width, height },
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (r) => {
    if (r.url() !== url && !r.url().startsWith('data:')) errors.push(r.url())
  })
  const wait = (ms) => page.waitForTimeout(ms)
  const key = (k) => page.keyboard.press(k)
  const tap = (selector) => (mobile ? page.locator(selector).tap() : page.locator(selector).click())
  const open = (n) =>
    mobile ? tap('nav button:nth-of-type(' + n + ')') : key({ 10: '0', 11: '-', 12: '=' }[n])
  const room = (n) => page.waitForFunction((n) => s.room === n, n, { timeout: 4000 })
  const shot = (name) => page.screenshot({ path: path.join(shots, mode + '-' + name + '.png') })
  const session = await page.context().newCDPSession(page)
  const drag = async (from, to, y = 0.53) => {
    const touch = (type, x) =>
      session.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: type === 'touchEnd' ? [] : [{ x: x * width, y: y * height, id: 1 }],
      })
    if (mobile) {
      await touch('touchStart', from)
      for (let i = 1; i <= 7; i++) await touch('touchMove', from + ((to - from) * i) / 7)
      await touch('touchEnd')
    } else {
      await page.mouse.move(width * from, height * y)
      await page.mouse.down()
      await page.mouse.move(width * to, height * y, { steps: 7 })
      await page.mouse.up()
    }
  }
  const sample = async (label, delay = 520) => {
    await wait(delay)
    const d = await page.evaluate(() => {
      const m = Music.describe(s)
      const channel = (node) => {
        const wave = new Float32Array(node.fftSize),
          spec = new Float32Array(node.frequencyBinCount)
        node.getFloatTimeDomainData(wave)
        node.smoothingTimeConstant = 0
        node.getFloatFrequencyData(spec)
        const bin = Music.ctx.sampleRate / node.fftSize
        const db = (hz) => {
          const k = Math.round(hz / bin)
          return Math.max(...spec.slice(Math.max(k - 1, 0), k + 2))
        }
        return {
          rms: Math.sqrt(wave.reduce((a, v) => a + v * v, 0) / wave.length),
          peak: Math.max(...wave, -Math.min(...wave)),
          peakHz: spec.indexOf(Math.max(...spec)) * bin,
          lead: db(m.hz),
          second: db(m.hz2),
          bass: db(m.root / 2),
        }
      }
      return {
        pair: s.pair,
        links: s.links,
        mix: m.mix,
        hz: m.hz,
        hz2: m.hz2,
        root: m.root,
        L: channel(Music.left),
        R: channel(Music.right),
      }
    })
    const { links, ...report } = d
    console.log(
      mode,
      label,
      JSON.stringify(report, (_, v) => (typeof v === 'number' ? +v.toFixed(4) : v)),
    )
    assert(Math.max(d.L.peak, d.R.peak) < 0.99, 'Unclipped peaks')
    if (label !== 'Muted') assert(Math.min(d.L.rms, d.R.rms) > 0.00005, 'Audible stereo')
    return d
  }
  const arrive = () =>
    page.waitForFunction(() => !s.sky.transition && s.sky.hit.length > 0, null, { timeout: 7000 })
  const visit = async (id) => {
    await arrive()
    const point = await page.evaluate((id) => s.sky.hit.find((o) => o.id === id), id)
    assert(point, 'Visible world ' + id)
    if (mobile) await page.touchscreen.tap(point.x, point.y)
    else await page.mouse.click(point.x, point.y)
    await page.waitForFunction((id) => s.sky.destination === id && !s.sky.transition, id, {
      timeout: 7000,
    })
    return sample('Approach ' + id)
  }
  const joined = () => page.waitForFunction(() => s.fusion.mix > 0.98, null, { timeout: 7500 })
  const split = () => page.waitForFunction(() => s.fusion.mix < 0.01, null, { timeout: 6000 })
  await page.goto(url)
  await tap('#audio')
  await open(10)
  await room(10)
  for (const n of [11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 1]) {
    await tap('#next')
    await room(n)
  }
  if (!mobile)
    for (const n of [20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10]) {
      await key('[')
      await room(n)
    }

  await open(11)
  await room(11)
  const home = await sample('Observatory')
  assert.equal(home.links.length, 10)
  await shot('11-observatory')
  const link = (d, id) => d.links.find((p) => p.id === id)
  await drag(0.5, 0.3)
  const right = await sample('Face left')
  await tap('#reset')
  await drag(0.5, 0.7)
  const left = await sample('Face right')
  assert(link(right, 8).pan > 0.3 && link(left, 8).pan < -0.3, 'Flight crosses the listener')
  assert(right.R.rms / right.L.rms > left.R.rms / left.L.rms, 'Measured stereo balance follows yaw')
  await tap('#reset')
  const first = await visit(1)
  assert(link(first, 1).gain > link(home, 1).gain, 'Line grows nearer')
  await tap('#special')
  await page.waitForFunction(() => s.sky.pin === 1 && !s.sky.transition, null, { timeout: 7000 })
  const second = await visit(8)
  assert(link(second, 8).gain > link(home, 8).gain, 'Flight grows nearer')
  await tap('#special')
  await room(12)
  assert.deepEqual(await page.evaluate(() => s.pair), [1, 8])
  await sample('Pair from Observatory')
  await shot('12-separated')

  await open(11)
  await room(11)
  await open(12)
  await room(12)
  await page.locator('#pairB').selectOption('7')
  await page.locator('#pairA').selectOption('1')
  await page.waitForFunction(() => s.pair[0] === 1 && s.pair[1] === 7, null, { timeout: 4000 })
  await drag(0.26, 0.51)
  await joined()
  const chord = await sample('Confluence', 620)
  assert(Math.max(chord.L.bass, chord.R.bass) > -58, 'New shared bass at root / 2')
  assert(Math.max(chord.L.lead, chord.R.lead) > -60, 'Harmonized lead')
  await shot('12-confluence')
  await drag(0.5, 0.83, 0.44)
  const shifted = await sample('Transposed')
  assert(shifted.root > chord.root * 1.15, 'Shared tuning follows movement')
  await tap('#audio')
  const mute = await sample('Muted')
  assert(Math.max(mute.L.rms, mute.R.rms) < 1e-6)
  await tap('#audio')
  await tap('#special')
  await split()
  await tap('#special')
  await joined()
  await tap('#reset')
  await split()
  await room(12)
  assert.deepEqual(errors, [])
  await page.close()
  console.log(mode, 'CONNECTIONS OK')
}

;(async () => {
  const installed = '/usr/bin/chromium'
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || (existsSync(installed) ? installed : undefined),
    args: ['--mute-audio'],
  })
  try {
    for (const mode of ['desktop', 'mobile'])
      if (!process.argv[3] || process.argv[3] === mode) await run(browser, mode === 'mobile')
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
