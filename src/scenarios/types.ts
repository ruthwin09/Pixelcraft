import type { CharacterId, DecisionDefinition } from '../engine/decisions'
import type { ScenarioId } from '../engine/hidden'

export type TimelineEventKind = 'chat' | 'pa' | 'ambient' | 'decision'

export interface TimelineEvent {
  id: string
  atMs: number
  kind: TimelineEventKind
  speaker?: CharacterId
  speakerName?: string
  speakerRole?: string
  text?: string
  caption?: string
  decision?: DecisionDefinition
  /** Optional delayed chat reply (e.g. Facilities Desk repeating PA-1) */
  isChime?: boolean
}

export interface ScenarioDefinition {
  id: ScenarioId
  title: string
  subtitle: string
  locationLabel: string
  clockLabel: string
  screenReaderSilenceLine: string
  events: TimelineEvent[]
  reportTitle: string
  authorityNote: string
}
