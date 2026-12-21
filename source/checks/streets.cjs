// Walk all four districts through keyboard controls in the local player.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
;(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
    args: ['--mute-audio'],
  })
  try {
    const page = await b.newPage({ viewport: { width: 1000, height: 650 } })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto((process.argv[2] || 'http://127.0.0.1:8749/') + '?room=19')
    await page.click('#audio')
    const walk = async (key, target) => {
      await page.keyboard.down(key)
      try {
        await page.waitForFunction(target, null, { timeout: 15000 })
      } finally {
        await page.keyboard.up(key)
      }
    }
    const measure = async (zone) => {
      await page.waitForTimeout(500)
      const row = await page.evaluate(() => {
        const j = s.journey.city
        return {
          x: j.x,
          z: j.z,
          zone: j.zone,
          name: j.layers[j.zone].name,
          gain: j.layers[j.zone].gain,
          rms: [Music.left, Music.right].map((n) => {
            const a = new Float32Array(n.fftSize)
            n.getFloatTimeDomainData(a)
            return Math.sqrt(a.reduce((x, v) => x + v * v, 0) / a.length)
          }),
        }
      })
      console.log(row)
      assert(row.zone === zone && row.gain > 0.82 && row.rms.some((v) => v > 0.00035))
    }
    await walk('w', () => s.journey.city.z <= 12.4)
    await measure(0)
    await walk('w', () => s.journey.city.z <= 0.38)
    await walk('a', () => s.journey.city.x <= -11.55)
    await measure(1)
    await walk('d', () => s.journey.city.x >= 11.55)
    await measure(2)
    await walk('a', () => s.journey.city.x <= 0.37)
    await walk('w', () => s.journey.city.z <= -11.55)
    await measure(3)
    await page.keyboard.press('r')
    await page.keyboard.press('Shift+Digit8')
    assert.equal(await page.evaluate(() => s.room), 20)
    await page.keyboard.press(']')
    assert.equal(await page.evaluate(() => s.room), 1)
    assert.deepEqual(errors, [])
    console.log('PASS four street mixes')
  } finally {
    await b.close()
  }
})()
