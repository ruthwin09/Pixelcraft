import { useEffect, useRef } from 'react'
import { useSimStore } from '../engine/store'

/**
 * Optional speechSynthesis for PA announcements (off by default, Section 11).
 * Completely silent during the 15 s opening silence (R3) and when muted.
 */
export function usePaSpeechAnnouncer(): void {
  const feed = useSimStore((s) => s.feed)
  const phase = useSimStore((s) => s.phase)
  const muted = useSimStore((s) => s.muted)
  const ttsEnabled = useSimStore((s) => s.ttsEnabled)
  const spokenIdsRef = useRef<Set<string>>(new Set())

  useEffect(() => {
    if (phase === 'silence' || phase === 'intro') {
      spokenIdsRef.current.clear()
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
      return
    }
    if (!ttsEnabled || muted || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return
    }

    for (const msg of feed) {
      if (msg.kind === 'pa' && !spokenIdsRef.current.has(msg.id)) {
        spokenIdsRef.current.add(msg.id)
        const utterance = new SpeechSynthesisUtterance(msg.text)
        utterance.rate = 0.96
        utterance.pitch = 1.0
        window.speechSynthesis.speak(utterance)
      }
    }
  }, [feed, phase, muted, ttsEnabled])
}
