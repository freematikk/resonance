/**
 * Offline signal checks for the extended rooms. Run with Playwright available:
 *   node source/checks/expansion.cjs [path/to/Resonance.html]
 * All input is through Chromium. Mute physical output and read only the
 * game's post-master analyser nodes. No network or microphone is needed.
 */
const fs = require('node:fs')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const { chromium } = require('playwright')
const file = path.resolve(process.argv[2] || path.join(__dirname, '../../Resonance.html'))
const url = pathToFileURL(file).href
const width = 1120,
  height = 720
let checks = 0,
  failed = 0
function check(message, pass) {
  checks++
  console.log(pass ? 'PASS' : 'FAIL', message)
  if (!pass) failed++
}
async function run(browser) {
  const page = await browser.newPage({ offline: true, viewport: { width, height } })
  const errors = [],
    external = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('request', (req) => {
    if (req.url() !== url && !req.url().startsWith('data:')) external.push(req.url())
  })
  const key = (k) => page.keyboard.press(k)
  const wait = (ms) => page.waitForTimeout(ms)
  async function drag(x, y, hold = false) {
    await page.mouse.move(width * 0.5, height * 0.54)
    await page.mouse.down()
    await page.mouse.move(width * x, height * y, { steps: 5 })
    if (!hold) await page.mouse.up()
  }
  const samples = []
  async function read(label, ms = 620) {
    await wait(ms)
    const sample = await page.evaluate(() => {
      const m = Music.describe(s)
      const bin = Music.ctx.sampleRate / Music.left.fftSize
      const expected = m.orbits?.map((o) => o.hz) || m.tones || [m.hz]
      function channel(node) {
        const wave = new Float32Array(node.fftSize)
        node.getFloatTimeDomainData(wave)
        const rms = Math.sqrt(wave.reduce((sum, v) => sum + v * v, 0) / wave.length)
        const peak = Math.max(Math.abs(Math.min(...wave)), Math.max(...wave))
        const spec = new Float32Array(node.frequencyBinCount)
        node.smoothingTimeConstant = 0
        node.getFloatFrequencyData(spec)
        function near(hz) {
          const i = Math.round(hz / bin)
          const level = Math.max(...spec.slice(i - 1, i + 2))
          return Number.isFinite(level) ? level : -999
        }
        return { rms, peak, hz: spec.indexOf(Math.max(...spec)) * bin, at: expected.map(near) }
      }
      return {
        ...m,
        L: channel(Music.left),
        R: channel(Music.right),
        room: s.room,
        time: s.time,
        travel: s.travel,
        expected,
        bin,
        display: document.querySelector('#meter').innerText.replace(/\s+/g, ' '),
      }
    })
    const { L, R } = sample
    console.log(
      label,
      sample.display,
      '| RMS',
      L.rms.toFixed(4),
      R.rms.toFixed(4),
      '| FFT peaks',
      L.hz.toFixed(1),
      R.hz.toFixed(1),
      'Hz',
    )
    samples.push(sample)
    return sample
  }
  const present = (d) => d.expected.every((_, i) => Math.max(d.L.at[i], d.R.at[i]) > -69)
  await page.goto(url)
  await page.locator('#audio').click()
  await page.waitForFunction(() => Music.ctx?.state === 'running', undefined, { timeout: 3500 })
  await key('6')
  await drag(0.14, 0.66)
  const near = await read('Short echo')
  await drag(0.86, 0.41)
  const far = await read('Long echo')
  check(
    '6D drag lengthens the delay and raises the pluck',
    near.room === 6 &&
      far.delay - near.delay > 0.3 &&
      far.hz > near.hz * 2 &&
      present(near) &&
      present(far),
  )
  // Look across more than one pluck interval, short windows capture the
  // left bounce and then the right bounce of the same ping-pong delay.
  const echoes = await page.evaluate(async () => {
    const a = new Float32Array(1024)
    function power(node) {
      node.getFloatTimeDomainData(a)
      return a.reduce((sum, v) => sum + v * v, 0)
    }
    const end = Music.ctx.currentTime + 2.5
    let l = 1,
      r = 1
    do {
      const p = power(Music.left),
        q = power(Music.right)
      l = Math.max(l, p / (q + 1e-10))
      r = Math.max(r, q / (p + 1e-10))
      await new Promise((done) => setTimeout(done, 20))
    } while (Music.ctx.currentTime < end)
    return [Math.sqrt(l), Math.sqrt(r)]
  })
  console.log(
    'Strongest L/R and R/L RMS ratios',
    echoes.map((n) => n.toFixed(2)),
  )
  check(
    '6D echoes alternate between channels',
    echoes.every((n) => n > 1.23),
  )
  await key('7')
  await drag(0.19, 0.68)
  const slow = await read('Slow orbits')
  const slow2 = await read('Slow advance', 470)
  await drag(0.8, 0.39)
  const fast = await read('Fast orbits')
  const fast2 = await read('Fast advance', 470)
  check(
    '7D four audible tones follow the 2:3:5:7 orbits',
    slow.room === 7 &&
      slow.orbits.map((o) => o.beats).join(':') === '2:3:5:7' &&
      present(slow) &&
      present(fast),
  )
  check(
    '7D movement increases tuning and pulse rate',
    fast.hz > slow.hz * 2 && fast2.travel - fast.travel > (slow2.travel - slow.travel) * 1.5,
  )
  await key('8')
  await drag(0.12, 0.68)
  const left = await read('Slow flight')
  await drag(0.9, 0.39)
  const right = await read('Fast flight')
  check(
    '8D velocity and audible pitch rise',
    left.room === 8 &&
      right.speed > left.speed * 3 &&
      right.hz > left.hz * 2 &&
      present(left) &&
      present(right),
  )
  check('8D steering changes stereo balance', left.L.rms > left.R.rms && right.R.rms > right.L.rms)
  await key('9')
  await drag(0.11, 0.39)
  const split = await read('Split choir')
  await drag(0.5, 0.57)
  const tuned = await read('Aligned choir', 900)
  check(
    '9D the high chorus voices split apart and return to unison',
    split.room === 9 &&
      Math.abs(split.tones[6] - split.tones[7]) > 25 &&
      split.detune > 50 &&
      tuned.detune < 1 &&
      tuned.tones[6] === tuned.tones[7] &&
      [6, 7].every((i) => Math.max(split.L.at[i], split.R.at[i]) > -65) &&
      present(tuned),
  )
  check('9D lifting the pointer widens the stereo stage', split.spread > tuned.spread)
  await key('0')
  const seed = await read('Original memories')
  await drag(0.9, 0.39, true)
  const live = await read('Painting')
  await page.mouse.up()
  await drag(0.1, 0.62, true)
  const lower = await read('Lower lead')
  await page.mouse.up()
  const replay = await read('Replay', 780)
  check(
    '10D a 16-note phrase plays and advances',
    seed.room === 10 && seed.phrase.length === 16 && replay.step !== lower.step,
  )
  check(
    '10D dragging rewrites the remembered melody',
    seed.phrase.some((hz, i) => hz !== replay.phrase[i]),
  )
  check(
    '10D the live voice transposes over the melody',
    live.hz > lower.hz * 2 && present(live) && present(lower),
  )
  await key('m')
  const muted = await read('Muted')
  check('10D mute reaches silence on both channels', muted.L.rms < 1e-6 && muted.R.rms < 1e-6)
  await key('m')
  await key('1')
  const first = await read('Return to line')
  check('Return to 1D restores the original voice', first.room === 1 && present(first))
  check(
    'All sampled peaks are below clipping',
    samples.every((d) => Math.max(d.L.peak, d.R.peak) < 0.99),
  )
  check('No external requests', !external.length)
  check('No page errors', !errors.length)
  if (errors.length) console.error(errors)
}
;(async () => {
  if (!fs.readFileSync(file, 'utf8').includes('drawCosmos'))
    throw Error('Rebuild the standalone HTML before running this check.')
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
    headless: true,
    args: ['--mute-audio'],
  })
  try {
    await run(browser)
  } finally {
    await browser.close()
  }
  console.log(checks - failed, 'of', checks, 'checks passed')
  if (failed) process.exitCode = 1
})().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
