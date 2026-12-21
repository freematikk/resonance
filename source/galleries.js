// Gallery text, navigation glyphs, and instruments for the second half.
const Galleries = (() => {
  const icons = [
    'M2 4h3l2 6-1 5 3 5H2zM22 4h-3l-2 6 1 5-3 5h7zM9 12h6m-2-2 2 2-2 2',
    'M2 7q4-4 10 0t10 0M3 7v11m4-13v10m5-8v13m5-11v7m4-8v11',
    'M2 18q7-1 13-12M4 20q8-3 13-11M11 18l5-4M21 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    'M12 5q0 7 7 7-7 0-7 7 0-7-7-7 7 0 7-7ZM4 5v2M3 6h2m13 13h3m-1.5-1.5v3M18 4h.5M5 19h.5',
    'M9 6a3 3 0 1 0 6 0 3 3 0 1 0-6 0M7 20l3-8h4l3 8zM5 8a2 2 0 1 0 .01 0M6 14H4l-2 5h3M19 8a2 2 0 1 0 .01 0M18 14h2l2 5h-3',
    'M19 12a7 7 0 1 0-14 0 7 7 0 1 0 14 0M12 5q-9 7 0 14M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
    'M2 20h20M3 20V9l5-2v13M8 12h3V5l4-3v18m0-11 5 2v9M5 11v2m8-6v3m4 3v2',
    'M21 12a9 9 0 1 0-18 0 9 9 0 1 0 18 0M1 12h9m4 0h9M14 12a2 2 0 1 0-4 0 2 2 0 1 0 4 0',
  ]
  const rooms = [
    {
      title: 'Echo Canyon',
      label: 'Echo time',
      desc: 'Widen the gap to hear the echo return later.',
      hint: 'Drag a cliff · Release to send',
      keys: '← → · E',
      lesson:
        'Pull either cliff outward. Tap or release to send a note across the canyon. The return travels twice the gap, modeled at 343 meters per second. Use the arrows to set the gap and E to send another pulse.',
      draw: Phenomena.draw,
    },
    {
      title: 'The Veil',
      label: 'Filter cutoff',
      desc: 'Pull light down to soften the first world.',
      hint: 'Draw the curtain up or down',
      keys: '↑ ↓ · E',
      lesson:
        'The curtain is a low-pass filter. As you lower it, higher frequencies fade and the pulse underneath comes forward. Listen to the second world for comparison. E closes or opens the curtain.',
      draw: Phenomena.draw,
    },
    {
      title: 'Flyby',
      label: 'Passing pitch',
      desc: 'Listen for the rise on approach and the fall as it leaves.',
      hint: 'Sling across the center',
      keys: '↑ ↓ Speed · E',
      lesson:
        'Sweep sideways and release. A longer throw is faster. Aim close to the center to hear a sharper turn in pitch. This is a musical model of the Doppler effect. Up and down change speed. E sends the world back.',
      draw: Phenomena.draw,
    },
    {
      title: 'Stardust',
      label: 'Scatter',
      desc: 'Pull the note apart into tiny fragments of sound.',
      hint: 'Drag out to scatter · In to gather',
      keys: '← → · E',
      lesson:
        'Each point of light is part of a cloud. Move outward to break a steady tone into short sounds called grains. Bring them back to the center to restore the tone. E switches between the extremes.',
      draw: Phenomena.draw,
    },
    {
      title: 'The Choir',
      label: 'Entry delay',
      desc: 'Four voices follow your path, each singing your melody later.',
      hint: 'Draw a trail for the singers',
      keys: '↑ ↓ Tempo · E',
      lesson:
        'Draw anywhere in the water. Four figures trace your stroke in turn, carrying the sixteen notes from Genesis. Left and right move each voice in stereo. The spacing sets how many notes later each singer enters. E changes the spacing. Arrows change tempo. Hold Space and use the arrows to draw.',
      draw: Chorus.draw,
    },
    {
      title: 'Eclipse',
      label: 'Voices lit',
      desc: 'Cover a singer to hear the rhythms left behind.',
      hint: 'Sweep the shadow · Pull down to widen',
      keys: 'Arrows · E',
      lesson:
        'The four singers keep their place even while they fall silent. Sweep the moon sideways and down to cover more voices, or lift it to uncover them. E clears or centers the shadow. Your mix travels with you.',
      draw: Chorus.draw,
    },
    {
      title: 'The City',
      label: 'Nearest district',
      desc: 'Walk the streets of your melody. Listen at each crossing.',
      hint: 'Drag to turn · Hold upward to walk',
      keys: 'WASD + ← →',
      lesson:
        'Sixteen blocks grow from your Genesis notes. Walk past Echo and head straight to Choir, turn left for Veil or right for Stardust at the central crossing. Distance changes the mix. Drag sideways to turn and up or down to walk, or use the arrows. A and D sidestep. E brings you back to the start.',
      draw: City.draw,
    },
    {
      title: 'Home',
      label: 'Home tone',
      desc: 'Your whole journey is waiting inside one point.',
      hint: 'Hold the light, then release',
      keys: 'Hold Space',
      lesson:
        'Hold the point or Space, then let go. A 32-second piece unfolds from your chosen worlds, your melody, your gestures and where you stood in the city. It settles into a single tone. Press E to play or stop. Back to 1D keeps your work in this tab. Refreshing starts a new session.',
      draw: HomeArt.draw,
    },
  ]
  function display(s, m) {
    const j = s.journey
    const pair = j.pair.map((n) => WorldArt.names[n]).join(' + ')
    const hz = m.hz.toFixed(1)
    switch (s.room) {
      case 13:
        return {
          value: Math.round((j.gap * 2000) / 343).toString(),
          unit: 'ms',
          detail: Math.round(j.gap) + ' m · ' + hz + ' Hz',
          action: 'Send pulse',
          desc: pair + ' · Widen the gap for a longer echo.',
        }
      case 14:
        return {
          value: Math.round(m.cutoff).toString(),
          unit: 'Hz',
          detail: WorldArt.names[j.pair[0]] + ' · ' + Math.round(j.veil * 100) + '% veiled',
          action: j.veil >= 0.5 ? 'Lift veil' : 'Lower veil',
        }
      case 15:
        return {
          value: hz,
          unit: 'Hz',
          detail:
            Math.round(j.speed) +
            ' m/s · ' +
            (j.fly.moving
              ? j.fly.ratio > 1
                ? 'Approaching'
                : 'Receding'
              : WorldArt.names[j.pair[0]]),
          action: 'Sling',
          clue: j.fly.dragging ? 'Release to launch' : null,
        }
      case 16:
        return {
          value: Math.round(j.scatter * 100).toString(),
          unit: '%',
          detail: hz + ' Hz · Source',
          action: j.scatter >= 0.5 ? 'Gather' : 'Scatter',
        }
      case 17:
        return {
          value: String(j.lag),
          unit: j.lag === 1 ? 'step' : 'steps',
          detail: Math.round(j.rate * 60) + ' notes/min',
          action: 'Spacing',
        }
      case 18:
        return {
          value: String(j.singers.filter((o) => o.level > 0.5).length),
          unit: '/ 4',
          detail: 'Note ' + (m.step + 1) + ' of 16',
          action: j.shadow === 0 ? 'Eclipse' : 'Clear',
        }
      case 19: {
        const layer = j.city.layers[j.city.zone]
        return {
          value: layer.name,
          unit: '',
          detail: Math.round(layer.gain * 100) + '% gain · ' + hz + ' Hz',
          action: 'Entrance',
        }
      }
      case 20: {
        const a = j.home
        if (a.age >= 0)
          return {
            label: 'Your piece',
            value: a.age.toFixed(1),
            unit: '/ 32 s',
            detail: pair,
            clue: m.section === 'City' ? j.city.layers[j.city.zone].name + ' district' : m.section,
            action: 'Stop',
            desc: 'Listen as the music you made finds its way home.',
          }
        return {
          value: hz,
          unit: 'Hz',
          detail: pair,
          action: a.played ? 'Replay' : 'Play',
          clue: a.holding ? 'Release to unfold' : null,
          desc: a.played ? 'One tone remains. Your melody is still here.' : null,
        }
      }
    }
  }
  return { icons, rooms, display }
})()
