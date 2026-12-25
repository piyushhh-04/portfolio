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

test('social names follow pointer and keyboard immediately', async ({ page }) => {
  await page.goto('/#contact')
  const row = page.locator('.social-row')
  for (const label of ['GitHub', 'LinkedIn', 'Email', 'WhatsApp', 'Instagram']) {
    const link = row.getByRole('link', { name: label, exact: true })
    await link.hover()
    expect(await row.locator('.social-label:visible').allTextContents()).toEqual([label])
    if (label === 'WhatsApp') await page.screenshot({ path: evidence + 'social-hover.png' })
  }
  await row.getByLabel('Email', { exact: true }).focus()
  await page.keyboard.press('Tab')
  await expect(row.locator('.social-label:visible')).toHaveText('WhatsApp')
  await page.keyboard.press('Escape')
  await expect(row.locator('.social-label:visible')).toHaveCount(0)
})

test('local copy action explains launch state', async ({ page }) => {
  await page.goto('/#contact')
  const button = page.getByRole('button', { name: 'Copy portfolio link' })
  await button.focus()
  await page.keyboard.press('Space')
  await expect(page.getByText('Public link available after launch.')).toBeVisible()
  await button
    .locator('..')
    .locator('..')
    .screenshot({ path: evidence + 'copy-local.png' })
})
