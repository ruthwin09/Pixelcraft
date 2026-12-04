import { useEffect } from 'react'
import { useSimStore } from '../engine/store'

/**
 * Syncs Calm Mode state to <html data-calm="true"> and respects prefers-reduced-motion.
 */
export function useCalm(): { calm: boolean; toggleCalm: (next?: boolean) => void } {
  const calm = useSimStore((s) => s.calm)
  const toggleCalm = useSimStore((s) => s.toggleCalm)

  useEffect(() => {
    if (calm) {
      document.documentElement.setAttribute('data-calm', 'true')
    } else {
      document.documentElement.removeAttribute('data-calm')
    }
  }, [calm])

  return { calm, toggleCalm }
}
