// Exercise each room's deeper interaction with real Chromium mouse or touch events.
const { chromium } = require('playwright'),
  path = require('node:path'),
  assert = require('node:assert/strict')
const base = path.resolve(__dirname, '../../Resonance.html')
;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
    args: ['--mute-audio'],
  })
  const errors = []
  try {
    const mobile = process.argv[3] === 'mobile'
    const width = mobile ? 390 : 1400,
      height = mobile ? 844 : 880
    const page = await browser.newPage({
      viewport: { width, height },
      offline: true,
      hasTouch: mobile,
      isMobile: mobile,
    })
    page.on('pageerror', (e) => {
      console.log(e)
      errors.push(e.message)
    })
    const wait = (ms) => page.waitForTimeout(ms)
    const key = (k) => page.keyboard.press(k)
    const open = (n) =>
      mobile ? page.locator('nav button:nth-of-type(' + n + ')').tap() : key(String(n % 10))
    const device = await page.context().newCDPSession(page)
    const touch = (type, x, y) =>
      device.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 0 }],
      })
    let x0 = 0,
      y0 = 0,
      pressed = false
    const pointer = mobile
      ? {
          async move(x, y, { steps = 1 } = {}) {
            if (pressed)
              for (let i = 1; i <= steps; i++)
                await touch('touchMove', x0 + ((x - x0) * i) / steps, y0 + ((y - y0) * i) / steps)
            x0 = x
            y0 = y
          },
          async down() {
            pressed = true
            await touch('touchStart', x0, y0)
          },
          async up() {
            pressed = false
            await touch('touchEnd')
          },
          click: (x, y) => page.touchscreen.tap(x, y),
        }
      : page.mouse
    const special = () => (mobile ? page.locator('#special').tap() : key('e'))
    const point = (x, y, steps = 1) => pointer.move(width * x, height * y, { steps })
    const click = (x, y) => pointer.click(width * x, height * y)
    const drag = async (a, b, x, y) => {
      await point(a, b)
      await pointer.down()
      await point(x, y, 5)
      await pointer.up()
    }
    const snap = async (name, ms = 380) => {
      await wait(ms)
      const info = await page.evaluate(() => {
        const { room, echo, dive, duet, gravity } = s
        const wave = new Float32Array(Music.left.fftSize)
        Music.left.getFloatTimeDomainData(wave)
        return {
          room,
          mode: [s.passage?.name, s.refraction?.inside],
          echo: echo?.rate,
          duet,
          dive,
          gravity,
          detail: document.getElementById('detail').innerText,
          peak: Math.max(...wave),
        }
      })
      console.log(name, JSON.stringify(info))
      await page.screenshot({
        path: path.join(__dirname, 'captures', (mobile ? 'small' : 'deep') + name + '.png'),
      })
      assert(info.peak > 0.0001 && info.peak < 1)
    }
    await page.goto(require('node:url').pathToFileURL(path.resolve(process.argv[2] || base)).href)
    await wait(350)
    await drag(0.23, 0.54, 0.72, 0.54)
    await snap(1, 250)
    assert(await page.evaluate(() => s.harmonic > 1))
    await open(2)
    await click(0.28, 0.44)
    await click(0.48, 0.63)
    await click(0.76, 0.49)
    await snap(2)
    assert.equal(await page.evaluate(() => s.drops.length), 3)
    await open(3)
    if (mobile) {
      await point(0.5, 0.62)
      await pointer.down()
      await point(0.5, 0.37, 3)
    } else await page.keyboard.down('w')
    await page.waitForFunction(() => s.passage.inside > 0.98, null, { timeout: 8000 })
    if (mobile) await pointer.up()
    else await page.keyboard.up('w')
    await snap(3)
    assert(await page.evaluate(() => s.passage.name === 'Halo'))
    if (!mobile) {
      for (const [direction, name] of [
        [-1, 'Reef'],
        [1, 'Bloom'],
      ]) {
        await key('r')
        await point(0.5, 0.54)
        await pointer.down()
        const target = Math.atan2(4, 7) * direction
        await pointer.move(width * 0.5 + (target * Math.min(width, 880)) / 3.6, height * 0.54)
        await pointer.up()
        await page.keyboard.down('w')
        await page.waitForFunction(() => s.passage.inside > 0.98, null, { timeout: 9000 })
        await page.keyboard.up('w')
        await snap(name)
        assert.equal(await page.evaluate(() => s.passage.name), name)
        await page.keyboard.down('s')
        await page.waitForFunction(() => s.passage.inside === 0, null, { timeout: 9000 })
        await page.keyboard.up('s')
      }
    }
    await open(4)
    await click(0.22, 0.49)
    await special()
    await drag(0.3, 0.57, 0.75, 0.42)
    await snap(4)
    assert(await page.evaluate(() => s.echo?.rate < 0))
    await open(5)
    await drag(0.37, 0.4, 0.61, 0.66)
    await snap(5, 730)
    assert(await page.evaluate(() => s.duet === 0 && s.branch === 2))
    await drag(0.4, 0.66, 0.74, 0.66)
    assert(await page.evaluate(() => s.duet === 0 && s.branch === 2 && s.x > 0.6))
    await special()
    assert(await page.evaluate(() => s.duet === -1))
    await open(6)
    await point(0.54, 0.54)
    await pointer.down()
    await wait(1040)
    await point(0.66, 0.42, 3)
    await snap(6)
    assert(await page.evaluate(() => s.refraction.inside))
    await pointer.up()
    await open(7)
    await wait(510)
    const [x, y] = await page.evaluate(() => s.planetPoints[0])
    await pointer.move(x, y)
    await pointer.down()
    await point(0.88, 0.53, 5)
    await snap(7)
    await pointer.up()
    assert(await page.evaluate(() => s.gravity[0] > 2))
    await open(8)
    for (const [i, x] of [0.23, 0.5, 0.79].entries()) {
      await click(x, 0.4)
      await page.waitForFunction(
        (target) => s.passage.name === target,
        ['Helix', 'Zenith', 'Petal'][i],
        { timeout: 5000 },
      )
      await snap('8-' + i, 500)
      assert(await page.evaluate(() => s.passage.name.length > 0))
      await click(x, 0.712)
      await page.waitForFunction(() => !s.passage.name, null, { timeout: 5000 })
      assert(await page.evaluate(() => !s.passage.name))
    }
    await open(9)
    await point(0.5, 0.52)
    await pointer.down()
    await wait(1060)
    await point(0.7, 0.52, 3)
    await snap(9)
    assert(await page.evaluate(() => s.refraction.inside))
    await pointer.up()
    await open(10)
    await wait(600)
    const star = await page.evaluate(() => s.starPoints[3])
    await pointer.click(...star)
    await snap(10, 1400)
    assert(await page.evaluate(() => s.dive === 3))
    const neighbors = () => page.evaluate(() => s.memories.filter((_, i) => i !== 3))
    const beforeEdit = await neighbors()
    await drag(0.34, 0.57, 0.73, 0.38)
    // Let the instrument return to playback after the last touch has ended.
    await page.waitForFunction(() => !s.active && s.insidePath.length > 1, null, { timeout: 3000 })
    assert(await page.evaluate(() => s.memories[3].x > 0.71))
    assert.deepEqual(await neighbors(), beforeEdit)
    await special()
    await snap('return', 920)
    assert(await page.evaluate(() => s.dive === -1))
    if (!mobile) {
      for (const room of [6, 9]) {
        await open(room)
        await special()
        await page.waitForFunction(() => s.refraction.inside, null, { timeout: 3000 })
        await key('ArrowLeft')
        await special()
        await page.waitForFunction(() => !s.refraction.inside, null, { timeout: 3000 })
      }
      await open(7)
      await special()
      await key('ArrowUp')
      await special()
      assert(await page.evaluate(() => s.gravity[0] === 3 && s.grab === -1))
      await open(5)
      await special()
      await page.waitForFunction(
        () => document.querySelectorAll('#paths [aria-pressed="true"]').length === 2,
      )
      await special()
      await page.waitForFunction(
        () => document.querySelectorAll('#paths [aria-pressed="true"]').length === 1,
      )
    }
    assert.deepEqual(errors, [])
    console.log('DEEP OK')
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
