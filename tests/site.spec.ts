import { test, expect } from '@playwright/test'
import { AxeBuilder } from '@axe-core/playwright'
import { createHash } from 'node:crypto'
import { projects } from '../src/data/projects'
import { profile } from '../src/data/profile'
import { skills } from '../src/data/skills'
test.beforeEach(async ({ page }) => {
  page.on('pageerror', (error) => {
    throw error
  })
  page.on('console', (msg) => {
    if (msg.type() === 'error') console.log(msg.text())
  })
})
test('deep links, project dialogs, focus, history, real files', async ({ page, request }) => {
  await page.goto('/#projects')
  await expect(page.locator('.curtains')).toHaveCount(0)
  await expect(page.locator('#selected')).toBeInViewport()
  await expect(page.locator('article')).toHaveCount(projects.length)
  for (const [i, p] of projects.entries()) {
    const card = page.locator('article').nth(i)
    await expect(card.locator('.source').first()).toHaveAttribute('href', p.repo)
    if (p.privateApiRepo) {
      await expect(card.getByRole('link', { name: /tutor API.*private/i })).toHaveAttribute(
        'href',
        p.privateApiRepo,
      )
    }
    const button = card.locator('.media button')
    await button.focus()
    await page.keyboard.press('Enter')
    const dialog = page.locator('dialog.case')
    await expect(dialog).toBeVisible()
    await expect(dialog.locator('h2')).toHaveText(p.title)
    for (const container of [card, dialog]) {
      if ('recording' in p.preview) {
        const screenshot = container.locator('.screenshot img')
        await expect(screenshot).toHaveAttribute(
          'src',
          '/images/projects/' + p.preview.recording + '.webp',
        )
        await screenshot.evaluate((image: HTMLImageElement) => image.decode())
      } else {
        await expect(container.locator('.diagram > svg')).toHaveAttribute('aria-label', p.alt)
      }
    }
    await page.keyboard.press('Escape')
    await expect(dialog).not.toBeVisible()
    await expect(button).toBeFocused()
    // The next keyboard activation must follow the dialog close event and its view transition.
    await expect(dialog.locator('h2')).toHaveCount(0)
    await page.evaluate(() => document.activeViewTransition?.finished)
  }
  await page.locator('nav[aria-label="Main"] a[href="#about"]').click()
  await expect(page.locator('#about h2')).toBeFocused()
  const portrait = page.locator('.portrait img')
  if (profile.portrait) {
    await expect(portrait).toHaveAttribute('alt', profile.portrait.alt)
    await expect(portrait).toBeInViewport()
    await portrait.evaluate((img: HTMLImageElement) => img.decode())
  } else {
    await expect(portrait).toHaveCount(0)
  }
  await page.goBack()
  await expect(page.locator('#selected')).toBeInViewport()
  const file = await request.get('/Piyush-Rathod.pdf')
  expect(
    createHash('sha256')
      .update(await file.body())
      .digest('hex'),
  ).toBe('fbc7ea0811febdba2947d176c5ec19cd0d0dafa6f55a6fd61664cf8f1521b8ef')
})
test('project clips load on reveal, loop inline and pause behind the open case', async ({
  page,
}) => {
  const requests: string[] = []
  page.on('request', (request) => {
    if (request.url().endsWith('.mp4')) requests.push(request.url())
  })
  await page.goto('/#home')
  await page.evaluate(() => document.fonts.ready)
  const first = page.locator('article video').first()
  await expect(page.locator('article video')).toHaveCount(8)
  await expect(page.locator('.gallery-surface')).not.toBeInViewport()
  await expect(first).not.toBeInViewport()
  expect(requests).toHaveLength(0)

  await page.goto('/#projects')
  await expect(first).toHaveCSS('opacity', '1')
  const controls = page.locator('.gallery-controls')
  await controls.getByRole('button', { name: 'Pause project previews' }).click()
  await expect(first).toHaveJSProperty('paused', true)
  await controls.getByRole('button', { name: 'Play project previews' }).click()
  await expect(first).toHaveJSProperty('paused', false)

  const coffee = page.locator('article').filter({ hasText: 'Starbucks Coffee Store' })
  const clip = coffee.locator('video')
  await expect(clip).not.toHaveAttribute('src')
  await clip.evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await expect(first).toHaveJSProperty('paused', true)
  await expect(clip).toHaveAttribute('src', '/videos/projects/starbucks.mp4')
  await expect(clip).toHaveCSS('opacity', '1')
  await expect(clip).toHaveJSProperty('muted', true)
  await expect(clip).toHaveJSProperty('loop', true)
  await expect(clip).toHaveAttribute('playsinline')
  await clip.evaluate((el: HTMLVideoElement) => {
    el.currentTime = el.duration - 0.4
  })
  await expect.poll(() => clip.evaluate((el: HTMLVideoElement) => el.currentTime)).toBeLessThan(3)

  await clip.evaluate((el: HTMLVideoElement) => {
    el.currentTime = 4
  })
  await coffee.getByRole('button', { name: 'View Starbucks Coffee Store details' }).click()
  const expanded = page.locator('.case video')
  await expect(expanded).toHaveCSS('opacity', '1')
  expect(await expanded.evaluate((el: HTMLVideoElement) => el.currentTime)).toBeGreaterThanOrEqual(
    4,
  )
  await expect(clip).toHaveJSProperty('paused', true)
  await expanded.evaluate((el: HTMLVideoElement) => {
    el.currentTime = 7
  })
  await page.getByLabel('Close case study').click()
  await expect(clip).toHaveJSProperty('paused', false)
  expect(await clip.evaluate((el: HTMLVideoElement) => el.currentTime)).toBeGreaterThanOrEqual(7)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(page.locator('article video')).toHaveCount(0)
  await expect(coffee.locator('.screenshot img')).toBeVisible()
})
test('all recorded projects play on a narrow screen and the case controls fit', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await page.goto('/#projects')
  await page.evaluate(() => document.fonts.ready)
  for (const [i, p] of projects.entries()) {
    if (!('recording' in p.preview)) continue
    const card = page.locator('article').nth(i)
    const clip = card.locator('video')
    await clip.evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await expect(clip).toHaveAttribute('src', '/videos/projects/' + p.preview.recording + '.mp4')
    await expect(clip).toHaveCSS('opacity', '1')
    await expect(clip).toHaveJSProperty('paused', false)
  }
  await page.locator('article .media button').first().click()
  const dialog = page.locator('dialog.case')
  await expect(dialog.locator('video')).toHaveCSS('opacity', '1')
  const title = dialog.locator('h2')
  await expect(title).toHaveText('CommitVerse')
  expect(
    await title.evaluate((el) => {
      const range = document.createRange()
      range.selectNodeContents(el)
      return range.getClientRects().length
    }),
  ).toBe(1)
  await dialog.getByRole('button', { name: 'Pause project previews' }).click()
  await expect(dialog.locator('video')).toHaveJSProperty('paused', true)
  await dialog.getByLabel('Close case study').click()
  await expect(page.locator('article video').first()).toHaveJSProperty('paused', true)
  await expect(page.getByRole('button', { name: 'Play project previews' })).toBeVisible()
})
test('project screenshots stay visible if autoplay is denied', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLMediaElement.prototype.play = () =>
      Promise.reject(new DOMException('Blocked', 'NotAllowedError'))
  })
  await page.goto('/#projects')
  const screen = page.locator('.screenshot').first()
  await expect(screen.locator('video')).toHaveAttribute('src', '/videos/projects/commitverse.mp4')
  await expect(screen.locator('video')).toHaveCSS('opacity', '0')
  await screen.locator('img').evaluate((el: HTMLImageElement) => el.decode())
  await expect(screen.locator('img')).toBeInViewport()
})
test('reduced motion, keyboard switch and form validation', async ({ page, browserName }) => {
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'light' })
  await page.goto('/')
  await expect(page.locator('.curtains,.pinned,.orbit')).toHaveCount(0)
  await expect(page.locator('article video, .playback')).toHaveCount(0)
  await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab')
  await expect(page.locator('.skip')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('#selected')).toBeFocused()
  const eye = page.getByRole('switch')
  await eye.focus()
  for (const [key, value] of [
    ['Space', 'true'],
    ['Enter', 'false'],
    ['Enter', 'true'],
  ]) {
    await page.keyboard.press(key)
    await expect(eye).toHaveAttribute('aria-checked', value)
  }
  await page.reload()
  await expect(eye).toHaveAttribute('aria-checked', 'true')
  await page.getByLabel('Use system theme').click()
  await expect(eye).toHaveAttribute('aria-checked', 'false')
  for (const [title, , list] of skills) {
    const card = page.locator('.skills-grid>li').filter({ hasText: title })
    for (const name of list) await expect(card.first()).toContainText(name)
  }
  await expect(page.locator('.skills-grid small')).toHaveCount(3)
  await page.locator('.metal').click()
  await expect(page.locator('#name')).toBeFocused()
  await expect(page.locator('form small')).toHaveCount(3)
  await expect(page.locator('.metal')).toHaveText('Open email app')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect(page.locator('.pinned')).toHaveCount(1)
  await expect(page.locator('.curtains')).toHaveCount(0)
})
test('menu, touch, focus and escape', async ({ browser }) => {
  const page = await browser.newPage({ hasTouch: true, viewport: { width: 390, height: 844 } })
  await page.goto('/#about')
  await expect(page.locator('#about h2')).toBeInViewport()
  const open = page.getByLabel('Open menu')
  await open.tap()
  await page.keyboard.press('Escape')
  await expect(page.locator('#menu')).not.toBeVisible()
  await expect(page.locator('html')).not.toHaveClass(/locked/)
  await open.tap()
  await page.locator('#menu a[href="#projects"]').tap()
  await expect(page.locator('#selected')).toBeFocused()
  await expect(page.locator('#selected')).toBeInViewport()
  await page.locator('.media button').first().tap()
  await expect(page.locator('.case')).toBeVisible()
  await page.getByLabel('Close case study').tap()
  await expect(page.locator('html')).not.toHaveClass(/locked/)
  await page.close()
})
test('inline project controls meet phone tap size', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('/#about')
  for (const button of [
    page.locator('#about button.textlink').first(),
    page.locator('#experience button.textlink').first(),
  ]) {
    await expect(button).toHaveCSS('min-height', '44px')
    expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44)
  }
})
test('fallbacks with no storage, fonts or graphics', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('storage denied')
      },
    })
    const original = HTMLCanvasElement.prototype.getContext
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value: function (kind: string) {
        return kind.startsWith('webgl') ? null : Reflect.apply(original, this, [kind])
      },
    })
  })
  await page.route('**/*.woff2', (r) => r.abort())
  await page.goto('/#home')
  await expect(page.locator('.art canvas')).toHaveCSS('opacity', '0')
  await page.getByRole('switch').click()
  await page.getByRole('link', { name: 'Explore projects' }).click()
  await expect(page.locator('#selected')).toBeFocused()
  await expect(page.locator('.media button').first()).toBeInViewport()
  await page.context().setOffline(true)
  await page.locator('.media button').first().click()
  await expect(page.locator('.case')).toBeVisible()
})
test('axe light and dark', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium')
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme })
    await page.goto('/#home')
    await page.evaluate(() => document.fonts.ready)
    const { violations } = await new AxeBuilder({ page }).analyze()
    expect
      .soft(
        violations.map((v) => [
          v.id,
          v.nodes.map((n) => n.target).slice(0, 4),
          v.nodes[0].failureSummary,
        ]),
      )
      .toEqual([])
  }
})
test('unavailable clipboard and native menu exit', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium')
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'clipboard', { value: undefined }),
  )
  await page.setViewportSize({ width: 320, height: 700 })
  await page.goto('/#contact')
  await page.getByLabel('Copy email').click()
  await expect(page.locator('.routes > [role=status]')).toHaveText(/manually/)
  await page.getByRole('button', { name: 'Open menu' }).click()
  await page.mouse.click(2, 200)
  await expect(page.locator('#menu')).not.toBeVisible()
  await expect(page.getByLabel('Open menu')).toBeFocused()
  await page.setViewportSize({ width: 700, height: 320 })
  await expect(page.locator('.pinned')).toHaveCount(0)
  await expect(page.locator('.gallery-surface')).toHaveCSS('opacity', '1')
})
test('normal motion menu and case accessibility', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium')
  await page.goto('/#projects')
  await page.locator('.media button').first().click()
  await expect(page.locator('.case')).toBeVisible()
  await page.waitForTimeout(720)
  const violations = async () =>
    (await new AxeBuilder({ page }).analyze()).violations.map((v) => [v.id, v.nodes[0].target])
  expect.soft(await violations()).toEqual([])
  await page.keyboard.press('Escape')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByLabel('Open menu').click()
  await page.waitForTimeout(720)
  expect.soft(await violations()).toEqual([])
})

