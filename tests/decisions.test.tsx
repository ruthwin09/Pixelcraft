import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { stopSimulationClock, useSimStore } from '../src/engine/store'
import { FIRE_SCENARIO } from '../src/scenarios/fire'
import { Portal } from '../src/ui/Portal'

describe('Phase 4: Dialogue copy and all 7 decisions (D1..D7)', () => {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date', 'performance'],
    })
    stopSimulationClock()
    useSimStore.getState().exitRun()
  })

  afterEach(() => {
    stopSimulationClock()
    vi.useRealTimers()
  })

  it('ships exact verbatim PA-1, Dev, Haris, and PA-2 dialogue in fire.ts', () => {
    const texts = FIRE_SCENARIO.events.map((e) => e.text || e.caption || '').join('\n')
    expect(texts).toContain('Good afternoon, everyone. The alarm tone you may hear on floors three to five is part of a scheduled systems test.')
    expect(texts).toContain("Don't take the stairs, they bottleneck and people get stuck.")
    expect(texts).toContain('Haris is on a call.')
    expect(texts).toContain('An update from the Facilities Desk. The systems test has concluded successfully.')
  })

  it('opens all seven decisions D1..D7 at their scheduled times and neutral-acknowledges each choice', () => {
    act(() => {
      useSimStore.getState().startRun('fire', 2026)
    })
    render(<Portal />)

    const times = [18_000, 55_000, 85_000, 115_000, 150_000, 190_000, 225_000]
    let prev = 0
    times.forEach((t, idx) => {
      act(() => {
        vi.advanceTimersByTime(t - prev)
      })
      prev = t
      expect(screen.getByTestId(`decision-card-D${idx + 1}`)).toBeInTheDocument()
      act(() => {
        fireEvent.click(screen.getByTestId('decision-option-0'))
      })
      expect(useSimStore.getState().log.length).toBe(idx + 1)
    })

    const acks = screen.getAllByTestId('neutral-ack').map((n) => n.textContent)
    expect(acks).toEqual(['Okay.', 'Noted.', 'Thanks.', 'Okay.', 'Noted.', 'Thanks.', 'Okay.'])
  })
})
