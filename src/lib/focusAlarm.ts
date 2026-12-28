let audioContext: AudioContext | null = null

function getAudioContext() {
  if (!window.AudioContext) throw new Error('Audio tidak didukung browser ini.')
  if (!audioContext || audioContext.state === 'closed') audioContext = new window.AudioContext()
  return audioContext
}

export async function prepareFocusAlarm() {
  const context = getAudioContext()
  if (context.state === 'suspended') await context.resume()
  if (context.state !== 'running') throw new Error('Audio belum dapat diaktifkan.')
}

export async function ringFocusAlarm() {
  const context = getAudioContext()
  if (context.state === 'closed') return false
  if (context.state === 'suspended') await context.resume()
  if (context.state !== 'running') return false

  const now = context.currentTime
  ;[0, 0.5, 1, 1.5].forEach((offset) => {
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    oscillator.type = 'sine'
    oscillator.frequency.value = 960
    gain.gain.setValueAtTime(0.0001, now + offset)
    gain.gain.exponentialRampToValueAtTime(0.35, now + offset + 0.025)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.32)
    oscillator.connect(gain)
    gain.connect(context.destination)
    oscillator.start(now + offset)
    oscillator.stop(now + offset + 0.35)
  })

  return true
}
