import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { stopSimulationClock, useSimStore } from '../src/engine/store'
import { Portal } from '../src/ui/Portal'

describe('1st/2nd/3rd Person Camera & Live Consequence Mode', () => {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date', 'performance'],
    })
    stopSimulationClock()
    useSimStore.getState().exitRun()
    useSimStore.getState().toggleLiveConsequences(false)
    useSimStore.getState().setCameraPerspective('3rd')
  })

  afterEach(() => {
    stopSimulationClock()
    vi.useRealTimers()
  })

  it('switches 1st, 2nd, and 3rd person live views after silence', () => {
    act(() => {
      useSimStore.getState().startRun('flood', 99)
      vi.advanceTimersByTime(15_000)
    })

    render(<Portal />)

    expect(useSimStore.getState().cameraPerspective).toBe('3rd')
    act(() => {
      fireEvent.click(screen.getByTestId('persp-1st'))
    })
    expect(useSimStore.getState().cameraPerspective).toBe('1st')

    act(() => {
      fireEvent.click(screen.getByTestId('persp-2nd'))
    })
    expect(useSimStore.getState().cameraPerspective).toBe('2nd')
  })

  it('gives immediate consequence text when liveConsequences is enabled', () => {
    act(() => {
      useSimStore.getState().toggleLiveConsequences(true)
      useSimStore.getState().startRun('flood', 99)
      vi.advanceTimersByTime(18_000)
    })

    render(<Portal />)
    act(() => {
      fireEvent.click(screen.getByTestId('decision-option-0'))
    })

    const ack = screen.getByTestId('neutral-ack').textContent ?? ''
    expect(ack.length).toBeGreaterThan(10)
  })

  it('renders left VRM live companion and updates outcome panic state on critical decision', () => {
    act(() => {
      useSimStore.getState().toggleLiveConsequences(true)
      useSimStore.getState().startRun('fire', 777)
      vi.advanceTimersByTime(55_000)
    })

    render(<Portal />)
    expect(screen.getByTestId('vrm-live-companion')).toBeInTheDocument()

    // Choose critical "Take the lift with Dev" option in D2
    const active = useSimStore.getState().activeDecision
    const liftOpt = active?.options.find((o) => o.effect.usedLift)
    expect(liftOpt).toBeDefined()

    act(() => {
      useSimStore.getState().chooseOption(liftOpt!.id)
    })

    const state = useSimStore.getState()
    expect(state.lastOutcome?.severity).toBe('critical')
    expect(state.lastOutcome?.consequenceTag).toBe('used-lift')
    expect(state.floorPanicLevel).toBeGreaterThanOrEqual(0.45)
    expect(screen.getByTestId('vrm-outcome-card')).toHaveTextContent('Wrong Call')
    expect(screen.getByTestId('vrm-live-response')).toHaveTextContent('sprinting back toward stairs')
  })

  it('switches disasters via dropdown and delivers 2 focused binary decisions', () => {
    act(() => {
      useSimStore.getState().switchScenarioLive('earthquake')
    })

    render(<Portal />)
    const select = screen.getByTestId('disaster-select') as HTMLSelectElement
    expect(select.value).toBe('earthquake')

    // D1 opens immediately with strictly 2 contrasting decisions
    expect(screen.getByTestId('decision-card-D1')).toBeInTheDocument()
    expect(useSimStore.getState().activeDecision?.options.length).toBe(2)

    act(() => {
      fireEvent.click(screen.getByTestId('decision-option-1'))
    })
    act(() => {
      vi.advanceTimersByTime(1_500)
    })

    // D2 opens right after 1.2 s with strictly 2 options
    expect(screen.getByTestId('decision-card-D2')).toBeInTheDocument()
    expect(useSimStore.getState().activeDecision?.options.length).toBe(2)

    act(() => {
      fireEvent.click(screen.getByTestId('decision-option-0'))
    })

    expect(screen.getByTestId('quick-run-complete')).toBeInTheDocument()
    expect(useSimStore.getState().quickRunCompleted).toBe(true)

    // Switch dropdown to fire -> immediately resets and opens Fire D1
    act(() => {
      fireEvent.change(select, { target: { value: 'fire' } })
    })
    expect(useSimStore.getState().scenarioId).toBe('fire')
    expect(screen.getByTestId('decision-card-D1')).toBeInTheDocument()
  })
})
