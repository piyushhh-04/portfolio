// The full portrait uses the portfolio settings from the particle reveal guide.
// The 28–32px header photo needs a finer grid and a manual brush.
const portrait = { brush: 11, grain: 5, speed: 6 }
const avatar = { brush: 25, grain: 3, speed: 6 }

function load(src: string) {
  const image = new Image()
  image.decoding = 'async'
  image.src = src
  return image.decode().then(() => image)
}

export function mountPortraitReveal(
  stage: HTMLCanvasElement,
  frontSrc: string,
  backSrc: string,
  compact: boolean,
) {
  const config = compact ? avatar : portrait
  const make = () => document.createElement('canvas')
  const front = make(),
    back = make(),
    holes = make()
  const ctx = stage.getContext('2d'),
    hctx = holes.getContext('2d')
  if (!ctx || !hctx) return

  const events = new AbortController()
  const options = { passive: true, signal: events.signal }
  const active = new Set<number>()
  const pointer = { x: 0, y: 0, px: 0, py: 0, on: false }
  let width = 0,
    height = 0,
    cell = 0,
    cols = 0,
    rows = 0
  let amount: Float32Array, dx: Float32Array, dy: Float32Array, edge: Float32Array
  let touched = compact,
    visible = false,
    frameId = 0,
    last = 0
  let clientX = 0,
    clientY = 0

  function cover(target: HTMLCanvasElement, image: HTMLImageElement) {
    target.width = width
    target.height = height
    const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight)
    const w = image.naturalWidth * scale,
      h = image.naturalHeight * scale
    target.getContext('2d')!.drawImage(image, (width - w) / 2, (height - h) / 2, w, h)
  }

  function build(f: HTMLImageElement, b: HTMLImageElement) {
    const dpr = Math.min(devicePixelRatio || 1, 1.5)
    // Match the actual 4:5 frame or square avatar, including the inset border.
    const w = Math.max(1, Math.round(stage.clientWidth * dpr))
    const h = Math.max(1, Math.round(stage.clientHeight * dpr))
    if (width === w && height === h) return
    width = stage.width = w
    height = stage.height = h
    cover(front, f)
    cover(back, b)
    cover(holes, f)
    cell = Math.max(2, Math.round(config.grain * dpr))
    cols = Math.ceil(width / cell)
    rows = Math.ceil(height / cell)
    const n = cols * rows
    amount = new Float32Array(n)
    dx = new Float32Array(n)
    dy = new Float32Array(n)
    edge = Float32Array.from({ length: n }, () => 0.7 + Math.random() * 0.45)
    active.clear()
    ctx!.drawImage(front, 0, 0)
    if (pointer.on) aim()
    wake()
  }

  function disturb(x: number, y: number) {
    const radius = (config.brush / 100) * width
    const x0 = Math.max(0, Math.floor((x - radius * 1.2) / cell))
    const x1 = Math.min(cols - 1, Math.ceil((x + radius * 1.2) / cell))
    const y0 = Math.max(0, Math.floor((y - radius * 1.2) / cell))
    const y1 = Math.min(rows - 1, Math.ceil((y + radius * 1.2) / cell))
    for (let cy = y0; cy <= y1; cy++) {
      for (let cx = x0; cx <= x1; cx++) {
        const i = cy * cols + cx
        const ox = (cx + 0.5) * cell - x,
          oy = (cy + 0.5) * cell - y
        if (Math.hypot(ox, oy) > radius * edge[i]) continue
        if (!active.has(i)) {
          const angle = Math.atan2(oy, ox) + (Math.random() - 0.5) * 1.4
          const far = radius * (0.25 + Math.random() * 0.8)
          dx[i] = Math.cos(angle) * far
          dy[i] = Math.sin(angle) * far - radius * 0.2
          active.add(i)
          hctx!.clearRect(cx * cell, cy * cell, cell, cell)
        }
        amount[i] = Math.min(1.25, amount[i] + 0.22)
      }
    }
  }

  const frame = (now: number) => {
    frameId = 0
    const dt = Math.min(3, (now - last) / 16.7)
    last = now
    if (pointer.on) {
      // Interpolate fast swipes so the brush leaves a continuous trail.
      const vx = pointer.x - pointer.px,
        vy = pointer.y - pointer.py
      const steps = Math.min(12, 1 + Math.floor(Math.hypot(vx, vy) / (width * 0.02)))
      for (let s = 1; s <= steps; s++) {
        disturb(pointer.px + (vx * s) / steps, pointer.py + (vy * s) / steps)
      }
      pointer.px = pointer.x
      pointer.py = pointer.y
    } else if (!touched) {
      disturb(
        width * (0.5 + 0.32 * Math.sin(now / 1100)),
        height * (0.5 + 0.25 * Math.sin(now / 700)),
      )
    }

    ctx.globalAlpha = 1
    ctx.drawImage(back, 0, 0)
    ctx.drawImage(holes, 0, 0)
    const fade = config.speed * 0.0018 * dt
    for (const i of active) {
      amount[i] -= fade
      const x = (i % cols) * cell,
        y = Math.floor(i / cols) * cell
      const sw = Math.min(cell, width - x),
        sh = Math.min(cell, height - y)
      if (amount[i] <= 0) {
        amount[i] = 0
        active.delete(i)
        hctx.drawImage(front, x, y, sw, sh, x, y, sw, sh)
        ctx.globalAlpha = 1
        ctx.drawImage(front, x, y, sw, sh, x, y, sw, sh)
        continue
      }
      const t = Math.min(1, amount[i]),
        e = t * t * (3 - 2 * t)
      const size = cell * (1 - 0.65 * e)
      const wobble = Math.sin(now / 260 + i) * cell * e
      ctx.globalAlpha = Math.max(0, 1 - e * e)
      ctx.drawImage(front, x, y, sw, sh, x + dx[i] * e + wobble, y + dy[i] * e, size, size)
    }
    wake()
  }

  function wake() {
    if (!visible || !width || frameId || document.hidden) return
    if (pointer.on || !touched || active.size) frameId = requestAnimationFrame(frame)
  }
  function leave() {
    pointer.on = false
  }
  function pause() {
    leave()
    cancelAnimationFrame(frameId)
    frameId = 0
  }
  function aim() {
    const rect = stage.getBoundingClientRect()
    const x = ((clientX - rect.left) * width) / rect.width
    const y = ((clientY - rect.top) * height) / rect.height
    if (x < 0 || y < 0 || x > width || y > height) return leave()
    if (!pointer.on) {
      pointer.px = x
      pointer.py = y
    }
    pointer.x = x
    pointer.y = y
    pointer.on = touched = true
    wake()
  }
  function move(event: PointerEvent) {
    if (!event.isPrimary || !width) return
    clientX = event.clientX
    clientY = event.clientY
    aim()
  }

  let resize: ResizeObserver | undefined
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible) wake()
    else pause()
  })
  observer.observe(stage)
  Promise.all([load(frontSrc), load(backSrc)]).then(
    ([f, b]) => {
      if (events.signal.aborted) return
      build(f, b)
      resize = new ResizeObserver(() => build(f, b))
      resize.observe(stage)
      stage.addEventListener('pointerdown', move, options)
      stage.addEventListener('pointermove', move, options)
      stage.addEventListener('pointerleave', leave, options)
      stage.addEventListener('pointercancel', leave, options)
      stage.addEventListener(
        'pointerup',
        (e) => {
          if (e.pointerType !== 'mouse') leave()
        },
        options,
      )
      window.addEventListener('blur', leave, options)
      window.addEventListener(
        'scroll',
        () => {
          if (pointer.on) aim()
        },
        options,
      )
      document.addEventListener(
        'visibilitychange',
        () => (document.hidden ? pause() : wake()),
        options,
      )
    },
    () => observer.disconnect(),
  ) // Keep the accessible photo if either image fails.

  return () => {
    events.abort()
    pause()
    observer.disconnect()
    resize?.disconnect()
  }
}
