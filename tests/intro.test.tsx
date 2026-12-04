import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { buildPlatformBriefing } from '../src/engine/introBriefing'
import { stopSimulationClock, useSimStore } from '../src/engine/store'
import { Intro } from '../src/ui/Intro'

vi.mock('../src/scene3d/VrmDemonstrator', () => ({
  VrmBriefingStage: ({ pose }: { pose: string }) => (
    <div data-testid="mock-vrm-stage" data-pose={pose} />
  ),
}))

describe('Dynamic Intro Platform Briefing & VRM Stage', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    stopSimulationClock()
    useSimStore.getState().exitRun()
    useSimStore.getState().toggleCalm(false)
  })

  afterEach(() => {
    stopSimulationClock()
    vi.useRealTimers()
  })

  it('computes briefing metrics dynamically from fire and earthquake scenarios', () => {
    const fire = buildPlatformBriefing('fire')
    const eq = buildPlatformBriefing('earthquake')

    expect(fire.silenceSeconds).toBe(15)
    expect(fire.decisionCount).toBe(7)
    expect(fire.paCount).toBe(2)
    expect(fire.stages.length).toBe(4)

    expect(eq.silenceSeconds).toBe(15)
    expect(eq.decisionCount).toBe(6)
    expect(eq.paCount).toBe(2)
  })

  it('syncs VRM demonstration pose with briefing tabs and switches scenario dynamically', () => {
    render(<Intro />)

    expect(screen.getByTestId('mock-vrm-stage')).toHaveAttribute('data-pose', 'silence')

    act(() => {
      fireEvent.click(screen.getByTestId('briefing-tab-authority'))
    })
    expect(screen.getByTestId('mock-vrm-stage')).toHaveAttribute('data-pose', 'authority')
    expect(screen.getByTestId('briefing-stage-panel')).toHaveTextContent('2 polite announcements')

    act(() => {
      fireEvent.click(screen.getByTestId('start-earthquake'))
    })
    expect(screen.getByText('6 timed decisions')).toBeInTheDocument()
    expect(screen.getByText(/15s silence · 6 decisions · 04:00/)).toBeInTheDocument()
  })
})
