import { expect, test } from '@playwright/test'

test.describe('The Quiet Floor — E2E Acceptance Suite (Section 15)', () => {
  test('e2e 1, 2, 4, 5, 6: silence, waitedForOthers report, no scroll at 1366x768, Calm Mode, and Replay', async ({
    page,
  }) => {
    const externalRequests: string[] = []
    page.on('request', (req) => {
      const url = req.url()
      if (!url.startsWith('http://127.0.0.1:') && !url.startsWith('data:') && !url.startsWith('blob:')) {
        externalRequests.push(url)
      }
    })

    const startEpoch = new Date('2026-12-04T15:42:00Z').getTime()
    await page.clock.install({ time: startEpoch })
    await page.clock.pauseAt(startEpoch)
    await page.setViewportSize({ width: 1366, height: 768 })
    await page.goto('/')

    // Persistent TRAINING SIMULATION chip + Content Note before start
    await expect(page.getByTestId('training-chip')).toContainText('TRAINING SIMULATION')
    await expect(
      page.getByText('This is a training simulation about decision-making in emergencies.'),
    ).toBeVisible()

    // Dismiss content note -> immediately enters 15 s silence
    await page.getByTestId('continue-sim').click()
    await expect(page.getByTestId('portal-shell')).toBeVisible()

    // (6) No scrollbar at 1366x768 during the run
    const scrollInfo = await page.evaluate(() => ({
      scrollH: document.documentElement.scrollHeight,
      clientH: document.documentElement.clientHeight,
      scrollW: document.documentElement.scrollWidth,
      clientW: document.documentElement.clientWidth,
    }))
    expect(scrollInfo.scrollH).toBeLessThanOrEqual(scrollInfo.clientH)
    expect(scrollInfo.scrollW).toBeLessThanOrEqual(scrollInfo.clientW)

    // (1) First 15 s show no dialogue and no prompts (at 14.5 s still completely silent)
    await page.clock.fastForward(14_250)
    await page.clock.runFor(250)
    await expect(page.getByTestId('chat-feed')).toHaveText('')
    await expect(page.getByTestId('decision-dock')).toHaveText('')

    // (4) Calm Mode removes all CSS animations and sets Canvas frameloop='demand'
    await page.getByTestId('calm-toggle').click()
    await expect(page.locator('html')).toHaveAttribute('data-calm', 'true')
    await expect(page.getByTestId('city-scene-camera2')).toHaveAttribute('data-frameloop', 'demand')
    const animName = await page.evaluate(() => {
      const el = document.querySelector('[data-testid="danger-meter"] span')
      return el ? getComputedStyle(el).animationName : 'none'
    })
    expect(animName).toBe('none')

    // Turn Calm Mode back off to verify normal mode too
    await page.getByTestId('calm-toggle').click()
    await expect(page.getByTestId('city-scene-camera2')).toHaveAttribute('data-frameloop', 'always')

    // Advance past 15 s silence -> Priya speaks at 15 s
    await page.clock.fastForward(500)
    await page.clock.runFor(300)
    await expect(page.getByTestId('chat-feed')).toContainText('Is that a test?')

    // (2) Doing nothing until 04:00 yields waitedForOthers line in the Final Incident Report
    await page.clock.fastForward(225_000)
    await page.clock.runFor(300)
    await expect(page.getByTestId('incident-report')).toBeVisible()
    await expect(page.getByTestId('waited-for-others-line')).toContainText(
      'For fifteen seconds, you waited for someone else to lead.',
    )

    // (5) Replay resets state to silence
    await page.getByTestId('replay-top').click()
    await expect(page.getByTestId('portal-shell')).toBeVisible()
    await expect(page.getByTestId('countdown')).toContainText('04:00')
    await expect(page.getByTestId('chat-feed')).toHaveText('')

    // R1: zero external runtime network requests
    expect(externalRequests).toEqual([])
  })

  test('e2e 3: choosing option A vs B on D1 yields identical visible UI (R5)', async ({ browser }) => {
    const runWithOption = async (optionIdx: number) => {
      const context = await browser.newContext({ viewport: { width: 1366, height: 768 } })
      const page = await context.newPage()
      const startEpoch = new Date('2026-12-04T15:42:00Z').getTime()
      await page.clock.install({ time: startEpoch })
      await page.clock.pauseAt(startEpoch)
      await page.goto('/')
      await page.getByTestId('continue-sim').click()

      await page.clock.fastForward(18_200)
      await page.clock.runFor(300)
      await expect(page.getByTestId('decision-card-D1')).toBeVisible()

      await page.getByTestId(`decision-option-${optionIdx}`).click()
      await expect(page.getByTestId('decision-card-D1')).toHaveCount(0)

      const snapshot = {
        chatText: await page.getByTestId('chat-feed').innerText(),
        countdown: await page.getByTestId('countdown').innerText(),
        dangerMeter: await page.getByTestId('danger-meter').innerText(),
        dockText: await page.getByTestId('decision-dock').innerText(),
      }
      await context.close()
      return snapshot
    }

    const resA = await runWithOption(0)
    const resB = await runWithOption(1)
    expect(resA).toEqual(resB)
  })
})
