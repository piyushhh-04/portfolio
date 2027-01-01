import { test, expect } from '@playwright/test'
import { mkdirSync } from 'node:fs'
const out = process.env.SHOTS || 'test-results/frames'
test.beforeEach(async ({ browserName, page }) => {
  test.skip(browserName !== 'chromium')
  mkdirSync(out, { recursive: true })
  page.on('pageerror', (e) => {
    throw e
  })
})
test('curtains, lab timings, keyboard interruption and navigation', async ({ page, context }) => {
  await page.setViewportSize({ width: 1281, height: 800 })
  await page.addInitScript(() => {
    const stats = { lcp: 0, cls: 0, longestEvent: 0, start: 0, finish: 0 }
    Object.assign(window, { stats })
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) stats.lcp = e.startTime
    }).observe({ type: 'largest-contentful-paint', buffered: true })
    new PerformanceObserver((list) => {
      for (const e of list.getEntries())
        if (!Reflect.get(e, 'hadRecentInput')) stats.cls += Reflect.get(e, 'value')
    }).observe({ type: 'layout-shift', buffered: true })
    new PerformanceObserver((list) => {
      for (const e of list.getEntries())
        stats.longestEvent = Math.max(stats.longestEvent, e.duration)
    }).observe({ type: 'event', durationThreshold: 16 } as PerformanceObserverInit)
    new MutationObserver(() => {
      const el = document.querySelector('.curtains')
      if (!stats.start && el) stats.start = performance.now()
      if (stats.start && !el && !stats.finish) stats.finish = performance.now()
    }).observe(document, { childList: true, subtree: true })
  })
  const cdp = await context.newCDPSession(page)
  await cdp.send('Performance.enable')
  await page.goto('/', { waitUntil: 'domcontentloaded' })
  await expect(page.locator('.curtains .pillar span')).toHaveText(['H', 'e', 'y', '!'])
  const pillars = page.locator('.curtains .pillar')
  await expect(pillars.locator('small')).toHaveText(['[ 01 ]', '[ 02 ]', '[ 03 ]', '[ 04 ]'])
  await expect(pillars.first()).toHaveCSS('animation-duration', '1.4s')
  await expect(pillars.first()).toHaveCSS('animation-delay', '2.8s')
  await expect(pillars.last()).toHaveCSS('animation-delay', '3.19s')
  await expect(pillars.last().locator('span')).toHaveCSS('animation-delay', '0.78s')
  for (const t of [320, 2100, 3500, 4590]) {
    await page.waitForFunction(
      (t) => performance.now() - Reflect.get(window, 'stats').start >= t,
      t,
    )
    if (t === 2100)
      expect(
        await page
          .locator('.curtains .pillar')
          .evaluateAll((panels) =>
            Math.max(...panels.map((p) => Math.abs(p.getBoundingClientRect().top))),
          ),
      ).toBeLessThan(28)
    await page.screenshot({ path: out + '/intro' + t + '.png' })
  }
  await expect(page.locator('.curtains')).toHaveCount(0)
  await expect(page.locator('html')).not.toHaveClass(/locked/)
  await page.waitForTimeout(450)
  await page.getByRole('switch').click()
  await page.waitForTimeout(400)
  console.log(
    'Local performance',
    await page.evaluate(() => Reflect.get(window, 'stats')),
    (await cdp.send('Performance.getMetrics')).metrics.filter((m) =>
      ['TaskDuration', 'LayoutCount', 'RecalcStyleCount'].includes(m.name),
    ),
  )
  await page.reload({ waitUntil: 'domcontentloaded' })
  await expect(page.locator('.curtains')).toHaveCount(1)
  await page.keyboard.press('Escape')
  await expect(page.locator('.curtains')).toHaveCount(0)
  await page.keyboard.press('Space')
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(100)
  await page.keyboard.press('End')
  await expect(page.locator('footer')).toBeInViewport()
  await page.keyboard.press('Home')
  await expect(page.locator('h1')).toBeInViewport()
})
test('reversible horizon, anchors and orbit', async ({ page }) => {
  await page.goto('/#home')
  await page.evaluate(() => document.fonts.ready)
  const end = await page.evaluate(
    () => document.querySelector('#projects')!.getBoundingClientRect().top + scrollY,
  )
  for (const p of [0, 25, 50, 75, 95, 100, 75, 50, 25, 0]) {
    await page.evaluate((y) => window.scrollTo(0, y), (end * p) / 100)
    await page.waitForTimeout(200)
    await page.screenshot({ path: out + '/horizon' + p + '.png' })
    await expect(page.locator('.gallery-surface')).toHaveCSS('clip-path', 'none')
    await expect(page.locator('.gallery-surface')).toHaveCSS('transform', 'none')
    const bead = await page.locator('.work-horizon i').boundingBox()
    expect(bead!.x / bead!.width).toBeCloseTo(Math.max(0, Math.min(1, (p / 100 - 0.03) / 0.86)), 2)
    if (p === 0 || p === 100) {
      await expect(page.locator('.identity')).toHaveCSS('opacity', p === 0 ? '1' : '0')
      await expect(page.locator('#projects .section-top')).toHaveCSS('opacity', p === 0 ? '0' : '1')
    }
  }
  await page.mouse.wheel(0, 400)
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(130)
  await page.keyboard.press('Home')
  await page.getByRole('link', { name: 'Explore projects' }).click()
  await expect(page.locator('#selected')).toBeFocused()
  await expect(page).toHaveURL(/#projects$/)
  await page.getByRole('link', { name: 'Skills', exact: true }).click()
  await expect(page.locator('#skills h2')).toBeFocused()
  const card = page.locator('.orbit>li').first()
  await card.hover()
  await page.waitForTimeout(750)
  const before = await card.getAttribute('style')
  await page.waitForTimeout(240)
  expect(await card.getAttribute('style')).toBe(before)
  const area = (await page.locator('.orbit').boundingBox())!
  await page.mouse.move(area.width / 2, area.y + 180)
  await expect(page.locator('.cursor span[data-mode="DRAG"]')).toBeVisible()
  // Temporarily enable hit testing on both layers to check their actual paint order.
  const cursorIsOnTop = await page.locator('.cursor i').evaluate((dot) => {
    const style = document.createElement('style')
    style.textContent = '.cursor i, .orbit > li { pointer-events: auto }'
    document.head.append(style)
    const box = dot.getBoundingClientRect()
    const stack = document.elementsFromPoint(box.left + box.width / 2, box.top + box.height / 2)
    style.remove()
    return stack[0] === dot && stack.some((el) => el.matches('.orbit > li'))
  })
  expect(cursorIsOnTop).toBe(true)
  await page.waitForTimeout(550)
  await page.screenshot({ path: out + '/skills-hover.png' })
  await page.mouse.down()
  await page.mouse.move(area.width * 0.38, area.y + 180, { steps: 12 })
  await page.screenshot({ path: out + '/skills-drag.png' })
  await page.mouse.up()
  await page.waitForTimeout(500)
  expect(await card.getAttribute('style')).not.toBe(before)
  await page.getByRole('button', { name: 'Next skill' }).click()
  await page.getByRole('button', { name: 'Previous skill' }).click()
  await expect(page.locator('.orbit-arrow')).toHaveCount(2)
  await page.getByText('Show all skills').click()
  await expect(page.locator('.skills-grid>li')).toHaveCount(9)
})
test('pointer studies', async ({ page }) => {
  await page.goto('/#home')
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.waitForTimeout(400)
  async function study(selector: string, name: string) {
    const target = page.locator(selector)
    const filename = selector.replace(/[.#]/g, '').replace(' ', '-')
    const box = (await target.boundingBox())!,
      cx = box.x + box.width / 2,
      cy = box.y + box.height / 2
    for (const [i, [x, y]] of [
      [-1, 0],
      [0, -1],
      [1, 0],
      [0, 1],
    ].entries()) {
      await page.mouse.move(cx, cy, { steps: 9 })
      await page.waitForTimeout(150)
      if (name === 'halo-btn' && i === 0) {
        await page.waitForTimeout(420)
        await target.screenshot({ path: out + '/fill.png' })
      }
      await page.mouse.move(
        cx + x * (box.width / 2 + 85),
        Math.max(1, cy + y * (box.height / 2 + 85)),
        { steps: 14 },
      )
      await page.waitForTimeout(100)
      if (name === 'eye') {
        const distance = await page.locator('.eye b').evaluate((el) => {
          const m = new DOMMatrix(getComputedStyle(el).transform)
          return Math.hypot(m.e, m.f)
        })
        expect(distance).toBeLessThanOrEqual(6.01)
      }
      if (name === 'venom') {
        await expect(target.locator('canvas')).toBeVisible()
      }
      await page.screenshot({
        path: out + '/' + filename + i + '.png',
        clip: {
          x: Math.max(0, box.x - 120),
          y: Math.max(0, box.y - 140),
          width: box.width + 240,
          height: box.height + 280,
        },
      })
    }
  }
  await study('.eye', 'eye')
  await study('.halo-btn', 'halo-btn')
  await study('#home .venom', 'venom')
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await page.waitForTimeout(450)
  await study('#contact .venom', 'venom')
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  await expect(page.locator('#contact .venom')).not.toHaveAttribute('data-pulling', '')
  await study('.metal', 'metal')
  await page.locator('#contact .venom').hover()
  const r = (await page.locator('#contact .venom').boundingBox())!
  await page.mouse.move(r.x + r.width + 80, r.y - 60, { steps: 12 })
  await page.screenshot({ path: out + '/diagonal.png' })
  await page.getByLabel('Copy email').hover()
  await expect(page.locator('#contact .venom')).not.toHaveAttribute('data-pulling', '')
})
test('200 percent equivalent reflow', async ({ browser }) => {
  const page = await browser.newPage({
    deviceScaleFactor: 2,
    viewport: { width: 640, height: 400 },
  })
  await page.goto('/#home')
  for (const id of [
    'home',
    'projects',
    'about',
    'skills',
    'experience',
    'education',
    'github',
    'contact',
  ]) {
    await page.locator('#' + id).scrollIntoViewIfNeeded()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(640)
  }
  await page.close()
})

test('contact button pauses both highlights outside the viewport and resumes on return', async ({
  page,
}) => {
  await page.goto('/#skills')
  const button = page.locator('.metal')
  const highlights = () =>
    button.evaluate((el) =>
      [el, el.querySelector('i')!].map(
        (node) => getComputedStyle(node, '::before').animationPlayState,
      ),
    )
  await expect.poll(highlights).toEqual(['paused', 'paused'])
  await button.scrollIntoViewIfNeeded()
  await expect.poll(highlights).toEqual(['running', 'running'])
  await page.locator('#skills h2').scrollIntoViewIfNeeded()
  await expect.poll(highlights).toEqual(['paused', 'paused'])
})
