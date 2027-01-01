import { test, expect } from '@playwright/test'
test('skills card and grid screenshots', async ({ browser }, testInfo) => {
  for (const width of [1440, 390]) {
    const height = width === 1440 ? 1260 : 844
    for (const colorScheme of ['dark', 'light'] as const) {
      const page = await browser.newPage({
        viewport: { width, height },
        colorScheme,
        hasTouch: width === 390,
      })
      await page.goto('/#skills')
      await page.evaluate(() => document.fonts.ready)
      const skills = page.locator('#skills')
      const out = testInfo.outputPath('skills', width + '-' + colorScheme)
      for (const state of ['python', 'docker', 'grid']) {
        if (state === 'docker')
          await page.getByRole('button', { name: 'Docker', exact: true }).click()
        if (state === 'grid') await page.getByText('Show all skills').click()
        await page.mouse.move(2, 2)
        await skills.evaluate((el) => scrollBy(0, el.getBoundingClientRect().top - 180))
        await page.waitForTimeout(850)
        await expect(page.locator('body')).toHaveJSProperty('scrollWidth', width)
        if (state === 'grid' || width === 390) {
          const bounds = await skills.boundingBox()
          const y = await skills.evaluate((el) =>
            Math.floor(scrollY + el.getBoundingClientRect().top - 100),
          )
          await page.screenshot({
            fullPage: true,
            clip: { x: 0, y, width, height: Math.round(bounds!.height + 385) },
            path: out + '-' + state + '.png',
          })
        } else await page.screenshot({ path: out + '-' + state + '.png' })
      }
      await page.close()
    }
  }
})
