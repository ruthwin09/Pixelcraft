/**
 * Gentle, non-alarming Web Audio PA chime (two soft sine tones).
 * Never plays during the 15s silence (R3) or when muted.
 * Pure client-side synthesis, zero external audio network requests (R1).
 */
export function playPaChime(muted: boolean): void {
  if (muted || typeof window === 'undefined') return
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioCtx) return

  try {
    const ctx = new AudioCtx()
    const now = ctx.currentTime
    const freqs = [523.25, 659.25] // C5 -> E5 soft ordinary PA chime

    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, now + idx * 0.16)
      gain.gain.setValueAtTime(0.0001, now + idx * 0.16)
      gain.gain.exponentialRampToValueAtTime(0.06, now + idx * 0.16 + 0.03)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.16 + 0.36)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now + idx * 0.16)
      osc.stop(now + idx * 0.16 + 0.38)
    })

    setTimeout(() => {
      ctx.close().catch(() => {})
    }, 900)
  } catch {
    // Ignore autoplay restrictions gracefully; PA text is always visible
  }
}
