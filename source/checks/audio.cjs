/**
 * Run with NODE_PATH pointing to a local Playwright installation's node_modules:
 *   node source/checks/audio.cjs [path/to/Resonance.html]
 * Uses the actual standalone file offline. No server, microphone or speaker sound.
 * Drives only normal browser input; all game and analyser reads are observational.
 */
const fs = require('node:fs')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const { chromium } = require('playwright')
const file = path.resolve(process.argv[2] || path.join(__dirname, '../../Resonance.html'))
const result = { file, checks: [], signals: {}, errors: [], requests: [] }
function check(name, pass) {
  result.checks.push({ name, pass: !!pass })
  console.log(pass ? 'PASS' : 'FAIL', name)
  if (!pass) process.exitCode = 1
}
const size = { width: 1200, height: 760 }

async function run(browser) {
  const context = await browser.newContext({ viewport: size, offline: true })
  const page = await context.newPage()
  page.on('pageerror', (e) => result.errors.push(e.message))
  page.on('request', (r) => {
    if (!r.url().startsWith('data:')) result.requests.push(r.url())
  })
  const wait = (ms) => page.waitForTimeout(ms)
  const press = (k) => page.keyboard.press(k)
  const turn = async (key) => {
    await page.keyboard.down(key)
    try {
      await page.waitForFunction(() => Math.abs(s.yaw) > 1.35, undefined, { timeout: 5000 })
    } finally {
      await page.keyboard.up(key)
    }
  }
  const drag = async (x1, y1, x2, y2) => {
    await page.mouse.move(x1 * size.width, y1 * size.height)
    await page.mouse.down()
    await page.mouse.move(x2 * size.width, y2 * size.height, { steps: 6 })
    await page.mouse.up()
  }
  async function read(label, ms = 590) {
    await wait(ms)
    const data = await page.evaluate(() => {
      const { room, x, y, z, yaw, muted, time, volume, branch, playing } = s
      const m = Music.describe(s),
        sampleRate = Music.ctx.sampleRate
      function channel(analyser) {
        const samples = new Float32Array(analyser.fftSize)
        analyser.getFloatTimeDomainData(samples)
        const rms = Math.sqrt(samples.reduce((a, v) => a + v * v, 0) / samples.length)
        const peak = Math.max(Math.abs(Math.min(...samples)), Math.max(...samples))
        const fft = new Float32Array(analyser.frequencyBinCount)
        analyser.smoothingTimeConstant = 0
        analyser.getFloatFrequencyData(fft)
        const bin = sampleRate / analyser.fftSize
        const maxHz = fft.indexOf(Math.max(...fft)) * bin
        const dbAt = (hz) =>
          Math.max(...fft.slice(Math.round(hz / bin) - 1, Math.round(hz / bin) + 2))
        return {
          rms,
          peak,
          maxHz,
          atHz: dbAt(m.hz),
          atSecond: dbAt(m.hz * 2),
          atHz2: m.hz2 ? dbAt(m.hz2) : undefined,
        }
      }
      return {
        room,
        x,
        y,
        z,
        yaw,
        time,
        branch,
        volume,
        muted,
        playing,
        hz: m.hz,
        hz2: m.hz2,
        step: m.step,
        root: m.root,
        phrase: m.phrase,
        brightness: m.brightness,
        name: m.name,
        display: document.querySelector('#meter').innerText,
        sampleRate,
        bin: sampleRate / Music.left.fftSize,
        L: channel(Music.left),
        R: channel(Music.right),
      }
    })
    result.signals[label] = data
    const { L, R, hz } = data
    console.log(
      label,
      'target',
      hz.toFixed(1),
      'L/R FFT',
      L.maxHz.toFixed(1),
      R.maxHz.toFixed(1),
      'RMS',
      L.rms.toFixed(4),
      R.rms.toFixed(4),
    )
    return data
  }
  const level = (d) => Math.max(d.L.rms, d.R.rms)
  const matched = (d) => Math.abs(d.L.maxHz - d.hz) < d.bin || Math.abs(d.R.maxHz - d.hz) < d.bin
  const relativeHarmonic = (d) => Math.max(d.L.atSecond, d.R.atSecond) - Math.max(d.L.atHz, d.R.atHz)
  const url = pathToFileURL(file).href
  await page.goto(url)
  await page.waitForFunction(() => window.Music && typeof s != 'undefined', {}, { timeout: 3500 })
  check('No audio context before the first gesture', await page.evaluate(() => !Music.ctx))
  await page.locator('#audio').click()
  await page.waitForFunction(() => Music.ctx?.state === 'running', undefined, { timeout: 3000 })
  const start = await read('Start')
  check(
    '1D sound starts quietly after clicking Enable sound',
    start.room === 1 && level(start) > 0.003 && level(start) < 0.1 && matched(start),
  )
  await drag(0.54, 0.5, 0.17, 0.56)
  const low = await read('Lower')
  await drag(0.18, 0.54, 0.82, 0.48)
  const high = await read('Higher')
  check(
    '1D real pitch follows horizontal drag',
    high.hz > low.hz * 2 && matched(low) && matched(high),
  )
  await press('r')
  const reset = await read('Reset')
  check('R restores initial pitch', Math.abs(reset.hz - start.hz) < 1 && matched(reset))
  await page.locator('#volume').click({ position: { x: 16, y: 17 } })
  const quieter = await read('Quieter')
  check(
    'Changing the volume changes measured output',
    level(quieter) > 0 && level(quieter) < level(reset) * 0.8,
  )
  await page.locator('#volume').click({ position: { x: 32, y: 17 } })
  await drag(0.45, 0.54, 0.5, 0.54)
  await press('m')
  const muted = await read('Muted')
  check('M silences both channels', level(muted) < 1e-6)
  await press('m')
  const unmuted = await read('Unmuted')
  check('M restores sound', level(unmuted) > 0.005)
  await press('2')
  await drag(0.54, 0.5, 0.89, 0.68)
  const plane = await read('Plane')
  await drag(0.89, 0.68, 0.89, 0.44)
  const plane2 = await read('Plane upward')
  check(
    '2D both independently set tones present in opposite stereo channels',
    [plane, plane2].every(
      (d) =>
        d.room === 2 && Math.abs(d.L.maxHz - d.hz2) < d.bin && Math.abs(d.R.maxHz - d.hz) < d.bin,
    ),
  )
  check(
    '2D up changes second pitch and holds first',
    plane2.hz2 > plane.hz2 * 1.5 && Math.abs(plane2.hz - plane.hz) < 1,
  )
  await press('3')
  const space = await read('Chamber')
  await page.keyboard.down('ArrowUp')
  await wait(700)
  await page.keyboard.up('ArrowUp')
  const closer = await read('Forward')
  check(
    '3D walking forward approaches the sources and raises level',
    closer.room === 3 && closer.z < space.z && level(closer) > level(space) * 1.05,
  )
  await press('r')
  await turn('ArrowRight')
  const right = await read('Face right')
  await press('r')
  await turn('ArrowLeft')
  const left = await read('Face left')
  check(
    '3D turning reverses stereo balance',
    right.L.rms > right.R.rms * 1.5 && left.R.rms > left.L.rms * 1.5,
  )
  await press('4')
  await drag(0.3, 0.58, 0.095, 0.69)
  const early = await read('Early')
  await drag(0.1, 0.6, 0.71, 0.7)
  const late = await read('Late')
  await drag(0.71, 0.7, 0.71, 0.38)
  const bright = await read('Bright')
  check(
    '4D scrubbing changes audible pitch across the 8-second sound',
    early.room === 4 &&
      early.time < 0.08 &&
      Math.abs(late.time - 0.75) < 0.04 &&
      late.hz > early.hz * 1.8 &&
      matched(early) &&
      matched(late),
  )
  check(
    '4D upward drag brightens second harmonic while holding pitch',
    Math.abs(late.hz - bright.hz) < 1 && relativeHarmonic(bright) > relativeHarmonic(late) + 10,
  )
  const frozen = await read('Frozen', 370)
  check('4D holds selected moment after release', Math.abs(frozen.time - bright.time) < 0.001)
  await page.locator('#clock').click()
  const running = await read('Resumed', 600)
  check('4D clock control resumes the phrase', running.time > frozen.time + 0.02)
  await press('5')
  const branches = []
  for (const [i, y] of [0.4, 0.54, 0.68].entries()) {
    await drag(0.41, y, 0.63, y)
    const d = await read(['Glass', 'Tide', 'Ember'][i], 450)
    const e = await read('Continuing ' + d.name, 340)
    branches.push(d)
    check(
      '5D branch ' + i + ' opens and its tone reaches both analysers',
      d.room === 5 &&
        d.branch === i &&
        level(d) > 0.002 &&
        [d, e].some((p) => Math.min(p.L.atHz ?? -500, p.R.atHz ?? -500) > -60),
    )
  }
  check(
    '5D distinct phrases with different registers',
    new Set(branches.map((b) => b.phrase.length)).size === 3 &&
      new Set(branches.map((b) => b.root)).size === 3,
  )
  await drag(0.63, 0.68, 0.18, 0.68)
  const transpose = await read('Transposed')
  check(
    '5D horizontal drag transposes the branch',
    transpose.x < branches[2].x - 0.25 &&
      transpose.root < branches[2].root &&
      transpose.phrase.every((hz, i) => hz < branches[2].phrase[i]),
  )
  await press('[')
  check('[ goes to previous room', await page.evaluate(() => s.room === 4))
  await press(']')
  check('] returns to next room', await page.evaluate(() => s.room === 5))
  check(
    'Displayed pitches track the score',
    Object.values(result.signals).every((d) => d.display.includes(d.hz.toFixed(1))),
  )
  check(
    'No clipped samples',
    Object.values(result.signals).every((d) => Math.max(d.L.peak, d.R.peak) < 0.99),
  )
  check(
    'No external requests from standalone file',
    result.requests.every((u) => u === url),
  )
  check('No browser errors', !result.errors.length)
  await context.close()
}
;(async () => {
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
    args: ['--mute-audio'],
  })
  try {
    await run(browser)
  } catch (e) {
    console.error(e)
    result.errors.push(e.message)
    process.exitCode = 1
  } finally {
    await browser.close()
    fs.writeFileSync(path.join(__dirname, 'signal.json'), JSON.stringify(result, null, 2) + '\n')
    console.log(result.checks.filter((c) => c.pass).length, 'of', result.checks.length, 'passed')
  }
})()
