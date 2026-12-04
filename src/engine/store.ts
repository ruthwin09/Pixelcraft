import { create } from 'zustand'
import {
  DECISION_WINDOW_MS,
  DELAY_THRESHOLD_MS,
  SILENCE_DURATION_MS,
  TICK_INTERVAL_MS,
  TOTAL_RUN_DURATION_MS,
  nowMs,
} from './clock'
import {
  getNeutralAcknowledgement,
  shuffleOptionsForRun,
  type CharacterId,
  type DecisionDefinition,
  type DecisionOption,
} from './decisions'
import {
  applyHiddenDelta,
  createInitialHidden,
  type Hidden,
  type LogEntry,
  type Phase,
  type ScenarioId,
} from './hidden'
import { computeEnvironmentHazard, getScenario } from './timeline'

export interface FeedMessage {
  id: string
  tMs: number
  kind: 'chat' | 'pa' | 'ambient' | 'ack'
  speaker: CharacterId
  speakerName: string
  speakerRole?: string
  text: string
  isChime?: boolean
}

export interface ActiveDecision {
  definition: DecisionDefinition
  options: DecisionOption[]
  openedAtMs: number
  expiresAtMs: number
}

export interface BestRunSummary {
  tier: string
  timeToFirstActionMs: number | null
  scenarioId: ScenarioId
  runNumber: number
  recordedAtIso: string
}

const CALM_KEY = 'quiet-floor:calm'
const MUTE_KEY = 'quiet-floor:muted'
const BEST_RUN_KEY = 'quiet-floor:best-run'
const RUN_COUNT_KEY = 'quiet-floor:run-count'

function readStoredBool(key: string, fallback: boolean): boolean {
  if (typeof window === 'undefined') return fallback
  try {
    const raw = window.localStorage.getItem(key)
    if (raw === 'true') return true
    if (raw === 'false') return false
  } catch {
    // ignore storage failures
  }
  return fallback
}

function readInitialCalm(): boolean {
  if (typeof window === 'undefined') return false
  const stored = readStoredBool(CALM_KEY, false)
  if (stored) return true
  try {
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  } catch {
    return false
  }
}

function readRunCount(): number {
  if (typeof window === 'undefined') return 1
  try {
    const raw = window.localStorage.getItem(RUN_COUNT_KEY)
    const n = raw ? Number.parseInt(raw, 10) : 0
    return Number.isFinite(n) && n > 0 ? n : 1
  } catch {
    return 1
  }
}

function writeStorage(key: string, value: string): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(key, value)
  } catch {
    // ignore storage failures
  }
}

export type CameraPerspective = '1st' | '2nd' | '3rd'

export type OutcomeSeverity = 'idle' | 'good' | 'caution' | 'critical'

export type ConsequenceTag =
  | 'safe-alert'
  | 'used-lift'
  | 'stayed-put'
  | 'went-back'
  | 'ignored-haris'
  | 'panicked'
  | 'door-checked'
  | 'evacuated'

export interface DecisionOutcomeSnapshot {
  decisionId: string
  optionId: string
  severity: OutcomeSeverity
  headline: string
  detail: string
  consequenceTag: ConsequenceTag
  atMs: number
}

function deriveOutcomeSnapshot(
  def: DecisionDefinition,
  chosen: DecisionOption,
  atMs: number,
): DecisionOutcomeSnapshot {
  const { effect } = chosen
  const exp = effect.exposure ?? 0
  const isCritical =
    Boolean(effect.usedLift) ||
    Boolean(effect.wentBackForItems) ||
    (effect.followedFalseAuthority ?? 0) > 0 ||
    exp >= 16
  const severity: OutcomeSeverity = isCritical ? 'critical' : exp <= 6 ? 'good' : 'caution'

  let consequenceTag: ConsequenceTag = 'evacuated'
  if (effect.usedLift) consequenceTag = 'used-lift'
  else if (effect.wentBackForItems) consequenceTag = 'went-back'
  else if ((effect.followedFalseAuthority ?? 0) > 0) consequenceTag = 'stayed-put'
  else if (effect.harisStatus === 'ignored') consequenceTag = 'ignored-haris'
  else if (effect.checkedDoor) consequenceTag = 'door-checked'
  else if (effect.alerted && effect.alerted.length > 0) consequenceTag = 'safe-alert'
  else if (isCritical) consequenceTag = 'panicked'

  const headline =
    severity === 'good'
      ? 'Protective Action Taken'
      : severity === 'caution'
        ? 'Delayed / Moderate Exposure'
        : 'Wrong Call — Occupant Panic Rising'

  return {
    decisionId: def.id,
    optionId: chosen.id,
    severity,
    headline,
    detail: chosen.whatItCost,
    consequenceTag,
    atMs,
  }
}

