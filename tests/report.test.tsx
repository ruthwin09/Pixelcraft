import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { TOTAL_RUN_DURATION_MS } from '../src/engine/clock'
import { stopSimulationClock, useSimStore } from '../src/engine/store'
import { IncidentReport } from '../src/Report/IncidentReport'

vi.mock('../src/scene3d/CityScene', () => ({
  CityScene: ({ mode }: { mode: string }) => <div data-testid={`mock-city-${mode}`} />,
}))

describe('Phase 6: Final Incident Report', () => {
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

  it('renders all 8 report sections including waitedForOthers poster and Replay reset', () => {
    act(() => {
      useSimStore.getState().startRun('fire', 515)
      vi.advanceTimersByTime(TOTAL_RUN_DURATION_MS)
    })

    render(<IncidentReport />)

    expect(screen.getByTestId('incident-report')).toBeInTheDocument()
    expect(screen.getByTestId('outcome-tier-badge')).toHaveTextContent('Tier D — Missed window')
    expect(screen.getByTestId('waited-for-others-line')).toHaveTextContent(
      'For fifteen seconds, you waited for someone else to lead.',
    )
    expect(screen.getByText('Reconstruction Timeline')).toBeInTheDocument()
    expect(screen.getByText('The People on the Floor')).toBeInTheDocument()
    expect(screen.getByText(/Two voices spoke calmly and were wrong\./)).toBeInTheDocument()
    expect(screen.getByText('A Better Version of This Run')).toBeInTheDocument()
    expect(screen.getByText(/In India, call/i)).toBeInTheDocument()

    act(() => {
      fireEvent.click(screen.getByTestId('replay-button'))
    })

    expect(useSimStore.getState().phase).toBe('silence')
    expect(useSimStore.getState().log).toEqual([])
    expect(useSimStore.getState().hidden.waitedForOthers).toBe(false)
  })
})
