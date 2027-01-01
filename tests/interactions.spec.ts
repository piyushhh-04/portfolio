import { test, expect, type Locator } from '@playwright/test'

const evidence = () => test.info().outputPath('interaction-updates') + '/'
for (const theme of ['light', 'dark'] as const) {
  test(
    'Explore rotates its halo and brightens on hover and focus in ' + theme,
    async ({ page }) => {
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
      await expect
        .poll(async () => (await gradients()).every((g, i) => g !== initial[i]))
        .toBe(true)
      await link.screenshot({ path: evidence() + theme + '-rest.png' })
      await link.hover()
      await expect(aura).toHaveCSS('opacity', '0.82')
      await link.screenshot({ path: evidence() + theme + '-hover.png' })
      await page.mouse.move(1, 1)
      await expect(aura).toHaveCSS('opacity', '0.36')
      await link.screenshot({ path: evidence() + theme + '-release.png' })
      await page.keyboard.press('Tab')
      await link.focus()
      await expect(aura).toHaveCSS('opacity', '0.82')
      await page.keyboard.press('Enter')
      await expect(page).toHaveURL(/#projects$/)
      await expect(page.locator('#selected')).toBeFocused()
      await expect(aura).toHaveCSS('animation-play-state', 'paused')
    },
  )
}

test('social names follow pointer and keyboard immediately', async ({ page }) => {
  await page.goto('/#contact')
  const row = page.locator('#contact > .contact-grid + .social-dock')
  await expect(row.locator('[title]')).toHaveCount(0)
  for (const label of ['GitHub', 'LinkedIn', 'Mail', 'WhatsApp', 'Instagram', 'Copy link']) {
    const item = row.locator('li').filter({ hasText: label })
    const button = item.locator('.social-btn')
    await expect(button).toHaveCSS('width', '55px')
    const color = await button.evaluate((el) => getComputedStyle(el).color)
    await button.hover()
    await expect(item.locator('.social-tip')).toHaveCSS('opacity', '1')
    await expect(button).toHaveCSS('background-color', color)
    await expect.poll(async () => (await button.boundingBox())!.width).toBeGreaterThan(57)
    if (label === 'WhatsApp') await page.screenshot({ path: evidence() + 'social-hover.png' })
  }
  await page.mouse.move(1, 1)
  await row.getByLabel('Mail', { exact: true }).focus()
  await page.keyboard.press('Tab')
  await expect(row.getByText('WhatsApp')).toHaveCSS('opacity', '1')
  await expect(row.getByText('Mail', { exact: true })).toHaveCSS('opacity', '0')
})

test('copy link shares the current origin without its hash or query', async ({ page }) => {
  await page.goto('/?ref=test#contact')
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (value: string) => (document.body.dataset.copied = value) },
    })
  })
  const button = page.getByRole('button', { name: 'Copy portfolio link' })
  await button.focus()
  await page.keyboard.press('Space')
  const status = page.locator('.social-dock [role=status]')
  await expect(status).toHaveText('Copied!')
  await expect(status).toHaveCSS('opacity', '1')
  await expect(page.locator('body')).toHaveAttribute(
    'data-copied',
    new URL(page.url()).origin + '/',
  )
  await expect(status).toHaveText('Copy link')
})

test('portrait greeting follows intro release once per tab', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('#site')).toHaveJSProperty('inert', true)
  await expect(page.locator('.welcome')).toHaveCount(0)
  await page.keyboard.press('Escape')
  const greeting = page.locator('.brand-wrap > .brand + .welcome')
  const cloud = greeting.locator('.welcome-cloud')
  await expect(cloud).toHaveText('Welcome 😊')
  await expect(cloud).toHaveCSS('opacity', '0')
  await expect(greeting.locator('i')).toHaveCount(3)
  await expect(greeting.locator('i').first()).toHaveCSS('opacity', '1')
  await expect(cloud).toHaveCSS('opacity', '1')
  await expect(cloud).toHaveCSS('scale', '1')
  await page.screenshot({ path: evidence() + 'welcome.png' })
  await expect(cloud).toHaveCSS('opacity', '0', { timeout: 6000 })
  await expect(greeting.locator('.welcome-sr')).toHaveCount(0)
  await page.reload()
  await page.keyboard.press('Escape')
  await expect(page.locator('#site')).toHaveJSProperty('inert', false)
  await page.waitForTimeout(1300)
  await expect(cloud).toHaveCSS('opacity', '0')
})
test('contact arrival waits until home and menu cancels welcome', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#contact')
  await page.waitForTimeout(750)
  await expect(page.locator('.welcome')).toHaveCount(0)
  await page.locator('.brand').click()
  await expect(page.locator('.welcome-cloud')).toHaveCSS('opacity', '1')
  await page.getByLabel('Open menu').click()
  await expect(page.locator('.welcome')).toHaveCount(0)
})

