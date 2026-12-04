import {
  DECISION_WINDOW_MS,
  SILENCE_DURATION_MS,
  TOTAL_RUN_DURATION_MS,
  formatCountdown,
} from './clock'
import { NEUTRAL_ACKNOWLEDGEMENTS } from './decisions'
import type { ScenarioId } from './hidden'
import { getScenario } from './timeline'

export type DemoPose = 'silence' | 'authority' | 'neutral' | 'report'

export interface BriefingStage {
  id: DemoPose
  stepLabel: string
  headline: string
  metricLabel: string
  summary: string
  actors: string[]
}

/**
 * Dynamically derives the opening platform introduction stages from live
 * scenario definitions and engine constants (no hardcoded copy metrics).
 */
export function buildPlatformBriefing(scenarioId: ScenarioId): {
  scenarioTitle: string
  scenarioSubtitle: string
  silenceSeconds: number
  decisionCount: number
  paCount: number
  windowFormatted: string
  decisionWindowSeconds: number
  stages: BriefingStage[]
} {
  const scenario = getScenario(scenarioId)
  const decisions = scenario.events.filter((e) => e.kind === 'decision')
  const paEvents = scenario.events.filter((e) => e.kind === 'pa')
  const uniqueSpeakers = Array.from(
    new Set(
      scenario.events
        .map((e) => e.speakerName)
        .filter((name): name is string => Boolean(name)),
    ),
  )

  const silenceSeconds = Math.round(SILENCE_DURATION_MS / 1000)
  const decisionWindowSeconds = Math.round(DECISION_WINDOW_MS / 1000)
  const windowFormatted = formatCountdown(TOTAL_RUN_DURATION_MS)
  const ackRotationPreview = NEUTRAL_ACKNOWLEDGEMENTS.join(' / ')

  const stages: BriefingStage[] = [
    {
      id: 'silence',
      stepLabel: '01 · Opening Silence',
      headline: `First ${silenceSeconds} seconds test personal initiative`,
      metricLabel: `${silenceSeconds}s unprompted window`,
      summary: `After you dismiss the content note, ${scenario.locationLabel} stays quiet for ${silenceSeconds} seconds with no alerts or instructions. Inspecting an exit, pull station, or channel before anyone speaks sets your early margin.`,
      actors: uniqueSpeakers.slice(0, 2),
    },
    {
      id: 'authority',
      stepLabel: '02 · Calm Misdirection',
      headline: `${paEvents.length} polite announcements contradict floor cues`,
      metricLabel: `${decisions.length} timed decisions`,
      summary: `Across the ${windowFormatted} window, calm institutional messages and confident peers urge routine compliance. Each prompt gives ${decisionWindowSeconds} seconds before logging no response.`,
      actors: uniqueSpeakers,
    },
    {
      id: 'neutral',
      stepLabel: '03 · Zero Live Feedback',
      headline: 'Every choice looks equally ordinary on screen',
      metricLabel: ackRotationPreview,
      summary: `Selecting any option returns a neutral "${ackRotationPreview}" acknowledgement with no colour change, score, or HUD shift. The environment hazard meter tracks building conditions only.`,
      actors: [],
    },
    {
      id: 'report',
      stepLabel: '04 · Incident Report',
      headline: 'Hidden consequences reconstruct every delayed second',
      metricLabel: `${windowFormatted} full run`,
      summary: `When the ${windowFormatted} window closes, your choices, response latency, and colleagues' outcomes are revealed side-by-side in an 8-part factual Incident Report.`,
      actors: uniqueSpeakers,
    },
  ]

  return {
    scenarioTitle: scenario.title,
    scenarioSubtitle: scenario.subtitle,
    silenceSeconds,
    decisionCount: decisions.length,
    paCount: paEvents.length,
    windowFormatted,
    decisionWindowSeconds,
    stages,
  }
}
