import type { HiddenDelta } from './hidden'

export type CharacterId = 'priya' | 'dev' | 'haris' | 'meera' | 'anil' | 'system'

export interface DecisionOption {
  id: string
  label: string
  effect: HiddenDelta
  whatYouSaw: string
  whatWasHappening: string
  whatItCost: string
  delayedCard?: string
}

export interface DecisionDefinition {
  id: string
  title: string
  prompt: string
  speaker: CharacterId
  options: DecisionOption[]
  noResponseEffect: HiddenDelta
  noResponseSummary: {
    whatYouSaw: string
    whatWasHappening: string
    whatItCost: string
    delayedCard?: string
  }
}

export const NEUTRAL_ACKNOWLEDGEMENTS = ['Okay.', 'Noted.', 'Thanks.'] as const

export function getNeutralAcknowledgement(rotationIndex: number): string {
  return NEUTRAL_ACKNOWLEDGEMENTS[Math.abs(rotationIndex) % NEUTRAL_ACKNOWLEDGEMENTS.length]
}

/**
 * Deterministic PRNG (Mulberry32) so option order and report output are reproducible for a seed.
 */
export function mulberry32(seed: number): () => number {
  let t = seed >>> 0
  return () => {
    t += 0x6d2b79f5
    let r = Math.imul(t ^ (t >>> 15), 1 | t)
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r)
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296
  }
}

function hashString(input: string): number {
  let h = 2166136261
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

export function shuffleOptionsForRun<T>(options: readonly T[], seed: number, decisionId: string): T[] {
  const rng = mulberry32((seed ^ hashString(decisionId)) >>> 0)
  const copy = [...options]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1))
    const tmp = copy[i]
    copy[i] = copy[j]
    copy[j] = tmp
  }
  return copy
}