// The canvas is opaque. Compare its pixels with the two cover-cropped sources,
// including the auto demo and the interval while scattered tiles are returning.
async function portraitPixels(layer: Locator, x = 0.5, y = 0.5) {
  return layer.evaluate(
    async (canvas: HTMLCanvasElement, { x, y }) => {
      const { width, height } = canvas
      const [front, back] = await Promise.all(
        ['/images/piyush.webp', '/images/piyush-mono.jpg'].map(async (src) => {
          const image = new Image()
          image.src = src
          await image.decode()
          const source = document.createElement('canvas')
          source.width = width
          source.height = height
          const scale = Math.max(width / image.width, height / image.height)
          const w = image.width * scale,
            h = image.height * scale
          const ctx = source.getContext('2d')!
          ctx.drawImage(image, (width - w) / 2, (height - h) / 2, w, h)
          return ctx.getImageData(0, 0, width, height).data
        }),
      )
      const frame = canvas.getContext('2d')!.getImageData(0, 0, width, height).data
      let changed = 0
      for (let i = 0; i < frame.length; i += 16) {
        if (frame[i + 3] === 255 && Math.abs(frame[i] - front[i]) > 15) changed++
      }
      const i = 4 * (Math.floor(y * height) * width + Math.floor(x * width))
      const matches = (photo: Uint8ClampedArray) =>
        [0, 1, 2, 3].every((c) => Math.abs(frame[i + c] - photo[i + c]) <= 3)
      return { changed, front: matches(front), back: matches(back) }
    },
    { x, y },
  )
}

test('portrait scatters the front photo and reforms it after the pointer leaves', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 960 })
  await page.goto('/#about')
  await page.evaluate(() => document.fonts.ready)
  const portrait = page.locator('#about .portrait')
  const layer = portrait.locator('.portrait-reveal')
  await expect(portrait).toBeInViewport({ ratio: 1 })
  await expect(portrait.locator('img')).toHaveAttribute('src', '/images/piyush.webp')
  await expect.poll(async () => (await portraitPixels(layer)).changed).toBeGreaterThan(100)
  const box = (await layer.boundingBox())!
  const move = (fraction: number) =>
    page.mouse.move(box.x + box.width * fraction, box.y + box.height / 2)
  await move(0.25)
  await expect.poll(async () => (await portraitPixels(layer, 0.25)).back).toBe(true)
  await move(0.75)
  await expect.poll(async () => (await portraitPixels(layer, 0.75)).back).toBe(true)
  await expect.poll(async () => (await portraitPixels(layer, 0.25)).front).toBe(true)
  await layer.screenshot({ path: evidence() + 'portrait-hover.png' })
  // A stationary mouse still points to the spot under it while scrolling.
  await page.evaluate((top) => window.scrollBy({ top, behavior: 'instant' }), box.height * 0.38)
  await expect.poll(async () => (await portraitPixels(layer, 0.75, 0.88)).back).toBe(true)
  await move(1.1)
  await expect.poll(async () => (await portraitPixels(layer)).changed).toBe(0)
  await page.setViewportSize({ width: 940, height: 960 })
  await expect.poll(async () => (await portraitPixels(layer)).changed).toBe(0)

  const avatar = page.locator('.header-portrait')
  await avatar.hover()
  await expect.poll(async () => (await portraitPixels(avatar.locator('canvas'))).back).toBe(true)
  await avatar.click()
  await expect(page).toHaveURL(/#home$/)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(page.locator('.portrait-reveal')).toHaveCount(0)
  await expect(portrait.locator('img')).toHaveAttribute('src', '/images/piyush.webp')
})

test('touch can brush the photo horizontally and scroll vertically', async ({
  browser,
  browserName,
}) => {
  test.skip(browserName !== 'chromium')
  const page = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 3,
    viewport: { width: 390, height: 844 },
  })
  await page.goto('/#about')
  const layer = page.locator('#about .portrait-reveal')
  await expect(layer).toHaveCSS('touch-action', 'pan-y')
  await expect.poll(async () => (await portraitPixels(layer)).changed).toBeGreaterThan(100)
  const box = (await layer.boundingBox())!
  expect(await layer.evaluate((c: HTMLCanvasElement) => c.width)).toBe(Math.round(box.width * 1.5))
  const cdp = await page.context().newCDPSession(page)
  const swipe = async (dx: number, dy: number) => {
    for (let i = 0; i <= 10; i++) {
      await cdp.send('Input.dispatchTouchEvent', {
        type: i ? 'touchMove' : 'touchStart',
        touchPoints: [
          {
            x: box.x + box.width / 2 + dx * (i / 10 - 0.5),
            y: box.y + box.height / 2 + dy * (i / 10 - 0.5),
          },
        ],
      })
    }
  }
  const release = () => cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  const initial = await page.evaluate(() => scrollY)
  await swipe(box.width / 2, 0)
  await expect.poll(async () => (await portraitPixels(layer, 0.75)).back).toBe(true)
  await page.screenshot({ path: evidence() + 'portrait-swipe.png' })
  await release()
  expect(await page.evaluate(() => scrollY)).toBe(initial)
  await expect.poll(async () => (await portraitPixels(layer)).changed).toBe(0)
  await swipe(0, -160)
  await release()
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(initial + 50)
  await page.close()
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
      await expect(page.locator('.welcome-cloud')).toHaveCSS('opacity', '1')
      await expect(page.locator('.welcome-cloud')).toBeInViewport({ ratio: 1 })
      await page.screenshot({ path: evidence() + width + '-' + colorScheme + '-home.png' })
      const explore = page.getByRole('link', { name: 'Explore projects' })
      await expect(explore.locator('.halo-aura')).toHaveCSS('animation-name', 'none')
      await expect(explore).toBeInViewport({ ratio: 1 })
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      if (width < 500) await explore.tap()
      else await explore.click()
      await expect(page).toHaveURL(/#projects$/)
      await page.goto('/#contact')
      const row = page.locator('.social-dock')
      await row.scrollIntoViewIfNeeded()
      await expect(row.locator('a')).toHaveCount(5)
      await expect(row.locator('.social-btn')).toHaveCount(6)
      await expect(row.locator('.social-btn').first()).toHaveCSS(
        'background-color',
        colorScheme === 'light' ? 'rgb(17, 17, 17)' : 'rgb(255, 255, 255)',
      )
      if (width >= 500) await row.getByLabel('WhatsApp').hover()
      await page.waitForTimeout(200)
      await page.screenshot({ path: evidence() + width + '-' + colorScheme + '-contact.png' })
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      expect(
        await page.locator('.venom').evaluateAll((els) => els.map((el) => el.getAttribute('href'))),
      ).toEqual(['/Piyush-Rathod.pdf', '/Piyush-Rathod.pdf'])
      await page.close()
    })
  }

