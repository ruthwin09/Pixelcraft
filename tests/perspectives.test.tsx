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
})
