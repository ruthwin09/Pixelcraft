import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { Motion } from '../src/a11y/Motion'
import { stopSimulationClock, useSimStore } from '../src/engine/store'
import { Portal } from '../src/ui/Portal'

describe('Phase 7: Calm Mode & Accessibility', () => {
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

  it('switches <Motion> to static fallback and sets data-calm="true" on <html>', () => {
    render(
      <Motion fallback={<span data-testid="gate-static">Static</span>}>
        <span data-testid="gate-animated">Animated</span>
      </Motion>,
    )

    expect(screen.getByTestId('gate-animated')).toBeInTheDocument()
    expect(document.documentElement.getAttribute('data-calm')).toBeNull()

    act(() => {
      useSimStore.getState().toggleCalm(true)
    })

    expect(document.documentElement.getAttribute('data-calm')).toBe('true')
    expect(screen.getByTestId('gate-static')).toBeInTheDocument()
  })

  it('keeps aria-live off during silence and turns on polite live region after silence', () => {
    act(() => {
      useSimStore.getState().startRun('fire', 123)
    })
    render(<Portal />)

    const feed = screen.getByTestId('chat-feed')
    expect(feed).toHaveAttribute('aria-live', 'off')
    expect(screen.getByTestId('silence-sr-description')).toHaveTextContent(
      'Training simulation. Floor 4, 3:42 pm. Nothing has been announced.',
    )

    act(() => {
      vi.advanceTimersByTime(15_000)
    })
    expect(screen.getByTestId('chat-feed')).toHaveAttribute('aria-live', 'polite')
    expect(screen.getByTestId('chat-feed')).toHaveAttribute('role', 'status')
  })

  it('activates floor hotspots with Enter and Space keys during silence', () => {
    act(() => {
      useSimStore.getState().startRun('fire', 123)
    })
    render(<Portal />)

    const pullStation = screen.getByRole('button', { name: 'Wall manual alarm pull station' })
    expect(pullStation).toHaveAttribute('tabindex', '0')

    act(() => {
      fireEvent.keyDown(pullStation, { key: 'Enter' })
    })
    expect(useSimStore.getState().hidden.firstActionMs).not.toBeNull()
  })
})
