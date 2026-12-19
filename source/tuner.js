// One reference pitch follows the listener across the museum. Editing the field
// only previews a pitch. Enter, a preset, a nudge or a mode button commits it.
function createTuner(s, listen, stop) {
  const field = $('hz')
  const panel = $('tuner')
  const trigger = $('tune')
  const slider = $('tuneSlider')
  const status = $('tuneStatus')
  const presets = [174, 285, 396, 417, 432, 440, 528, 639, 741, 852, 963, 1000]
  const modes = { pure: $('tunePure'), blend: $('tuneBlend'), off: $('tuneOff') }
  const state = (s.tuner = { mode: 'off', hz: 963 })
  const fmt = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(2))
  const valid = (raw) => {
    const str = raw.trim().replace(',', '.')
    return /^\d+(\.\d{1,2})?$/.test(str) && +str >= 20 && +str <= 2000 ? +str : null
  }
  const round = (n) => Math.round(clamp(n, 20, 2000) * 100) / 100

  function message(text, error = false) {
    status.classList.toggle('error', error)
    status.textContent = text
  }
  function report() {
    const hz = fmt(state.hz) + ' Hz'
    const label = state.mode === 'pure' ? 'Pure tone' : 'Blend'
    const active = state.mode !== 'off'
    const name = active ? label + ' · ' + hz : 'Tuner'
    $('tuneName').textContent = name
    trigger.dataset.pitch = hz
    trigger.title = 'Precision tuner (T)' + (active ? ' · ' + name : '')
    trigger.setAttribute('aria-label', 'Precision tuner' + (active ? ', ' + name : ''))
    if (active) document.body.dataset.tone = state.mode
    else delete document.body.dataset.tone
    for (const [key, button] of Object.entries(modes))
      button.setAttribute('aria-pressed', state.mode === key)
    if (field.getAttribute('aria-invalid') === 'true') return
    if (active && s.muted) message('Muted · Use the speaker to hear ' + hz + '.')
    else if (state.mode === 'pure') message(hz + ' alone · Blend to hear the room too.')
    else if (state.mode === 'blend') message(hz + ' with the room · Off removes the tone.')
    else message('Tap a preset or choose Pure tone to listen.')
  }

  // A fixed 8 ms window displays 7.704 cycles at 963 Hz. The slider gives
  // every octave equal travel, while the field and buttons work in hertz.
  function preview(hz) {
    const u = Math.log10(hz / 20) / 2
    slider.value = Math.round(u * 10000)
    slider.style.setProperty('--t', u * 100 + '%')
    slider.setAttribute('aria-valuetext', fmt(hz) + ' Hz')
    const trace = []
    for (let i = 0; i <= 336; i++) {
      const y = 22 - 17 * Math.sin(TAU * hz * 0.008 * (i / 336 - 0.5))
      trace.push(i + ',' + y.toFixed(2))
    }
    $('toneTrace').setAttribute('d', 'M' + trace.join(' L'))
    for (const button of $('tonePresets').children)
      button.setAttribute('aria-pressed', +button.dataset.hz === hz)
    field.setAttribute('aria-invalid', 'false')
  }
  function resizeField() {
    field.style.width = clamp(field.value.length + 0.35, 3.1, 7.35) + 'ch'
  }
  function showPitch() {
    field.value = fmt(state.hz)
    resizeField()
    preview(state.hz)
    report()
  }
  function invalid() {
    field.setAttribute('aria-invalid', 'true')
    message('Enter 20–2,000 Hz with up to two decimals.', true)
  }
  function play(hz, mode = state.mode === 'off' ? 'pure' : state.mode) {
    if (hz === null) {
      invalid()
      field.focus()
      return
    }
    state.hz = hz
    state.mode = mode
    if (document.activeElement === field) field.blur()
    showPitch()
    if (mode !== 'off') listen()
  }
  function nudge(delta) {
    const before = valid(field.value)
    play(before === null ? null : round(before + delta))
  }
  for (const hz of presets) {
    const button = document.createElement('button')
    button.textContent = String(hz)
    button.dataset.hz = hz
    button.setAttribute('aria-label', hz + ' Hz')
    button.onclick = () => play(hz)
    $('tonePresets').append(button)
  }
  field.onfocus = () => field.select()
  field.oninput = () => {
    resizeField()
    const hz = valid(field.value)
    if (hz === null) return invalid()
    preview(hz)
    message('Press Enter or choose a mode to set ' + fmt(hz) + ' Hz.')
  }
  field.onkeydown = (e) => {
    if (e.isComposing) return
    if (e.key === 'Enter') {
      e.preventDefault()
      play(valid(field.value))
    }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault()
      nudge((e.key === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? 1 : 0.01))
      field.focus()
    }
  }
  slider.oninput = () => play(round(20 * 100 ** (slider.value / 10000)))
  $('tuneDown').onclick = () => nudge(-0.01)
  $('tuneUp').onclick = () => nudge(0.01)
  modes.pure.onclick = () => play(valid(field.value), 'pure')
  modes.blend.onclick = () => play(valid(field.value), 'blend')
  modes.off.onclick = () => play(state.hz, 'off')

  function toggle(show = panel.hidden, restore = true) {
    if (show === !panel.hidden) return
    if (show) {
      stop()
      if (document.body.classList.contains('immersive')) $('immerse').click()
      showPitch()
    }
    panel.hidden = !show
    trigger.setAttribute('aria-expanded', show)
    if (show) {
      panel.scrollTop = 0
      modes.pure.focus({ preventScroll: true })
    } else if (restore) trigger.focus({ preventScroll: true })
    else if (panel.contains(document.activeElement)) document.activeElement.blur()
  }
  trigger.onclick = () => toggle()
  $('tuneClose').onclick = () => toggle(false)
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (
        !panel.hidden &&
        !panel.contains(e.target) &&
        !trigger.contains(e.target) &&
        !$('soundbox').contains(e.target)
      )
        toggle(false, false)
    },
    true,
  )
  // Keep the editor above the on-screen keyboard, including browsers in
  // which the visual viewport shrinks but the layout viewport stays tall.
  function placeEditor() {
    const view = window.visualViewport
    const inset = view && view.scale === 1 ? innerHeight - view.height - view.offsetTop : 0
    if (inset > 90 && !panel.hidden && document.activeElement === field) {
      panel.style.top = 'auto'
      panel.style.bottom = inset + 6 + 'px'
      panel.style.maxHeight = Math.max(120, view.height - 12) + 'px'
      panel.scrollTop = 0
    } else {
      panel.style.top = panel.style.bottom = panel.style.maxHeight = ''
    }
  }
  window.visualViewport?.addEventListener('resize', placeEditor)
  field.addEventListener('blur', placeEditor)

  // An optional link can cue the tuner, never start audio on page load.
  const cue = valid(new URLSearchParams(location.search).get('hz') || '')
  if (cue !== null) state.hz = cue
  showPitch()
  return { toggle, report, fmt, cue }
}
