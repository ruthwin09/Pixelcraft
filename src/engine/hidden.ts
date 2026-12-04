export type Phase = 'intro' | 'silence' | 'live' | 'report'

export type ScenarioId = 'fire' | 'earthquake' | 'flood'

export interface LogEntry {
  id: string
  tMs: number
  choice: string | 'no_response'
  delayMs?: number
}

export interface Hidden {
  waitedForOthers: boolean
  firstActionMs: number | null
  exposure: number // never displayed during run
  alerted: string[] // people the user told directly
  usedLift: boolean
  followedFalseAuthority: number // 0..2
  checkedDoor: boolean
  calledEmergency: boolean
  wentBackForItems: boolean
  harisStatus: 'unknown' | 'told' | 'chat_only' | 'ignored'
  reportedMissing: boolean
}

export interface HiddenDelta {
  exposure?: number
  alerted?: string[]
  usedLift?: boolean
  followedFalseAuthority?: number
  checkedDoor?: boolean
  calledEmergency?: boolean
  wentBackForItems?: boolean
  harisStatus?: 'unknown' | 'told' | 'chat_only' | 'ignored'
  reportedMissing?: boolean
}

export function createInitialHidden(): Hidden {
  return {
    waitedForOthers: false,
    firstActionMs: null,
    exposure: 0,
    alerted: [],
    usedLift: false,
    followedFalseAuthority: 0,
    checkedDoor: false,
    calledEmergency: false,
    wentBackForItems: false,
    harisStatus: 'unknown',
    reportedMissing: false,
  }
}

export function applyHiddenDelta(prev: Hidden, delta: HiddenDelta): Hidden {
  const nextAlerted = delta.alerted
    ? Array.from(new Set([...prev.alerted, ...delta.alerted]))
    : prev.alerted

  return {
    waitedForOthers: prev.waitedForOthers,
    firstActionMs: prev.firstActionMs,
    exposure: prev.exposure + (delta.exposure ?? 0),
    alerted: nextAlerted,
    usedLift: prev.usedLift || Boolean(delta.usedLift),
    followedFalseAuthority: Math.min(
      2,
      prev.followedFalseAuthority + (delta.followedFalseAuthority ?? 0),
    ),
    checkedDoor: prev.checkedDoor || Boolean(delta.checkedDoor),
    calledEmergency: prev.calledEmergency || Boolean(delta.calledEmergency),
    wentBackForItems: prev.wentBackForItems || Boolean(delta.wentBackForItems),
    harisStatus: delta.harisStatus ?? prev.harisStatus,
    reportedMissing: prev.reportedMissing || Boolean(delta.reportedMissing),
  }
}
