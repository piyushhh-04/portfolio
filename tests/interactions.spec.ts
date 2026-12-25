import { test, expect } from '@playwright/test'

const evidence = 'review/interaction-updates/'
for (const theme of ['light', 'dark'] as const) {
  test('Explore transfers light in ' + theme, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme })
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/#home')
    const link = page.getByRole('link', { name: 'Explore projects' })
    const rim = link.locator('.pill-track')
    await expect(rim).toHaveCSS('opacity', '0')
    await link.screenshot({ path: evidence + theme + '-rest.png' })
    await link.hover()
    await expect(rim).toHaveCSS('opacity', '1')
    await link.screenshot({ path: evidence + theme + '-hover.png' })
    await page.mouse.move(1, 1)
    await expect(rim).toHaveCSS('opacity', '0')
    await link.screenshot({ path: evidence + theme + '-release.png' })
    await page.keyboard.press('Tab')
    await link.focus()
    await expect(rim).toHaveCSS('opacity', '1')
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/#projects$/)
  })
}
