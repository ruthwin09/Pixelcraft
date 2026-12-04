/**
 * Monotonic simulation clock (R15).
 * Uses performance.now() deltas so tab switching cannot freeze or cheat the countdown.
 */

export const SILENCE_DURATION_MS = 15_000
export const TOTAL_RUN_DURATION_MS = 240_000
export const DECISION_WINDOW_MS = 20_000
export const DELAY_THRESHOLD_MS = 8_000
export const TICK_INTERVAL_MS = 250

export function nowMs(startedAt: number, currentNow: number = performance.now()): number {
  if (!Number.isFinite(startedAt) || startedAt < 0) return 0
  return Math.max(0, currentNow - startedAt)
}

export function formatCountdown(remainingMs: number): string {
  const clamped = Math.max(0, Math.ceil(remainingMs / 1000))
  const mins = Math.floor(clamped / 60)
  const secs = clamped % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}
