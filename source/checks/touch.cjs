const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const path = require('node:path')
const file = 'file://' + path.resolve(__dirname, '../../Resonance.html')
;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
    args: ['--mute-audio'],
  })
  try {
    const context = await browser.newContext({
      hasTouch: true,
      isMobile: true,
      offline: true,
      deviceScaleFactor: 2,
      viewport: { width: 390, height: 844 },
    })
    const page = await context.newPage(),
      cdp = await context.newCDPSession(page),
      errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto(file)
    const wait = (ms) => page.waitForTimeout(ms)
    const shot = async (name) => {
      await wait(490)
      await page.screenshot({ path: path.join(__dirname, 'captures', name + '.png'), scale: 'css' })
    }
    const tap = (selector) => page.locator(selector).tap({ timeout: 2400 })
    const state = () => page.evaluate(() => ({ ...s, sound: Music.ctx?.state }))
    async function drag(x, y, u, v) {
      const ev = (type, xx, yy) =>
        cdp.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: type === 'touchEnd' ? [] : [{ x: xx, y: yy, id: 0 }],
        })
      await ev('touchStart', x, y)
      for (let i = 1; i <= 5; i++) await ev('touchMove', x + ((u - x) * i) / 5, y + ((v - y) * i) / 5)
      await wait(250)
      await ev('touchEnd')
      await wait(190)
      const { room, x: position, y: height } = await state()
      console.log('Drag', room, position, height)
    }
    await shot('phone1')
    await drag(110, 440, 310, 430)
    let a = await state()
    assert(a.x > 0.8 && a.playing && a.sound === 'running')
    await tap('#audio')
    assert((await state()).muted)
    await tap('#audio')
    assert(!(await state()).muted)
    await tap('#reset')
    assert.equal((await state()).x, 0.5)
    await tap('#next')
    await shot('phone2')
    await drag(250, 350, 95, 545)
    a = await state()
    assert(a.x < 0.25 && a.y > 0.7 && a.room === 2)
    await tap('nav button:nth-of-type(3)')
    await shot('phone3')
    await drag(140, 540, 220, 350)
    a = await state()
    assert(a.z < 6 && a.yaw > 0.5)
    await tap('nav button:nth-of-type(4)')
    await drag(100, 410, 225, 350)
    a = await state()
    assert(a.time > 0.5 && !a.running && a.y < 0.25)
    await shot('phone4')
    await tap('#clock')
    await wait(380)
    assert((await state()).time > a.time)
    await tap('nav button:nth-of-type(5)')
    await shot('phone5')
    await drag(190, 540, 178, 348)
    a = await state()
    assert(a.branch === 0)
    await drag(190, 348, 220, 577)
    a = await state()
    assert(a.branch === 2)
    for (let room = 6; room <= 10; room++) {
      await tap('#next')
      assert.equal((await state()).room, room)
      // Start inside the sun or galactic core to avoid catching a moving
      // object. The separate depth test deliberately selects those objects.
      if (room === 7 || room === 10) await drag(195, 441, 265, 340)
      else await drag(125, 505, 265, 340)
      a = await state()
      assert(a.x > 0.67 && a.y < 0.13)
      await shot('phone' + room)
    }
    await tap('#immerse')
    assert(!(await page.locator('nav').isVisible()))
    await tap('#immerse')
    await tap('#help')
    await shot('guide')
    await tap('#close')
    for (const room of [11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 1]) {
      await tap('#next')
      assert.equal((await state()).room, room)
    }
    for (const [width, height] of [
      [320, 568],
      [844, 390],
      [1280, 720],
    ]) {
      await page.setViewportSize({ width, height })
      for (const i of [3, 4, 5]) {
        await tap('nav button:nth-of-type(' + i + ')')
        await shot('p' + width + '-' + i)
        console.log(
          width,
          i,
          await page.evaluate(() => {
            const box = (id) => document.querySelector(id).getBoundingClientRect()
            return [
              box('#brand').right < box('#tools').left,
              box('header').bottom < box('main').top,
              box('main').bottom / innerHeight,
              box('#action').bottom < box('nav').top,
            ]
          }),
        )
      }
    }
    console.log('Errors:', errors)
    assert.deepEqual(errors, [])
    console.log('TOUCH PASS')
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
