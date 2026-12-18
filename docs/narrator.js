import {recordings} from './recordings.js'

// All three narrators were recorded at 0.92. Keep the masters reusable.
export const voiceRate = code => code === 'fr' ? 0.97 / 0.92 : 1

let bundle, player, src, context, source, sequence = 0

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
  if (source) {
    source.onended = null
    source.stop()
    source.disconnect()
    source = null
  }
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
      const clip = data.slice(start,end,'audio/mpeg')
      if (src) URL.revokeObjectURL(src)
      const url = src = URL.createObjectURL(clip)
      // Some media players reject blob URLs. Decode those clips directly
      // before falling back to the device's text-to-speech engine.
      async function decode() {
        if (token !== sequence || src !== url) return
        player.onerror = player.onended = null
        URL.revokeObjectURL(url)
        src = null
        try {
          const AudioEngine = window.AudioContext || window.webkitAudioContext
          if (!AudioEngine) return fail()
          context ??= new AudioEngine()
          if (context.state !== 'running') await context.resume()
          const buffer = await context.decodeAudioData(await clip.arrayBuffer())
          if (token !== sequence) return
          source = context.createBufferSource()
          source.buffer = buffer
          source.playbackRate.value = voiceRate(code)
          source.connect(context.destination)
          source.onended = () => {
            source.disconnect()
            source = null
            next()
          }
          source.start()
        } catch { fail() }
      }
      player.onended = next
      player.onerror = decode
      player.defaultPlaybackRate = voiceRate(code)
      player.src = url
      player.preservesPitch = true
      player.playbackRate = player.defaultPlaybackRate
      player.play().catch(decode)
    }
    next()
  } catch { fail() }
}
