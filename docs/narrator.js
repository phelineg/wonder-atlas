import {recordings} from './recordings.js'

// The offline worker downloads one indexed bundle per language. Only the
// selected language needs to be held in memory while the app is running.
let bundle, player, src, sequence = 0

export function prepareVoice(code) {
  const entry = recordings[code]
  if (!entry || bundle?.code === code) return
  const next = {code}
  bundle = next
  next.ready = fetch(entry.file).then(response => {
    if (!response.ok) throw Error('Voice unavailable')
    return response.blob()
  }).then(data => {
    if (data.size !== entry.bytes) throw Error('Incomplete voice')
    next.data = data
    return data
  }).catch(() => {
    if (bundle === next) bundle = null
    return null
  })
}

export function stopClip() {
  sequence++
  if (player) {
    player.onended = player.onerror = null
    player.pause()
  }
  if (src) URL.revokeObjectURL(src)
  src = null
}

export async function playClip(code, message, fallback) {
  const token = sequence
  const parts = Array.isArray(message) ? message : [message]
  const spans = parts.map(text => recordings[code]?.clips[text])
  if (!window.Audio || spans.some(span => !span)) return fallback()
  function fail() {
    if (token !== sequence) return
    stopClip()
    fallback()
  }
  try {
    prepareVoice(code)
    const data = bundle.data || await bundle.ready
    if (token !== sequence) return
    if (!data) return fail()
    player ??= new Audio()
    function next() {
      if (token !== sequence) return
      if (!spans.length) return stopClip()
      const [start,end] = spans.shift()
      if (src) URL.revokeObjectURL(src)
      src = URL.createObjectURL(data.slice(start,end,'audio/mpeg'))
      player.onended = next
      player.onerror = fail
      player.src = src
      player.play().catch(fail)
    }
    next()
  } catch { fail() }
}
