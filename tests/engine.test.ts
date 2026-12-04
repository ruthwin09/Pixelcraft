import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  DECISION_WINDOW_MS,
  SILENCE_DURATION_MS,
  TOTAL_RUN_DURATION_MS,
  formatCountdown,
  nowMs,
} from '../src/engine/clock'
import { getNeutralAcknowledgement, shuffleOptionsForRun } from '../src/engine/decisions'
import { createInitialHidden } from '../src/engine/hidden'
import { buildReport, resolveOutcomeTier } from '../src/engine/report'
import { stopSimulationClock, useSimStore } from '../src/engine/store'
import { computeEnvironmentHazard } from '../src/engine/timeline'

describe('Phase 1: Simulation Engine', () => {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date', 'performance'],
    })
    vi.setSystemTime(new Date('2026-12-04T15:42:00Z'))
    stopSimulationClock()
    useSimStore.getState().exitRun()
  })

  afterEach(() => {
    stopSimulationClock()
    vi.useRealTimers()
  })

  it('uses monotonic clock deltas and formats 04:00 countdown', () => {
    expect(nowMs(1000, 16000)).toBe(15000)
    expect(nowMs(0, 5000)).toBe(5000)
    expect(nowMs(-1, 5000)).toBe(0)
    expect(formatCountdown(TOTAL_RUN_DURATION_MS)).toBe('04:00')
    expect(formatCountdown(15000)).toBe('00:15')
    expect(formatCountdown(0)).toBe('00:00')
  })

  it('keeps silence for exactly 15,000 ms and sets waitedForOthers when no initiative action occurs', () => {
    useSimStore.getState().startRun('fire', 42)
    expect(useSimStore.getState().phase).toBe('silence')
    expect(useSimStore.getState().feed).toHaveLength(0)
    expect(useSimStore.getState().activeDecision).toBeNull()

    vi.advanceTimersByTime(SILENCE_DURATION_MS - 250)
    expect(useSimStore.getState().phase).toBe('silence')
    expect(useSimStore.getState().feed).toHaveLength(0)
    expect(useSimStore.getState().hidden.waitedForOthers).toBe(false)

    vi.advanceTimersByTime(250)
    expect(useSimStore.getState().phase).toBe('live')
    expect(useSimStore.getState().hidden.waitedForOthers).toBe(true)
    expect(useSimStore.getState().hidden.firstActionMs).toBeNull()
    expect(useSimStore.getState().feed.some((m) => m.speaker === 'priya')).toBe(true)
  })

  it('records initiative action during silence and clears waitedForOthers', () => {
    useSimStore.getState().startRun('fire', 42)
    vi.advanceTimersByTime(4000)
    useSimStore.getState().recordInitiative('alarm-pull')

    expect(useSimStore.getState().hidden.firstActionMs).toBeGreaterThanOrEqual(4000)

    vi.advanceTimersByTime(11000)
    expect(useSimStore.getState().phase).toBe('live')
    expect(useSimStore.getState().hidden.waitedForOthers).toBe(false)
  })

  it('expires unanswered decision windows after 20,000 ms to no_response', () => {
    useSimStore.getState().startRun('fire', 99)
    vi.advanceTimersByTime(18_000) // PA-1 + D1 opens
    expect(useSimStore.getState().activeDecision?.definition.id).toBe('D1')

    vi.advanceTimersByTime(DECISION_WINDOW_MS - 250)
    expect(useSimStore.getState().activeDecision?.definition.id).toBe('D1')

    vi.advanceTimersByTime(250)
    expect(useSimStore.getState().activeDecision).toBeNull()
    expect(useSimStore.getState().log).toEqual([
      expect.objectContaining({ id: 'D1', choice: 'no_response' }),
    ])
  })

  it('produces identical neutral acknowledgements independent of option chosen', () => {
    expect(getNeutralAcknowledgement(0)).toBe('Okay.')
    expect(getNeutralAcknowledgement(1)).toBe('Noted.')
    expect(getNeutralAcknowledgement(2)).toBe('Thanks.')
    expect(getNeutralAcknowledgement(3)).toBe('Okay.')

    useSimStore.getState().startRun('fire', 101)
    vi.advanceTimersByTime(18_000)
    const firstOpt = useSimStore.getState().activeDecision!.options[0]
    const hazardBefore = useSimStore.getState().hazardLevel
    useSimStore.getState().chooseOption(firstOpt.id)

    expect(useSimStore.getState().activeDecision).toBeNull()
    expect(useSimStore.getState().hazardLevel).toBe(hazardBefore)
    expect(useSimStore.getState().feed.at(-1)?.text).toBe('Okay.')
  })

  it('keeps environment hazard curve independent of choices', () => {
    expect(computeEnvironmentHazard(0)).toBeCloseTo(0.08, 1)
    expect(computeEnvironmentHazard(45_000)).toBeLessThan(0.25)
    expect(computeEnvironmentHazard(235_000)).toBeGreaterThan(0.8)
  })

  it('deterministically shuffles options and builds deterministic reports for a seed', () => {
    const items = ['a', 'b', 'c', 'd']
    expect(shuffleOptionsForRun(items, 555, 'D1')).toEqual(
      shuffleOptionsForRun(items, 555, 'D1'),
    )

    const log = [
      { id: 'D1', tMs: 20_000, choice: 'd1_tell_neighbours', delayMs: 0 },
      { id: 'D2', tMs: 60_000, choice: 'd2_stairs_together', delayMs: 0 },
      { id: 'D3', tMs: 90_000, choice: 'd3_tell_direct', delayMs: 0 },
      { id: 'D4', tMs: 120_000, choice: 'd4_check_hand', delayMs: 0 },
      { id: 'D5', tMs: 155_000, choice: 'd5_call_emergency', delayMs: 0 },
      { id: 'D6', tMs: 194_000, choice: 'd6_keep_going', delayMs: 0 },
      { id: 'D7', tMs: 229_000, choice: 'd7_report_warden', delayMs: 0 },
    ]
    const hidden = {
      ...createInitialHidden(),
      firstActionMs: 3200,
      alerted: ['Priya', 'Meera', 'Dev', 'Haris'],
      checkedDoor: true,
      calledEmergency: true,
      harisStatus: 'told' as const,
      reportedMissing: true,
    }

    const r1 = buildReport(log, hidden, 777, 'fire')
    const r2 = buildReport(log, hidden, 777, 'fire')
    expect(r1).toEqual(r2)
    expect(r1.outcomeTier).toBe('A')
  })

  it('enforces outcome tier thresholds and waitedForOthers -> Tier D override', () => {
    const base = createInitialHidden()

    // Tier A requires exposure < 30, alerted >= 2, reportedMissing, and (calledEmergency || checkedDoor)
    expect(
      resolveOutcomeTier(10, {
        ...base,
        alerted: ['Priya', 'Meera'],
        reportedMissing: true,
        checkedDoor: true,
      }),
    ).toBe('A')

    // Missing reportedMissing drops A -> B
    expect(
      resolveOutcomeTier(10, {
        ...base,
        alerted: ['Priya', 'Meera'],
        reportedMissing: false,
        checkedDoor: true,
      }),
    ).toBe('B')

    expect(resolveOutcomeTier(30, base)).toBe('B')
    expect(resolveOutcomeTier(70, base)).toBe('B')
    expect(resolveOutcomeTier(71, base)).toBe('C')
    expect(resolveOutcomeTier(110, base)).toBe('C')
    expect(resolveOutcomeTier(111, base)).toBe('D')

    // R4: waitedForOthers forces Tier D even with 0 exposure and all good actions
    expect(
      resolveOutcomeTier(0, {
        ...base,
        waitedForOthers: true,
        alerted: ['Priya', 'Meera', 'Dev', 'Haris'],
        reportedMissing: true,
        calledEmergency: true,
        checkedDoor: true,
      }),
    ).toBe('D')
  })

  it('transitions to report at 240,000 ms and resets cleanly on replay', () => {
    useSimStore.getState().startRun('fire', 333)
    vi.advanceTimersByTime(TOTAL_RUN_DURATION_MS)
    expect(useSimStore.getState().phase).toBe('report')

    useSimStore.getState().replay()
    expect(useSimStore.getState().phase).toBe('silence')
    expect(useSimStore.getState().log).toEqual([])
    expect(useSimStore.getState().hidden.waitedForOthers).toBe(false)
    expect(useSimStore.getState().hidden.firstActionMs).toBeNull()
  })
})