test.describe('touch screen with motion enabled', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 }, colorScheme: 'dark' })

  test('contact résumé canvas stays within the page width', async ({ page }) => {
    await page.goto('/#contact')
    const button = page.locator('#contact .venom')
    await button.scrollIntoViewIfNeeded()
    await expect(button).toBeInViewport({ ratio: 1 })
    await expect(button.locator('canvas')).toBeVisible()
    await expect(page.locator('#about .portrait-reveal')).toHaveCount(1)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  })
})

for (const theme of ['light', 'dark'] as const) {
  test('résumé threads catch before hover and release in ' + theme, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme, reducedMotion: 'no-preference' })
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto('/#home')
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
    for (const section of ['home', 'contact']) {
      const link = page.locator('#' + section + ' .venom')
      if (section === 'contact') {
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
      }
      await expect(link).toBeInViewport({ ratio: 1 })
      await expect(link).toHaveAttribute('href', '/Piyush-Rathod.pdf')
      await expect(link).toHaveAttribute('target', '_blank')
      const box = (await link.boundingBox())!
      const x = box.x + box.width / 2,
        y = box.y + box.height / 2
      const ink = link.locator('canvas')
      await expect(link).toHaveAttribute('data-venom-ready', '')
      await expect(ink).toBeVisible()
      await page.mouse.move(x + 390, y)
      await expect(link).not.toHaveAttribute('data-pulling', '')
      // Jump straight to a point outside the link. No hover or click is required.
      await page.mouse.move(x + box.width / 2 + 87, y + 12)
      await expect(link).toHaveAttribute('data-pulling', '')
      await expect(link).toHaveCSS('cursor', 'pointer')
      expect(await link.evaluate((el) => el.matches(':hover'))).toBe(false)
      expect(await ink.evaluate((element: HTMLCanvasElement) => element.width)).toBeGreaterThan(0)
      expect(await ink.evaluate((element: HTMLCanvasElement) => element.height)).toBeGreaterThan(0)
      await page.mouse.move(x + box.width / 2 + 193, y + 6)
      await expect(link).toHaveAttribute('data-pulling', '')
      // Measure the actual ink across the middle of the pull, ignoring the soft shadow.
      await expect
        .poll(() =>
          ink.evaluate((canvas: HTMLCanvasElement, halfWidth) => {
            const density = canvas.width / canvas.clientWidth
            const column = canvas.width / 2 + (halfWidth + 110) * density
            const pixels = canvas.getContext('2d')!.getImageData(column, 0, 1, canvas.height).data
            const widths: number[] = []
            let run = 0
            for (let i = 3; i < pixels.length; i += 4) {
              if (pixels[i] >= 128) run++
              else if (run) {
                widths.push(run / density)
                run = 0
              }
            }
            return [widths.length, widths.filter((width) => width < 2.3).length]
          }, box.width / 2),
        )
        .toEqual([8, 4])
      await page.mouse.move(x + 390, y)
      await expect(link).not.toHaveAttribute('data-pulling', '')
      await page.mouse.move(x + box.width / 2 + 75, y)
      await expect(link).toHaveAttribute('data-pulling', '')
      await link.focus()
      await page.keyboard.press('Escape')
      await expect(link).not.toHaveAttribute('data-pulling', '')
      await expect(link).toBeFocused()
    }
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: theme })
    const contact = page.locator('#contact .venom')
    await contact.hover()
    const r = (await contact.boundingBox())!
    await page.mouse.move(r.x + r.width + 80, r.y + 10)
    await expect(contact).not.toHaveAttribute('data-pulling', '')
    await expect(contact.locator('canvas')).toBeVisible()
  })
}
