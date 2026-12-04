import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { stopSimulationClock, useSimStore } from '../src/engine/store'
import { Hud } from '../src/ui/Hud'

describe('Phase 5: Live HUD, silence-phase muted state, and Calm Mode', () => {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date', 'performance'],
    })
    stopSimulationClock()
    useSimStore.getState().exitRun()
    useSimStore.getState().toggleCalm(false)
  })

  afterEach(() => {
    stopSimulationClock()
    vi.useRealTimers()
  })

  it('shows muted HUD during 15s silence and updates countdown cleanly', () => {
    act(() => {
      useSimStore.getState().startRun('fire', 11)
    })
    render(<Hud />)

    const countdown = screen.getByTestId('countdown')
    const meter = screen.getByTestId('danger-meter')
    expect(countdown).toHaveTextContent('04:00')
    expect(countdown.className).toContain('opacity-85')
    expect(meter).toHaveTextContent('Low')
    expect(meter.className).toContain('opacity-85')

    act(() => {
      vi.advanceTimersByTime(15_000)
    })
    expect(screen.getByTestId('countdown')).toHaveTextContent('03:45')
    expect(screen.getByTestId('countdown').className).not.toContain('opacity-85')
  })

  it('removes countdown ring SVG and hazard pulse when Calm Mode is toggled on', () => {
    act(() => {
      useSimStore.getState().startRun('fire', 11)
      vi.advanceTimersByTime(16_000)
    })
    const { container } = render(<Hud />)

    expect(container.querySelectorAll('svg circle').length).toBe(2)
    expect(container.querySelector('.hazard-pulse')).not.toBeNull()

    act(() => {
      fireEvent.click(screen.getByTestId('calm-toggle'))
    })

    expect(document.documentElement.getAttribute('data-calm')).toBe('true')
    expect(container.querySelectorAll('svg circle').length).toBe(0)
    expect(container.querySelector('.hazard-pulse')).toBeNull()
  })
})
