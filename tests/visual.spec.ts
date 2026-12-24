import { test, expect } from '@playwright/test'
import { mkdirSync } from 'node:fs'
const output = process.env.SHOTS || 'test-results/frames'
test('visual matrix', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium')
  mkdirSync(output, { recursive: true })
  page.on('pageerror', (e) => {
    throw e
  })
  page.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text())
  })
  await page.goto('/#home')
  await page.evaluate(() => document.fonts.ready)
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
    [320, 700],
    [768, 1024],
    [1024, 768],
    [1280, 800],
  ]) {
    await page.setViewportSize({ width, height })
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme })
      await page.waitForTimeout(510)
      await page.screenshot({ path: output + '/' + width + colorScheme + '.png' })
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      if (width === 1440 || width === 390) {
        for (const id of [
          'projects',
          'about',
          'skills',
          'experience',
          'education',
          'github',
          'contact',
        ]) {
          await page.evaluate((id) => {
            const el = document.getElementById(id)!
            scrollTo(0, el.getBoundingClientRect().top + scrollY - (id === 'projects' ? 0 : 40))
          }, id)
          await page.waitForTimeout(825)
          await page.screenshot({ path: output + '/' + width + colorScheme + id + '.png' })
        }
        await page.evaluate(() => scrollTo(0, 0))
      }
    }
  }
})
