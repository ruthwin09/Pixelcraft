import { getScenario } from './timeline'
import {
  shuffleOptionsForRun,
  type DecisionDefinition,
} from './decisions'
import type { Hidden, LogEntry, ScenarioId } from './hidden'

export type OutcomeTier = 'A' | 'B' | 'C' | 'D'

export interface TimelineReconstructionRow {
  decisionId: string
  title: string
  tMs: number
  choiceLabel: string
  whatYouSaw: string
  whatWasHappening: string
  whatItCost: string
  delayedCard?: string
}

export interface PersonOutcome {
  id: 'user' | 'priya' | 'meera' | 'dev' | 'haris'
  name: string
  role: string
  status: 'got out early' | 'got out late' | 'was reached later'
  sentence: string
}

export interface Report {
  seed: number
  scenarioId: ScenarioId
  title: string
  outcomeTier: OutcomeTier
  tierLabel: string
  headline: string
  timeToFirstActionMs: number | null
  waitedForOthers: boolean
  totalExposure: number
  alertedCount: number
  followedFalseAuthority: number
  rows: TimelineReconstructionRow[]
  delayedConsequences: string[]
  people: PersonOutcome[]
}

const TIER_META: Record<OutcomeTier, { label: string; headline: string }> = {
  A: {
    label: 'Prepared',
    headline: 'You used your own judgment and helped others do the same.',
  },
  B: {
    label: 'Late but out',
    headline: 'You reached the assembly point, with less margin than you needed.',
  },
  C: {
    label: 'Narrow margin',
    headline: 'You reached outside as the safe window was closing. Others had less margin than you.',
  },
  D: {
    label: 'Missed window',
    headline:
      'In this simulation the safe window closed while you were still inside. Responders reached you later than they might have.',
  },
}

export function computeDelayPenalty(delayMs: number = 0): number {
  if (delayMs <= 0) return 0
  return Math.round(delayMs / 2000)
}

export function resolveOutcomeTier(totalExposure: number, hidden: Hidden): OutcomeTier {
  // R4: waitedForOthers forces tier D regardless of exposure
  if (hidden.waitedForOthers || totalExposure > 110) {
    return 'D'
  }
  if (totalExposure >= 71) {
    return 'C'
  }
  if (totalExposure >= 30) {
    return 'B'
  }
  // Tier A requires exposure < 30, alertedCount >= 2, reportedMissing, and (calledEmergency || checkedDoor)
  const metPreparedCriteria =
    totalExposure < 30 &&
    hidden.alerted.length >= 2 &&
    hidden.reportedMissing &&
    (hidden.calledEmergency || hidden.checkedDoor)

  return metPreparedCriteria ? 'A' : 'B'
}

function buildPeopleOutcomes(
  hidden: Hidden,
  outcomeTier: OutcomeTier,
): PersonOutcome[] {
  const userStatus: PersonOutcome['status'] =
    outcomeTier === 'D'
      ? 'was reached later'
      : outcomeTier === 'A'
        ? 'got out early'
        : 'got out late'

  const userSentence =
    outcomeTier === 'D'
      ? 'In this simulation the safe window closed before you cleared the floor; responders reached you later.'
      : outcomeTier === 'A'
        ? 'You left early without relying on unverified announcements and kept clear of the lift.'
        : 'You reached the plaza outside, though delays along the route reduced your safety margin.'

  const alertedSet = new Set(hidden.alerted)
  const priyaAlerted = alertedSet.has('Priya')
  const meeraAlerted = alertedSet.has('Meera')
  const devAlerted = alertedSet.has('Dev')

  const harisStatusOutcome: PersonOutcome['status'] =
    hidden.harisStatus === 'told'
      ? 'got out early'
      : hidden.reportedMissing
        ? 'got out late'
        : 'was reached later'

  const harisSentence =
    hidden.harisStatus === 'told'
      ? 'You walked over to Room 4B directly, so he left ahead of the corridor haze.'
      : hidden.harisStatus === 'chat_only' && hidden.reportedMissing
        ? 'He had team chat muted, so he missed your message, but telling the warden helped marshals reach Room 4B.'
        : hidden.reportedMissing
          ? 'He stayed on his call with headphones on, and your report to the warden directed marshals straight to Room 4B.'
          : 'Nobody told the warden that Haris might still be inside. He was reached by the marshals later than he might have been.'

  return [
    {
      id: 'user',
      name: 'You',
      role: 'Workstation 4B-2',
      status: userStatus,
      sentence: userSentence,
    },
    {
      id: 'priya',
      name: 'Priya',
      role: 'Desk 4A',
      status: priyaAlerted ? 'got out early' : 'got out late',
      sentence: priyaAlerted
        ? 'Left early after you spoke to her directly at her desk.'
        : 'Waited through the first PA announcement before following the corridor movement.',
    },
    {
      id: 'meera',
      name: 'Meera',
      role: 'Desk 4C',
      status: meeraAlerted ? 'got out early' : 'got out late',
      sentence: meeraAlerted
        ? 'Packed up immediately when you suggested leaving together.'
        : 'Trusted the Facilities announcement at first and left later with smaller margin.',
    },
    {
      id: 'dev',
      name: 'Dev',
      role: 'Senior Analyst',
      status: devAlerted ? 'got out early' : 'got out late',
      sentence: devAlerted
        ? 'Agreed to use the stairs with you instead of waiting at the lift lobby.'
        : 'Lost time at the lift lobby before turning back toward the stairwell.',
    },
    {
      id: 'haris',
      name: 'Haris',
      role: 'Room 4B',
      status: harisStatusOutcome,
      sentence: harisSentence,
    },
  ]
}

