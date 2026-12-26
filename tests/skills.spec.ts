import { expect, test } from '@playwright/test'
import { skills } from '../src/data/skills'

test('technology counts, shortcut evidence and stable dialog focus', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/#skills')
  const section = page.locator('#skills')
  const active = section.locator('.skill-face[aria-hidden=false]')
  const evidence = section.locator('.skill-evidence button')
  await expect(active).toHaveText('PythonPrimary')
  await expect(section.getByRole('button', { name: /^(Pause|Play)$/ })).toHaveCount(0)
  await expect(active.locator('.face-front')).toHaveCSS('backface-visibility', 'hidden')
  await expect(active.locator('.face-front')).toBeVisible()
  await expect(active.locator('.face-back')).toBeHidden()
  const side = section.locator('.skill-face[aria-hidden=true]').first()
  await expect(side.locator('.face-front')).toBeHidden()
  await expect(side.locator('.face-back')).toBeVisible()
  await expect(section.locator('.face-back')).toHaveCount(3)
  await expect(section.locator('.face-back').first()).toBeEmpty()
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
  await expect(active.locator('.face-front')).toBeVisible()
  await expect(active.locator('.face-back')).toBeHidden()
  await expect(section.locator('.skill-evidence')).toBeEmpty()
  for (let i = 0; i < 2; i++) {
    await toggle.click()
    await expect(section.locator('.skills-grid>li')).toHaveCount(9)
    await toggle.click()
    await expect(active).toHaveText('Linux')
  }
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

test('hover holds the front card and arrows delay automatic rotation', async ({ page }) => {
  await page.goto('/#skills')
  const active = page.locator('.skill-face[aria-hidden=false]')
  await active.hover()
  await page.waitForTimeout(3800)
  await expect(active).toHaveText('PythonPrimary')
  await page.mouse.move(1, 1)
  await expect(active).toHaveText('JavaScript', { timeout: 3500 })
  await page.getByLabel('Next skill').click()
  await expect(active).toHaveText('SQL')
  await page.mouse.move(1, 1)
  await page.waitForTimeout(3800)
  await expect(active).toHaveText('SQL')
  await expect(active).toHaveText('PythonPrimary', { timeout: 3500 })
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

test('paired cards stay separate during drag and manual steps survive an immediate grid switch', async ({
  page,
}) => {
  await page.goto('/#skills')
  const section = page.locator('#skills')
  await section.getByRole('button', { name: 'Docker', exact: true }).click()
  const cards = section.locator('.skill-face')
  const box = (await cards.first().boundingBox())!
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x - 125, y, { steps: 6 })
  const centres = () =>
    cards.evaluateAll((nodes) =>
      nodes.map((n) => {
        const r = n.getBoundingClientRect()
        return r.left + r.width / 2
      }),
    )
  await expect.poll(async () => (await centres())[0]).toBeLessThan(x - 60)
  const [docker, linux] = await centres()
  expect(linux - docker).toBeGreaterThan(150)
  await page.mouse.up()
  await expect(cards.last()).toHaveAttribute('aria-hidden', 'false')
  // Interrupt before the next animation frame, independently of machine speed.
  await section.evaluate((root) => {
    root.querySelector<HTMLButtonElement>('[aria-label="Previous skill"]')!.click()
    root.querySelector<HTMLButtonElement>('.section-top button')!.click()
  })
  await section.getByText('Show orbit').click()
  await expect(cards.first()).toHaveAttribute('aria-hidden', 'false')
  await expect(section.locator('.orbit-arrow')).toHaveCount(2)
})

test('narrow evidence and card hints fit without shifting controls', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await page.goto('/#skills')
  const section = page.locator('#skills')
  await expect(section.locator('.orbit-arrow')).toHaveCount(2)
  const top = () =>
    section.locator('.orbit-arrow.prev').evaluate((el) => el.getBoundingClientRect().top + scrollY)
  const initial = await top()
  for (const name of ['AI Agents', 'Docker', 'Python']) {
    await section.getByRole('button', { name, exact: true }).click()
    expect(await top()).toBeCloseTo(initial, 0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
    const active = section.locator('.skill-face[aria-hidden=false]')
    const box = (await active.boundingBox())!
    expect(box.x + box.width / 2).toBeCloseTo(160, 0)
  }
})

test('all skills have loaded logos or coloured glyphs in both themes', async ({ page }) => {
  await page.goto('/#skills')
  await page.getByText('Show all skills').click()
  const marks = page.locator('.skills-grid ul .skill-mark')
  await expect(marks).toHaveCount(skills.flatMap(([, , names]) => names).length)
  const logos = page.locator('.skills-grid img.skill-mark')
  await expect(logos).toHaveCount(21)
  await expect(page.locator('.skills-grid img[src="/skill-icons/html5.svg"]')).toHaveCount(1)
  await expect(page.locator('.skills-grid img.invert-dark')).toHaveCount(2)
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme })
    await logos.evaluateAll((nodes) =>
      Promise.all(nodes.map((node) => (node as HTMLImageElement).decode())),
    )
    for (const name of ['github', 'express'])
      await expect(page.locator('.skills-grid img[src="/skill-icons/' + name + '.svg"]')).toHaveCSS(
        'filter',
        colorScheme === 'dark' ? 'invert(1)' : 'none',
      )
    const glyphs = page.locator('.skills-grid svg.skill-mark')
    await expect(glyphs).toHaveCount(13)
    expect(
      await glyphs.evaluateAll((nodes) =>
        nodes.every((node) => /^#[0-9a-f]{6}$/i.test(node.getAttribute('stroke') ?? '')),
      ),
    ).toBe(true)
  }
})
