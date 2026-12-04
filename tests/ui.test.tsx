import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { stopSimulationClock, useSimStore } from '../src/engine/store'
import { Portal } from '../src/ui/Portal'

describe('Phase 2 UI & R5 Neutral Acknowledgement DOM test', () => {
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

  it('renders Portal with TRAINING SIMULATION label and unlabeled hotspots during silence', () => {
    act(() => {
      useSimStore.getState().startRun('fire', 42)
    })
    const { container } = render(<Portal />)

    expect(screen.getByTestId('training-chip')).toHaveTextContent('TRAINING SIMULATION')
    expect(screen.getByTestId('countdown')).toHaveTextContent('04:00')
    expect(screen.getByTestId('danger-meter')).toHaveTextContent('Hazard level (environment)')
    // No visible text elements inside SVG during silence
    const svgTexts = container.querySelectorAll('svg text')
    expect(svgTexts.length).toBe(0)
  })

  it('produces identical visible DOM after choosing option A vs option B on D1 (R5)', () => {
    const runAndCapture = (optionIndex: number) => {
      act(() => {
        useSimStore.getState().startRun('fire', 777)
      })
      const view = render(<Portal />)
      act(() => {
        vi.advanceTimersByTime(18_000)
      })
      const btn = screen.getByTestId(`decision-option-${optionIndex}`)
      act(() => {
        fireEvent.click(btn)
      })
      const html = view.container.innerHTML
      view.unmount()
      stopSimulationClock()
      return html
    }

    const domAfterA = runAndCapture(0)
    const domAfterB = runAndCapture(1)
    expect(domAfterA).toEqual(domAfterB)
  })
})
