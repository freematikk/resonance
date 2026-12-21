// Stress the change from a horizontal swipe to a tap on Next.
const { resolve } = require('node:path')
const { pathToFileURL } = require('node:url')
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
;(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
    args: ['--mute-audio'],
  })
  try {
    const p = await b.newPage({
      offline: true,
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      reducedMotion: 'reduce',
    })
    const cd = await p.context().newCDPSession(p)
    const trace = []
    p.on('pageerror', (e) => trace.push(e.message))
    await p.goto(pathToFileURL(resolve(__dirname, '../../Resonance.html')).href + '?room=12')
    const tp = (type, x = 0, y = 450) =>
      cd.send('Input.dispatchTouchEvent', {
        type: 'touch' + type,
        touchPoints: type === 'End' ? [] : [{ id: 1, x, y }],
      })
    for (let i = 0; i < 9; i++) {
      await p.selectOption('#roomPicker', '12')
      if (!(await p.evaluate(() => s.fusion.joined))) await p.tap('#special')
      assert(await p.evaluate(() => s.fusion.joined))
      await tp('Start', 194)
      await tp('Move', i % 2 ? 40 : 348)
      await tp('End')
      await p.tap('#next')
      await p.waitForTimeout(125)
      assert.equal(await p.evaluate(() => s.room), 13)
      console.log('fast transition', i + 1, await p.evaluate(() => s.journey.blend))
    }
    await p.selectOption('#roomPicker', '17')
    await p.waitForTimeout(540)
    for (let i = 0; i < 2; i++) {
      await p.tap('#special')
      assert.equal(await p.evaluate(() => s.journey.lag), i ? 1 : 4)
    }
    await p.tap('#reset')
    assert.equal(await p.evaluate(() => s.journey.lag), 3)
    await p.selectOption('#roomPicker', '19')
    await p.waitForTimeout(800)
    await p.screenshot({ path: resolve(__dirname, 'captures/City-phone.png') })
    for (let i = 0; i < 20; i++) {
      await p.tap('#next')
      const room = await p.evaluate(() => s.room)
      assert.equal(room, ((19 + i) % 20) + 1)
    }
    assert.deepEqual(trace, [])
    console.log('Rapid touch navigation passed')
  } finally {
    await b.close()
  }
})()
