import { test, expect } from '@playwright/test'
import { mkdirSync } from 'node:fs'
const out = process.env.SHOTS || 'test-results/frames'
test('gallery review, static skills, certificate absence and usable contact routes', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium')
  mkdirSync(out, { recursive: true })
  const problems: string[] = []
  const contributions = '**/api/contributions'
  await page.route(contributions, (route) =>
    route.fulfill({ json: { contributions: [{ date: '2026-07-10', count: 17, level: 4 }] } }),
  )
  page.on('pageerror', (e) => problems.push(e.message))
  page.on('console', (m) => {
    if (['warning', 'error'].includes(m.type()) && !m.text().includes('WebGL'))
      problems.push(m.text())
  })
  page.on('response', (r) => {
    if (r.status() >= 400 || !r.url().startsWith('http://127.0.0.1:4173/')) problems.push(r.url())
  })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/#projects')
  await page.evaluate(() => document.fonts.ready)
  for (const i of [2, 4, 7]) {
    const card = page.locator('article').nth(i)
    await card.evaluate((el) => window.scrollBy(0, el.getBoundingClientRect().y - 90))
    await page.waitForTimeout(1000)
    await page.screenshot({ path: out + '/row' + i + '.png' })
  }
  await page.getByRole('button', { name: 'View CodeQuiz details' }).click()
  await page.waitForTimeout(500)
  await page.screenshot({ path: out + '/case.png' })
  await expect(page.locator('#case-title')).toHaveText('CodeQuiz')
  await expect(page.locator('.story .source')).toHaveText(['Frontend', 'Tutor API · Private'])
  await expect(page.locator('.story .source').last()).toHaveAttribute(
    'href',
    'https://github.com/piyushhh-04/codequiz-ai-server',
  )
  await page.keyboard.press('Escape')
  await page.locator('summary').click()
  await expect(page.locator('details')).toHaveAttribute('open', '')
  await page.getByRole('button', { name: 'Mini AI Agent', exact: true }).click()
  await expect(page.locator('#case-title')).toHaveText('Mini AI Agent')
  await page.keyboard.press('Escape')
  await expect(page.getByText('View certificate')).toHaveCount(0)
  await page.getByRole('button', { name: 'Show all skills' }).click()
  for (const width of [1440, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 800 })
    await page.waitForTimeout(240)
    expect(
      await page.evaluate(() =>
        [...document.querySelectorAll('article,.skills-grid>li,.routes,form,.event')]
          .filter((el) => el.scrollWidth > el.clientWidth + 1)
          .map((el) => el.className),
      ),
    ).toEqual([])
  }
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight))
  await page.waitForTimeout(1000)
  await page.screenshot({ path: out + '/contact.png' })
  expect(
    await page
      .locator('#contact a')
      .evaluateAll((links) => links.map((l) => l.getAttribute('href'))),
  ).toEqual([
    'mailto:piyushrathod8204@gmail.com',
    'tel:+919265704259',
    '/Piyush-Rathod.pdf',
    'https://github.com/piyushhh-04',
    'https://www.linkedin.com/in/piyushrathod-dev/',
    'mailto:piyushrathod8204@gmail.com',
    'https://wa.me/919265704259?s=t',
    'https://www.instagram.com/piyuxhhhhh.____?knvt=OWwxa2thYnRvOXgx',
  ])
  // Keep the system clipboard untouched.
  await page.evaluate(() =>
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (text: string) => {
          document.body.dataset.copied = text
        },
      },
    }),
  )
  await page.getByLabel('Copy email').click()
  expect(await page.locator('body').getAttribute('data-copied')).toBe('piyushrathod8204@gmail.com')
  await page.getByLabel('Back to top').click()
  await expect(page.locator('h1')).toBeFocused()
  await expect(page.locator('.curtains')).toHaveCount(0)
  expect(problems).toEqual([])
})