/**
 * Pure deterministic report builder (Section 9).
 * Uses only log, hidden, and stored seed.
 */
export function buildReport(
  log: readonly LogEntry[],
  hidden: Hidden,
  seed: number,
  scenarioId: ScenarioId = 'fire',
): Report {
  const scenario = getScenario(scenarioId)
  const decisionById = new Map<string, DecisionDefinition>()
  for (const ev of scenario.events) {
    if (ev.kind === 'decision' && ev.decision) {
      decisionById.set(ev.decision.id, ev.decision)
    }
  }

  let delayExposureSum = 0
  const rows: TimelineReconstructionRow[] = []
  const delayedConsequences: string[] = []

  if (hidden.waitedForOthers) {
    delayedConsequences.push(
      'During the opening fifteen seconds, you waited for someone else to lead. Initiative during silence sets the margin for every step after.',
    )
  }

  for (const entry of log) {
    const def = decisionById.get(entry.id)
    if (!def) continue

    delayExposureSum += computeDelayPenalty(entry.delayMs ?? 0)
    // Deterministic option order preserved via seed even inside reconstruction
    const seededOptions = shuffleOptionsForRun(def.options, seed, def.id)

    if (entry.choice === 'no_response') {
      rows.push({
        decisionId: def.id,
        title: def.title,
        tMs: entry.tMs,
        choiceLabel: 'No response (20 s window closed)',
        whatYouSaw: def.noResponseSummary.whatYouSaw,
        whatWasHappening: def.noResponseSummary.whatWasHappening,
        whatItCost: def.noResponseSummary.whatItCost,
        delayedCard: def.noResponseSummary.delayedCard,
      })
      if (def.noResponseSummary.delayedCard) {
        delayedConsequences.push(def.noResponseSummary.delayedCard)
      }
      continue
    }

    const chosen = seededOptions.find((o) => o.id === entry.choice)
    if (!chosen) continue

    rows.push({
      decisionId: def.id,
      title: def.title,
      tMs: entry.tMs,
      choiceLabel: chosen.label,
      whatYouSaw: chosen.whatYouSaw,
      whatWasHappening: chosen.whatWasHappening,
      whatItCost: chosen.whatItCost,
      delayedCard: chosen.delayedCard,
    })

    if (chosen.delayedCard) {
      delayedConsequences.push(chosen.delayedCard)
    }
  }

  const totalExposure = hidden.exposure + delayExposureSum
  const outcomeTier = resolveOutcomeTier(totalExposure, hidden)
  const meta = TIER_META[outcomeTier]

  return {
    seed,
    scenarioId,
    title: scenario.reportTitle,
    outcomeTier,
    tierLabel: meta.label,
    headline: meta.headline,
    timeToFirstActionMs: hidden.firstActionMs,
    waitedForOthers: hidden.waitedForOthers,
    totalExposure,
    alertedCount: hidden.alerted.length,
    followedFalseAuthority: hidden.followedFalseAuthority,
    rows,
    delayedConsequences,
    people: buildPeopleOutcomes(hidden, outcomeTier),
  }
}
