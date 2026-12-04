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

vi.mock('../src/scene3d/DisasterDioramas3D', () => ({
  DisasterDiorama3D: ({ kind }: { kind: string }) => (
    <div data-testid={`mock-diorama-${kind}`} />
  ),
}))

describe('Dynamic Intro Platform Briefing, 3D Dioramas & VRM Stage', () => {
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

  it('computes briefing metrics dynamically from fire, earthquake, and flood scenarios', () => {
    const fire = buildPlatformBriefing('fire')
    const eq = buildPlatformBriefing('earthquake')
    const flood = buildPlatformBriefing('flood')

    expect(fire.silenceSeconds).toBe(15)
    expect(fire.decisionCount).toBe(7)
    expect(fire.paCount).toBe(2)

    expect(eq.silenceSeconds).toBe(15)
    expect(eq.decisionCount).toBe(6)

    expect(flood.silenceSeconds).toBe(15)
    expect(flood.decisionCount).toBe(5)
  })

  it('renders 3D dioramas, syncs VRM pose with tabs, and switches scenarios dynamically', () => {
    render(<Intro />)

    expect(screen.getByTestId('mock-diorama-fire')).toBeInTheDocument()
    expect(screen.getByTestId('mock-diorama-quake')).toBeInTheDocument()
    expect(screen.getByTestId('mock-diorama-flood')).toBeInTheDocument()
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

    act(() => {
      fireEvent.click(screen.getByTestId('start-flood'))
    })
    expect(screen.getByText('5 timed decisions')).toBeInTheDocument()
  })
})