function computeFloorPanic(hidden: Hidden, hazardLevel: number): number {
  let panic = Math.max(0, (hazardLevel - 0.12) * 0.42)
  panic += Math.min(0.48, hidden.exposure / 75)
  if (hidden.usedLift) panic += 0.22
  if (hidden.wentBackForItems) panic += 0.16
  panic += hidden.followedFalseAuthority * 0.12
  return Math.max(0, Math.min(1, panic))
}

function scoreOptionRisk(opt: DecisionOption): number {
  let risk = opt.effect.exposure ?? 0
  if (opt.effect.usedLift) risk += 40
  if (opt.effect.followedFalseAuthority) risk += 28
  if (opt.effect.wentBackForItems) risk += 24
  if (opt.effect.alerted && opt.effect.alerted.length > 0) risk -= 8
  if (opt.effect.checkedDoor) risk -= 4
  return risk
}

export function pickTwoDecisionOptions(options: DecisionOption[]): DecisionOption[] {
  if (options.length <= 2) return options
  const sorted = [...options].sort((a, b) => scoreOptionRisk(a) - scoreOptionRisk(b))
  return [sorted[0], sorted[sorted.length - 1]]
}

export interface SimStore {
  phase: Phase
  scenarioId: ScenarioId
  startedAt: number
  timeOffsetMs: number
  elapsedMs: number
  seed: number
  runNumber: number
  calm: boolean
  muted: boolean
  ttsEnabled: boolean
  liveConsequences: boolean
  quickTwoDecisionMode: boolean
  quickRunCompleted: boolean
  nextQuickDecisionAtMs: number | null
  cameraPerspective: CameraPerspective
  hazardLevel: number
  floorPanicLevel: number
  lastOutcome: DecisionOutcomeSnapshot | null
  log: LogEntry[]
  hidden: Hidden
  feed: FeedMessage[]
  activeDecision: ActiveDecision | null
  dismissingDecisionId: string | null
  ackRotation: number
  firedEventIds: string[]
  latestAmbientCaption: string | null
  harisCueVisible: boolean
  lastInitiativeTarget: string | null
  creditsOpen: boolean

  // Actions
  startRun: (scenarioId?: ScenarioId, customSeed?: number, opts?: { quickMode?: boolean }) => void
  switchScenarioLive: (scenarioId: ScenarioId) => void
  openReportNow: () => void
  replay: () => void
  exitRun: () => void
  tick: (currentPerfNow?: number) => void
  recordInitiative: (source: string) => void
  sendUserChat: (message: string) => void
  chooseOption: (optionId: string) => void
  toggleCalm: (next?: boolean) => void
  toggleMute: (next?: boolean) => void
  toggleTts: (next?: boolean) => void
  toggleLiveConsequences: (next?: boolean) => void
  setCameraPerspective: (view: CameraPerspective) => void
  setCreditsOpen: (open: boolean) => void
  saveBestRun: (tier: string) => void
}

let intervalHandle: ReturnType<typeof setInterval> | null = null

export function stopSimulationClock(): void {
  if (intervalHandle !== null) {
    clearInterval(intervalHandle)
    intervalHandle = null
  }
}

function createSeed(): number {
  return Math.floor(Math.random() * 0xffffffff) >>> 0
}