for (const fallback of [false, true]) {
  test(
    'phone scroll follows the work edge in both directions' +
      (fallback ? ' without ViewTimeline' : ''),
    async ({ browser, browserName }, testInfo) => {
      test.skip(fallback && browserName !== 'chromium')
      const page = await browser.newPage({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        colorScheme: 'dark',
        isMobile: browserName !== 'firefox',
      })
      if (fallback) {
        await page.addInitScript(() =>
          Object.defineProperty(window, 'ViewTimeline', { value: undefined }),
        )
      }
      await page.goto('/#home')
      await page.evaluate(() => document.fonts.ready)
      const projects = page.locator('#projects')
      const edge = projects.locator('.work-horizon')
      const bead = edge.locator('i')
      for (const { width, height } of [
        { width: 390, height: 844 },
        { width: 844, height: 390 },
        { width: 375, height: 667 },
      ]) {
        await page.setViewportSize({ width, height })
        const end = await projects.evaluate((el) => el.getBoundingClientRect().top + scrollY)
        const travel = await page.evaluate(() => document.documentElement.clientHeight)
        for (const progress of [0, 0.45, 1, 0.45, 0]) {
          await page.evaluate((y) => scrollTo(0, y), end - (1 - progress) * travel)
          await expect
            .poll(async () => (await bead.boundingBox())!.x / width)
            .toBeCloseTo(progress === 0.45 ? 0.49 : progress, 2)
          await expect(projects.locator('.gallery-surface')).toHaveCSS('transform', 'none')
          if (progress === 0.45) {
            await expect(edge).toBeInViewport()
            await page.screenshot({ path: testInfo.outputPath('work-' + width + '.png') })
          }
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      }
      await page.locator('.hero-actions .venom').focus()
      await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab')
      const explore = page.locator('.baseline a')
      await expect(explore).toBeFocused()
      await expect(explore).toBeInViewport({ ratio: 1 })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await expect(edge).toBeHidden()
      await expect(page.locator('.identity')).toHaveCSS('transform', 'none')
      await page.close()
    },
  )
}
