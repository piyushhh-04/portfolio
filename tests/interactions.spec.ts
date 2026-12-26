import { test, expect } from '@playwright/test'

const evidence = 'review/interaction-updates/'
for (const theme of ['light', 'dark'] as const) {
  test('Explore rotates its halo and brightens on hover and focus in ' + theme, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme })
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/#home')
    const link = page.getByRole('link', { name: 'Explore projects' })
    const aura = link.locator('.halo-aura')
    const gradients = () =>
      link.evaluate((el) => [
        getComputedStyle(el, '::before').backgroundImage,
        getComputedStyle(el.querySelector('.halo-aura')!).backgroundImage,
        getComputedStyle(el.querySelector('.halo-orb')!, '::before').backgroundImage,
      ])
    await expect(link).toHaveCSS('height', '64px')
    await expect(aura).toHaveCSS('opacity', '0.36')
    await expect(aura).toHaveCSS('animation-duration', '7s')
    const initial = await gradients()
    await expect.poll(async () => (await gradients()).every((g, i) => g !== initial[i])).toBe(true)
    await link.screenshot({ path: evidence + theme + '-rest.png' })
    await link.hover()
    await expect(aura).toHaveCSS('opacity', '0.82')
    await link.screenshot({ path: evidence + theme + '-hover.png' })
    await page.mouse.move(1, 1)
    await expect(aura).toHaveCSS('opacity', '0.36')
    await link.screenshot({ path: evidence + theme + '-release.png' })
    await page.keyboard.press('Tab')
    await link.focus()
    await expect(aura).toHaveCSS('opacity', '0.82')
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/#projects$/)
    await expect(page.locator('#selected')).toBeFocused()
    await expect(aura).toHaveCSS('animation-play-state', 'paused')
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

test('portrait greeting follows intro release once per tab', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('#site')).toHaveJSProperty('inert', true)
  await expect(page.locator('.welcome')).toHaveCount(0)
  await page.keyboard.press('Escape')
  const cloud = page.locator('.brand .header-portrait .welcome')
  await expect(cloud).toHaveText('Welcome 😊')
  await page.waitForTimeout(450)
  await page.screenshot({ path: evidence + 'welcome.png' })
  await expect(cloud).toHaveCount(0)
  await page.reload()
  await page.keyboard.press('Escape')
  await page.waitForTimeout(650)
  await expect(cloud).toHaveCount(0)
})
test('contact arrival waits until home and menu cancels welcome', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#contact')
  await page.waitForTimeout(500)
  await expect(page.locator('.welcome')).toHaveCount(0)
  await page.locator('.brand').click()
  await expect(page.locator('.welcome-cloud')).toBeVisible()
  await page.getByLabel('Open menu').click()
  await expect(page.locator('.welcome')).toHaveCount(0)
})

for (const width of [1440, 390, 375, 320])
  for (const colorScheme of ['light', 'dark'] as const) {
    test('integrated layout ' + width + ' ' + colorScheme, async ({ browser }) => {
      const page = await browser.newPage({
        viewport: { width, height: width === 1440 ? 900 : 844 },
        hasTouch: width < 500,
        colorScheme,
        reducedMotion: 'reduce',
      })
      await page.goto('/#home')
      await expect(page.locator('.welcome-cloud')).toBeVisible()
      await page.screenshot({ path: evidence + width + '-' + colorScheme + '-home.png' })
      const explore = page.getByRole('link', { name: 'Explore projects' })
      await expect(explore.locator('.halo-aura')).toHaveCSS('animation-name', 'none')
      await expect(explore).toBeInViewport({ ratio: 1 })
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      if (width < 500) await explore.tap()
      else await explore.click()
      await expect(page).toHaveURL(/#projects$/)
      await page.goto('/#contact')
      const row = page.locator('.social-row')
      await row.scrollIntoViewIfNeeded()
      await expect(row.locator('a')).toHaveCount(5)
      if (width < 500) await expect(row.locator('.social-label:visible')).toHaveCount(6)
      else await row.getByLabel('WhatsApp').hover()
      await page.waitForTimeout(200)
      await page.screenshot({ path: evidence + width + '-' + colorScheme + '-contact.png' })
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      expect(
        await page.locator('.venom').evaluateAll((els) => els.map((el) => el.getAttribute('href'))),
      ).toEqual(['/Piyush-Rathod.pdf', '/Piyush-Rathod.pdf'])
      await page.close()
    })
  }