export const useSimStore = create<SimStore>((set, get) => ({
  phase: 'intro',
  scenarioId: 'fire',
  startedAt: -1,
  timeOffsetMs: 0,
  elapsedMs: 0,
  seed: 1337,
  runNumber: readRunCount(),
  calm: readInitialCalm(),
  muted: readStoredBool(MUTE_KEY, false),
  ttsEnabled: false,
  liveConsequences: false,
  quickTwoDecisionMode: false,
  quickRunCompleted: false,
  nextQuickDecisionAtMs: null,
  cameraPerspective: '3rd',
  hazardLevel: 0.08,
  floorPanicLevel: 0,
  lastOutcome: null,
  log: [],
  hidden: createInitialHidden(),
  feed: [],
  activeDecision: null,
  dismissingDecisionId: null,
  ackRotation: 0,
  firedEventIds: [],
  latestAmbientCaption: null,
  harisCueVisible: false,
  lastInitiativeTarget: null,
  creditsOpen: false,

  startRun: (scenarioId, customSeed, opts) => {
    stopSimulationClock()
    const nextScenario = scenarioId ?? get().scenarioId
    const nextSeed = customSeed ?? createSeed()
    const startedAt = performance.now()
    const nextRun = readRunCount()
    writeStorage(RUN_COUNT_KEY, String(nextRun + 1))

    set({
      phase: 'silence',
      scenarioId: nextScenario,
      startedAt,
      timeOffsetMs: 0,
      elapsedMs: 0,
      seed: nextSeed,
      runNumber: nextRun,
      quickTwoDecisionMode: opts?.quickMode ?? false,
      quickRunCompleted: false,
      nextQuickDecisionAtMs: null,
      hazardLevel: computeEnvironmentHazard(0),
      floorPanicLevel: 0,
      lastOutcome: null,
      log: [],
      hidden: createInitialHidden(),
      feed: [],
      activeDecision: null,
      dismissingDecisionId: null,
      ackRotation: 0,
      firedEventIds: [],
      latestAmbientCaption: null,
      harisCueVisible: false,
      lastInitiativeTarget: null,
    })

    intervalHandle = setInterval(() => {
      useSimStore.getState().tick()
    }, TICK_INTERVAL_MS)
  },

  switchScenarioLive: (scenarioId) => {
    stopSimulationClock()
    const nextSeed = createSeed()
    const startedAt = performance.now()
    const nextRun = readRunCount()
    writeStorage(RUN_COUNT_KEY, String(nextRun + 1))

    set({
      phase: 'live',
      scenarioId,
      startedAt,
      timeOffsetMs: 18_200,
      elapsedMs: 18_200,
      seed: nextSeed,
      runNumber: nextRun,
      liveConsequences: true,
      quickTwoDecisionMode: true,
      quickRunCompleted: false,
      nextQuickDecisionAtMs: null,
      hazardLevel: 0.34,
      floorPanicLevel: 0.14,
      lastOutcome: null,
      log: [],
      hidden: createInitialHidden(),
      feed: [],
      activeDecision: null,
      dismissingDecisionId: null,
      ackRotation: 0,
      firedEventIds: [],
      latestAmbientCaption: null,
      harisCueVisible: false,
      lastInitiativeTarget: null,
    })

    // Populate D1 & initial PA/chat immediately
    useSimStore.getState().tick(startedAt)

    intervalHandle = setInterval(() => {
      useSimStore.getState().tick()
    }, TICK_INTERVAL_MS)
  },

  openReportNow: () => {
    stopSimulationClock()
    set({ phase: 'report', activeDecision: null })
  },

  replay: () => {
    const { scenarioId, quickTwoDecisionMode } = get()
    get().startRun(scenarioId, undefined, { quickMode: quickTwoDecisionMode })
  },

  exitRun: () => {
    stopSimulationClock()
    set({
      phase: 'intro',
      startedAt: -1,
      timeOffsetMs: 0,
      elapsedMs: 0,
      quickTwoDecisionMode: false,
      quickRunCompleted: false,
      nextQuickDecisionAtMs: null,
      hazardLevel: 0.08,
      floorPanicLevel: 0,
      lastOutcome: null,
      log: [],
      hidden: createInitialHidden(),
      feed: [],
      activeDecision: null,
      dismissingDecisionId: null,
      firedEventIds: [],
      latestAmbientCaption: null,
      harisCueVisible: false,
      lastInitiativeTarget: null,
    })
  },

  tick: (currentPerfNow) => {
    const state = get()
    if (state.phase !== 'silence' && state.phase !== 'live') {
      return
    }

    const elapsed = state.timeOffsetMs + nowMs(state.startedAt, currentPerfNow ?? performance.now())
    const baseHazard = computeEnvironmentHazard(elapsed)
    const hazard = state.quickTwoDecisionMode
      ? Math.max(baseHazard, Math.min(0.88, 0.34 + state.log.length * 0.22 + (state.lastOutcome?.severity === 'critical' ? 0.22 : 0)))
      : baseHazard

    let nextPhase: Phase = state.phase
    let nextHidden = state.hidden
    let nextLog = state.log
    let nextActive = state.activeDecision
    const nextFeed = [...state.feed]
    const firedSet = new Set(state.firedEventIds)
    let nextCaption = state.latestAmbientCaption
    let nextHarisCue = state.harisCueVisible
    let nextOutcome = state.lastOutcome
    let nextQuickAt = state.nextQuickDecisionAtMs
    let nextQuickDone = state.quickRunCompleted

    // Leaving silence at exactly 15,000 ms (R3, R4)
    if (state.phase === 'silence' && elapsed >= SILENCE_DURATION_MS) {
      nextPhase = 'live'
      if (nextHidden.firstActionMs === null) {
        nextHidden = { ...nextHidden, waitedForOthers: true }
      }
    }

    // Expire active decision if 20,000 ms response window elapsed -> log no_response
    if (nextActive && elapsed >= nextActive.expiresAtMs) {
      const def = nextActive.definition
      nextLog = [
        ...nextLog,
        {
          id: def.id,
          tMs: elapsed,
          choice: 'no_response',
          delayMs: DECISION_WINDOW_MS - DELAY_THRESHOLD_MS,
        },
      ]
      nextHidden = applyHiddenDelta(nextHidden, def.noResponseEffect)
      nextOutcome = {
        decisionId: def.id,
        optionId: 'no_response',
        severity: 'critical',
        headline: 'Hesitation — No Response Logged',
        detail: def.noResponseSummary.whatItCost,
        consequenceTag: 'panicked',
        atMs: elapsed,
      }
      nextActive = null
    }

    // Fire due timeline events once silence ends (>= 15,000 ms)
    if (elapsed >= SILENCE_DURATION_MS) {
      const scenario = getScenario(state.scenarioId)
      const shouldFireQuickD2 =
        state.quickTwoDecisionMode && !nextQuickDone && nextQuickAt !== null && elapsed >= nextQuickAt

      for (const ev of scenario.events) {
        const isQuickD2Event =
          shouldFireQuickD2 &&
          (ev.decision?.id === 'D2' || (ev.kind === 'chat' && ev.speaker === 'dev'))
        if ((ev.atMs <= elapsed || isQuickD2Event) && !firedSet.has(ev.id)) {
          if (state.quickTwoDecisionMode && ev.kind === 'decision' && ev.decision) {
            if (ev.decision.id !== 'D1' && ev.decision.id !== 'D2') continue
            if (nextQuickDone) continue
          }
          firedSet.add(ev.id)
          if (ev.kind === 'chat' || ev.kind === 'pa') {
            nextFeed.push({
              id: ev.id,
              tMs: ev.atMs,
              kind: ev.kind,
              speaker: ev.speaker ?? 'system',
              speakerName: ev.speakerName ?? 'System',
              speakerRole: ev.speakerRole,
              text: ev.text ?? '',
              isChime: ev.isChime,
            })
          } else if (ev.kind === 'ambient') {
            if (ev.caption) {
              nextCaption = ev.caption
            }
            if (ev.speaker === 'haris') {
              nextHarisCue = true
            }
          } else if (ev.kind === 'decision' && ev.decision) {
            if (nextActive) {
              nextLog = [
                ...nextLog,
                {
                  id: nextActive.definition.id,
                  tMs: elapsed,
                  choice: 'no_response',
                  delayMs: DECISION_WINDOW_MS - DELAY_THRESHOLD_MS,
                },
              ]
              nextHidden = applyHiddenDelta(nextHidden, nextActive.definition.noResponseEffect)
            }
            const shuffled = shuffleOptionsForRun(ev.decision.options, state.seed, ev.decision.id)
            const opts = state.quickTwoDecisionMode ? pickTwoDecisionOptions(shuffled) : shuffled
            const openAt = isQuickD2Event ? elapsed : ev.atMs
            if (isQuickD2Event) {
              nextQuickAt = null
            }
            nextActive = {
              definition: ev.decision,
              options: opts,
              openedAtMs: openAt,
              expiresAtMs: openAt + DECISION_WINDOW_MS,
            }
          }
        }
      }
    }

    // Close run at 04:00 (240,000 ms)
    if (elapsed >= TOTAL_RUN_DURATION_MS) {
      if (nextActive) {
        nextLog = [
          ...nextLog,
          {
            id: nextActive.definition.id,
            tMs: TOTAL_RUN_DURATION_MS,
            choice: 'no_response',
            delayMs: Math.max(0, TOTAL_RUN_DURATION_MS - nextActive.openedAtMs - DELAY_THRESHOLD_MS),
          },
        ]
        nextHidden = applyHiddenDelta(nextHidden, nextActive.definition.noResponseEffect)
        nextActive = null
      }
      nextPhase = 'report'
      stopSimulationClock()
    }

    set({
      phase: nextPhase,
      elapsedMs: Math.min(elapsed, TOTAL_RUN_DURATION_MS),
      hazardLevel: hazard,
      floorPanicLevel: computeFloorPanic(nextHidden, hazard),
      lastOutcome: nextOutcome,
      nextQuickDecisionAtMs: nextQuickAt,
      quickRunCompleted: nextQuickDone,
      hidden: nextHidden,
      log: nextLog,
      feed: nextFeed,
      activeDecision: nextActive,
      firedEventIds: Array.from(firedSet),
      latestAmbientCaption: nextCaption,
      harisCueVisible: nextHarisCue,
    })
  },

  recordInitiative: (source) => {
    const state = get()
    if (state.phase !== 'silence' && state.phase !== 'live') return
    const elapsed = nowMs(state.startedAt)
    const nextHidden: Hidden = {
      ...state.hidden,
      firstActionMs: state.hidden.firstActionMs === null ? elapsed : state.hidden.firstActionMs,
    }
    set({
      hidden: nextHidden,
      lastInitiativeTarget: source,
    })
  },

  sendUserChat: (message) => {
    const trimmed = message.trim()
    if (!trimmed) return
    const state = get()
    if (state.phase !== 'silence' && state.phase !== 'live') return

    const elapsed = nowMs(state.startedAt)
    const nextHidden: Hidden = {
      ...state.hidden,
      firstActionMs: state.hidden.firstActionMs === null ? elapsed : state.hidden.firstActionMs,
    }

    // During the 15s silence (R3), no chat dialogue or system acknowledgement appears.
    if (state.phase === 'silence') {
      set({ hidden: nextHidden, lastInitiativeTarget: 'chat' })
      return
    }

    const ackText = getNeutralAcknowledgement(state.ackRotation)
    set({
      hidden: nextHidden,
      lastInitiativeTarget: 'chat',
      ackRotation: state.ackRotation + 1,
      feed: [
        ...state.feed,
        {
          id: `user-chat-${elapsed}-${state.feed.length}`,
          tMs: elapsed,
          kind: 'chat',
          speaker: 'system',
          speakerName: 'You',
          text: trimmed,
        },
        {
          id: `ack-chat-${elapsed}-${state.feed.length}`,
          tMs: elapsed,
          kind: 'ack',
          speaker: 'system',
          speakerName: 'SafeSpace',
          text: ackText,
        },
      ],
    })
  },

  chooseOption: (optionId) => {
    const state = get()
    if (!state.activeDecision) return
    const { definition, options, openedAtMs } = state.activeDecision
    const chosen = options.find((o) => o.id === optionId)
    if (!chosen) return

    const elapsed = state.timeOffsetMs + nowMs(state.startedAt)
    const responseMs = Math.max(0, elapsed - openedAtMs)
    const delayMs = Math.max(0, responseMs - DELAY_THRESHOLD_MS)

    const nextLog: LogEntry[] = [
      ...state.log,
      {
        id: definition.id,
        tMs: elapsed,
        choice: chosen.id,
        delayMs,
      },
    ]

    const nextHidden = applyHiddenDelta(state.hidden, chosen.effect)
    const outcome = deriveOutcomeSnapshot(definition, chosen, elapsed)
    const nextHazard = state.quickTwoDecisionMode
      ? Math.min(0.92, Math.max(state.hazardLevel, 0.34 + nextLog.length * 0.22 + (outcome.severity === 'critical' ? 0.24 : 0)))
      : state.hazardLevel
    const nextQuickAt =
      state.quickTwoDecisionMode && definition.id === 'D1' ? elapsed + 1200 : null
    const nextQuickDone =
      state.quickTwoDecisionMode && definition.id === 'D2' ? true : state.quickRunCompleted
    const ackText = state.liveConsequences
      ? chosen.whatItCost
      : getNeutralAcknowledgement(state.ackRotation)

    // R5: Identical neutral acknowledgement in default Training Mode; optional live consequence feedback when enabled
    set({
      log: nextLog,
      hidden: nextHidden,
      hazardLevel: nextHazard,
      floorPanicLevel: computeFloorPanic(nextHidden, nextHazard),
      lastOutcome: outcome,
      nextQuickDecisionAtMs: nextQuickAt,
      quickRunCompleted: nextQuickDone,
      activeDecision: null,
      dismissingDecisionId: definition.id,
      ackRotation: state.ackRotation + 1,
      feed: [
        ...state.feed,
        {
          id: `ack-${definition.id}`,
          tMs: elapsed,
          kind: 'ack',
          speaker: 'system',
          speakerName: state.liveConsequences ? 'Consequence' : 'SafeSpace',
          text: ackText,
        },
      ],
    })
  },

  toggleCalm: (next) => {
    const resolved = next ?? !get().calm
    writeStorage(CALM_KEY, String(resolved))
    if (typeof document !== 'undefined') {
      if (resolved) {
        document.documentElement.setAttribute('data-calm', 'true')
      } else {
        document.documentElement.removeAttribute('data-calm')
      }
    }
    set({ calm: resolved })
  },

  toggleMute: (next) => {
    const resolved = next ?? !get().muted
    writeStorage(MUTE_KEY, String(resolved))
    set({ muted: resolved })
  },

  toggleTts: (next) => {
    set({ ttsEnabled: next ?? !get().ttsEnabled })
  },

  toggleLiveConsequences: (next) => {
    set({ liveConsequences: next ?? !get().liveConsequences })
  },

  setCameraPerspective: (view) => {
    set({ cameraPerspective: view })
  },

  setCreditsOpen: (open) => set({ creditsOpen: open }),

  saveBestRun: (tier) => {
    const { hidden, scenarioId, runNumber } = get()
    const summary: BestRunSummary = {
      tier,
      timeToFirstActionMs: hidden.firstActionMs,
      scenarioId,
      runNumber,
      recordedAtIso: new Date().toISOString(),
    }
    writeStorage(BEST_RUN_KEY, JSON.stringify(summary))
  },
}))
