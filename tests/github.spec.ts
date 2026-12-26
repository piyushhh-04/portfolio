import { expect, test } from '@playwright/test'

const api = 'https://github-contributions-api.jogruber.de/v4/piyushhh-04?y=last'
const profile = 'https://github.com/piyushhh-04'
const pins = [
  'ai-calendar-agent',
  'CareerSim-Ai',
  'CodeQuiz',
  'CommitVerse',
  'multi-agent',
  'MINI-AI-AGENT',
]
const contributions = Array.from({ length: 371 }, (_, i) => ({
  date: new Date(Date.UTC(2025, 11, 21 + i)).toISOString().slice(0, 10),
  count: [1, 7, 17, 0, 100][i] ?? (i === 370 ? 1 : 0),
  level: [1, 3, 4, 0, 4][i] ?? (i === 370 ? 1 : 0),
}))

test('skyline computes totals, streaks and block geometry and resets after hover', async ({
  page,
}) => {
  await page.route(api, (route) => route.fulfill({ json: { contributions } }))
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/#github')
  await expect(page.locator('#github')).toHaveCount(1)
  await expect(page.locator('#github + #contact')).toHaveCount(1)
  const readout = page.locator('.gh-readout')
  await expect(readout).toHaveText('126 contributions in the last year')
  await expect(page.locator('.gh-stats dd')).toHaveText(['5', '3 days', '100 25 Dec 2025'])
  const fronts = page.locator('.gh-scroll .front')
  await expect(fronts).toHaveCount(contributions.length)
  await expect(fronts.nth(200)).toHaveAttribute('x', '434')
  await expect(fronts.nth(200)).toHaveAttribute('y', '29')
  await expect(fronts.nth(4)).toHaveAttribute('height', '80')
  await fronts.last().hover()
  await expect(readout).toHaveText('1 contribution on 26 Dec 2026')
  await page.mouse.move(0, 0)
  await expect(readout).toHaveText('126 contributions in the last year')
})

test('a delayed response keeps Contact in place', async ({ page }) => {
  let release!: () => void
  const wait = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route(api, async (route) => {
    await wait
    await route.fulfill({ json: { contributions } })
  })
  await page.goto('/#contact')
  await expect(page.getByText('Loading contributions…')).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  const top = () =>
    page.locator('#contact').evaluate((el) => el.getBoundingClientRect().top + scrollY)
  const before = await top()
  release()
  await expect(page.locator('.gh-readout')).toBeVisible()
  expect(await top()).toBeCloseTo(before, 0)
})

test('phone starts at the newest week and allows picking a day by touch', async ({ browser }) => {
  const page = await browser.newPage({ hasTouch: true, viewport: { width: 375, height: 812 } })
  await page.route(api, (route) => route.fulfill({ json: { contributions } }))
  await page.goto('/#github')
  const chart = page.locator('.gh-scroll')
  await expect
    .poll(() =>
      chart.evaluate(
        (el) => el.scrollLeft > 0 && el.scrollLeft + el.clientWidth === el.scrollWidth,
      ),
    )
    .toBe(true)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
  await chart.locator('.front').last().tap()
  await expect(page.locator('.gh-readout')).toHaveText('1 contribution on 26 Dec 2026')
  await page.close()
})

test('blocked contributions leave the profile and six ordered pins accessible', async ({
  page,
}) => {
  await page.route(api, (route) => route.abort())
  await page.goto('/#github')
  await expect(page.getByRole('link', { name: 'See my profile on GitHub' })).toHaveAttribute(
    'href',
    profile,
  )
  await expect(page.locator('.gh-projects strong')).toHaveText(pins)
  expect(
    await page
      .locator('.gh-projects a[target="_blank"]')
      .evaluateAll((links) => links.map((link) => link.getAttribute('href'))),
  ).toEqual(pins.map((name) => profile + '/' + name))
})
