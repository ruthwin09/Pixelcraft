import { FIRE_SCENARIO } from '../scenarios/fire'
import { EARTHQUAKE_SCENARIO } from '../scenarios/earthquake'
import { FLOOD_SCENARIO } from '../scenarios/flood'
import type { ScenarioDefinition, TimelineEvent } from '../scenarios/types'
import type { ScenarioId } from './hidden'
import { TOTAL_RUN_DURATION_MS } from './clock'

export function getScenario(id: ScenarioId): ScenarioDefinition {
  if (id === 'earthquake') return EARTHQUAKE_SCENARIO
  if (id === 'flood') return FLOOD_SCENARIO
  return FIRE_SCENARIO
}

export function getDueEvents(
  scenario: ScenarioDefinition,
  elapsedMs: number,
  firedIds: ReadonlySet<string>,
): TimelineEvent[] {
  return scenario.events.filter((ev) => ev.atMs <= elapsedMs && !firedIds.has(ev.id))
}

/**
 * Fixed environment hazard curve (0..1) with small deterministic ripple.
 * Strictly independent of user choices or hidden exposure (satisfies R5 + R9).
 * Rises very gradually in the first minute so it reads as ordinary.
 */
export function computeEnvironmentHazard(elapsedMs: number): number {
  const t = Math.max(0, Math.min(1, elapsedMs / TOTAL_RUN_DURATION_MS))
  // Slow start (t^2.1), rising gradually from 0.08 to 0.92
  const base = 0.08 + 0.84 * Math.pow(t, 2.05)
  const ripple = Math.sin(elapsedMs * 0.0017) * 0.014 + Math.cos(elapsedMs * 0.0009) * 0.01
  return Math.max(0.05, Math.min(0.98, base + ripple))
}

export type HazardBand = 'Low' | 'Moderate' | 'Elevated' | 'High'

export function getHazardBand(level: number): HazardBand {
  if (level < 0.28) return 'Low'
  if (level < 0.54) return 'Moderate'
  if (level < 0.78) return 'Elevated'
  return 'High'
}
