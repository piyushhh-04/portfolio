import { expect, test } from '@playwright/test'
import { skills } from '../src/data/skills'

test('technology counts, shortcut evidence and stable dialog focus', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/#skills')
  const section = page.locator('#skills')
  const active = section.locator('.skill-face[aria-hidden=false]')
  const evidence = section.locator('.skill-evidence button')
  await expect(active).toHaveText('PythonPrimary')
  await section.getByRole('button', { name: 'Pause' }).click()
  for (const [name, , list] of skills) {
    await section.getByRole('group', { name: 'Category' }).getByText(name, { exact: true }).click()
    await expect(section.locator('.skill-face')).toHaveCount(list.length)
    await expect(active.locator('strong')).toHaveText(list[0], { ignoreCase: true })
    await section.getByLabel('Previous skill').click()
    await expect(active.locator('strong')).toHaveText(list.at(-1)!, { ignoreCase: true })
  }
  for (const [name, titles] of [
    ['FastAPI', ['CareerSim AI', 'CommitVerse']],
    ['PostgreSQL', ['CommitVerse', 'AI News Aggregator']],
    ['Docker', ['AI News Aggregator', 'CommitVerse']],
    ['AI Agents', ['Multi-Agent Research Assistant', 'AI Calendar Agent']],
    ['Python', ['CommitVerse', 'AI Calendar Agent']],
  ] as const) {
    const shortcut = section.getByRole('button', { name, exact: true })
    await shortcut.click()
    await expect(shortcut).toHaveAttribute('aria-pressed', 'true')
    await expect(active.locator('strong')).toHaveText(name)
    await expect(evidence).toHaveText([...titles])
  }
  await section.getByRole('button', { name: 'Play' }).click()
  await evidence.first().focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('#case-title')).toHaveText('CommitVerse')
  await page.keyboard.press('Escape')
  await expect(evidence.first()).toBeFocused()
  await page.waitForTimeout(4000)
  await expect(active).toHaveText('PythonPrimary')
})

test('keyboard, paired cards, rapid grid switches and reduced motion', async ({
  page,
  browserName,
}) => {
  await page.goto('/#skills')
  const section = page.locator('#skills')
  const toggle = section.locator('.section-top button')
  const active = section.locator('.skill-face[aria-hidden=false]')
  await toggle.focus()
  for (let i = 0; i < 4; i++)
    await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab')
  await expect(section.getByRole('button', { name: 'Docker', exact: true })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(active).toHaveText('DockerLearning')
  await expect(section.locator('.skill-face')).toHaveCount(2)
  await section.getByLabel('Next skill').click()
  await expect(active).toHaveText('Linux')
  await expect(section.locator('.skill-evidence')).toBeEmpty()
  for (let i = 0; i < 2; i++) {
    await toggle.click()
    await expect(section.locator('.skills-grid>li')).toHaveCount(9)
    await toggle.click()
    await expect(active).toHaveText('Linux')
  }
  await section.getByRole('button', { name: 'Play' }).click()
  await page.mouse.move(1, 1)
  await expect(active).toHaveText('DockerLearning', { timeout: 6000 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(section.locator('.orbit')).toHaveCount(0)
  await expect(section.locator('.skills-grid>li')).toHaveCount(9)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect(active).toHaveText('DockerLearning')
})

test('touch scrolling and horizontal drag over the active technology', async ({
  browser,
  browserName,
}) => {
  test.skip(browserName !== 'chromium')
  const page = await browser.newPage({ hasTouch: true, viewport: { width: 390, height: 844 } })
  await page.goto('/#skills')
  await page
    .getByLabel('Category', { exact: true })
    .filter({ visible: true })
    .selectOption({ label: 'Environment' })
  const c = await page.context().newCDPSession(page)
  const stage = page.locator('.orbit')
  await stage.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
  async function swipe(dx: number, dy: number) {
    const rect = (await stage.boundingBox())!
    for (let i = 0; i <= 10; i++)
      await c.send('Input.dispatchTouchEvent', {
        type: i ? 'touchMove' : 'touchStart',
        touchPoints: [{ x: 195 + (dx * i) / 10, y: rect.y + rect.height / 2 + (dy * i) / 10 }],
      })
    await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }
  await swipe(-130, 0)
  await expect(stage.locator('[aria-hidden=false]')).toHaveText('Linux')
  const before = await page.evaluate(() => scrollY)
  await swipe(0, -160)
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(before + 60)
  await page.close()
})

test('hover holds the front card and explicit pause survives pointer exit', async ({ page }) => {
  await page.goto('/#skills')
  const active = page.locator('.skill-face[aria-hidden=false]')
  await active.hover()
  await page.waitForTimeout(3800)
  await expect(active).toHaveText('PythonPrimary')
  await page.getByRole('button', { name: 'Pause' }).click()
  await active.hover()
  await page.mouse.move(1, 1)
  await page.waitForTimeout(3800)
  await expect(active).toHaveText('PythonPrimary')
})

test('landscape category controls and cards fit in both themes', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 })
  await page.goto('/#skills')
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme })
    await page.locator('#skill-category').selectOption({ label: 'AI & LLMs' })
    await expect(page.locator('.skill-face[aria-hidden=false]')).toHaveText('AI AgentsLearning')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(844)
  }
})
