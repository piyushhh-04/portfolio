// The colour portrait stays in the DOM. Only the area under the moving
// particles reveals the monochrome photo on this transparent layer.
const { min, max, hypot, sin, cos, PI, exp, ceil } = Math
const clamp = (v: number) => min(1, max(0, v))

// Generate rows as the pointer reaches them. The same grain is reused on
// subsequent frames, so it doesn't shimmer when the pointer slows down.
const stride = 5
function grainRow(row: number, width: number, pitch: number) {
  const points = new Float32Array(ceil(width / pitch) * stride)
  for (let i = 0; i < points.length; i += stride) {
    const x = (i / stride + Math.random()) * pitch
    const y = (row + Math.random()) * pitch
    // Neighbours break up in small eddies.
    const flow = sin(x * 0.064 + 1.7 * cos(y * 0.087)) + cos(y * 0.15 - sin(x * 0.11))
    points[i] = x
    points[i + 1] = y
    points[i + 2] = flow * 0.07 + (Math.random() - 0.5) * 0.4
    points[i + 3] = 0.28 + Math.random() * 0.63
    points[i + 4] = Math.random()
  }
  return points
}

export function mountPortraitReveal(layer: HTMLCanvasElement, src: string) {
  const host = layer.parentElement
  const ctx = layer.getContext('2d')
  if (!host || !ctx || typeof Path2D === 'undefined') return
  const exposure = new Image()
  exposure.decoding = 'async'
  exposure.fetchPriority = 'low'
  const events = new AbortController()
  const options = { passive: true, signal: events.signal }
  let width = 0,
    height = 0,
    pitch = 0,
    radius = 0
  let field: Float32Array[] = []
  let active = false,
    ready = false,
    frame = 0,
    last = 0,
    amount = 0
  let clientX = 0,
    clientY = 0,
    x = 0,
    y = 0,
    followX = 0,
    followY = 0
  let bounds: DOMRect

  const fit = () => {
    bounds = layer.getBoundingClientRect()
    const w = layer.clientWidth,
      h = layer.clientHeight
    if (w === width && h === height) return
    width = w
    height = h
    const scale = min(2, window.devicePixelRatio || 1)
    layer.width = Math.round(width * scale)
    layer.height = Math.round(height * scale)
    ctx.setTransform(layer.width / width, 0, 0, layer.height / height, 0, 0)
    const avatar = width < 64
    radius = width * (avatar ? 0.44 : 0.25)
    pitch = avatar ? 1.05 : max(1.7, radius / 52)
    field = new Array(ceil(height / pitch))
  }

  function paint(g: CanvasRenderingContext2D) {
    g.clearRect(0, 0, width, height)
    const r = radius * Math.sqrt(amount)
    const dx = followX - x,
      dy = followY - y
    const pull = min(1, (r * 0.68) / (hypot(dx, dy) || 1))
    const vx = dx * pull,
      vy = dy * pull
    const cx = x + vx * 0.2,
      cy = y + vy * 0.2

    // A clear centre dissolves into individual pieces of the other photo.
    const mask = g.createRadialGradient(cx, cy, r * 0.52, cx, cy, r * 1.18)
    mask.addColorStop(0, 'white')
    mask.addColorStop(0.2, 'rgba(255,255,255,.92)')
    mask.addColorStop(0.6, 'rgba(255,255,255,.3)')
    mask.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = mask
    g.fillRect(cx - 1.2 * r, cy - 1.2 * r, r * 2.4, r * 2.4)
    g.fillStyle = 'white'
    const flecks = new Path2D()
    g.beginPath()
    const reach = 1.48 * r
    const first = max(0, Math.floor((cy - reach + min(0, vy * 0.55)) / pitch))
    const end = min(field.length, ceil((cy + reach + max(0, vy * 0.55)) / pitch))
    for (let row = first; row < end; row++) {
      const points = (field[row] ??= grainRow(row, width, pitch))
      for (let i = 0; i < points.length; i += stride) {
        const x = points[i],
          y = points[i + 1],
          bias = points[i + 2],
          depth = points[i + 4]
        const u = x - cx - vx * depth * 0.55
        const v = y - cy - vy * depth * 0.55
        const d = Math.sqrt(u * u + v * v) / r
        if (d < 0.52 || d > 1.48) continue
        const size = pitch * points[i + 3] * clamp((1.12 + bias - d) * 1.8)
        if (size < 0.18) continue
        const lift = clamp((d - 0.52) * 2) * depth
        const px = x + lift * (vx * 0.28 - v * bias * 0.54)
        const py = y + lift * (vy * 0.28 + u * bias * 0.54)
        if (depth > 0.9) {
          const spark = size * clamp((d - 0.53) * 2.5)
          flecks.moveTo(px + spark, py)
          flecks.arc(px, py, spark, 0, PI * 2)
        } else {
          g.moveTo(px + size, py)
          g.arc(px, py, size, 0, PI * 2)
        }
      }
    }
    g.fill()

    // Cover the frame once, independently of the pointer position.
    const scale = max((width * 1.22) / exposure.naturalWidth, height / exposure.naturalHeight)
    const w = exposure.naturalWidth * scale,
      h = exposure.naturalHeight * scale
    g.globalCompositeOperation = 'source-in'
    g.globalAlpha = amount
    g.drawImage(exposure, 0, (height - h) * 0.52, w, h)
    g.globalCompositeOperation = 'source-over'
    g.fillStyle = 'rgba(255,251,241,.82)'
    g.fill(flecks)
    g.globalAlpha = 1
  }

  const tick = (time: number) => {
    frame = 0
    const dt = last ? min(50, time - last) : 1000 / 60
    last = time
    amount += (Number(active) - amount) * (1 - exp(-dt / 55))
    followX += (x - followX) * (1 - exp(-dt / 72))
    followY += (y - followY) * (1 - exp(-dt / 72))
    if (!active && amount < 0.01) return reset()
    if (amount > 0.995) amount = 1
    paint(ctx)
    if (!active || amount < 1 || hypot(x - followX, y - followY) > 0.1) wake()
    else last = 0
  }
  function wake() {
    if (ready && !frame && !document.hidden) frame = requestAnimationFrame(tick)
  }
  function aim() {
    if (!bounds.width || !bounds.height) return leave()
    x = ((clientX - bounds.left) * width) / bounds.width
    y = ((clientY - bounds.top) * height) / bounds.height
    if (x < 0 || x > width || y < 0 || y > height) return leave()
    if (!active) {
      followX = x
      followY = y
      active = true
    }
    wake()
  }
  function move(event: PointerEvent) {
    if (!event.isPrimary || event.pointerType === 'touch') return
    if (!active) fit()
    clientX = event.clientX
    clientY = event.clientY
    aim()
  }
  function onScroll() {
    // Smooth scrolling can continue after the last pointer event.
    if (!active) return
    bounds = layer.getBoundingClientRect()
    aim()
  }
  function leave() {
    if (!active) return
    active = false
    wake()
  }
  const reset = () => {
    cancelAnimationFrame(frame)
    frame = last = amount = 0
    active = false
    ctx.clearRect(0, 0, width, height)
  }
  exposure.src = src
  exposure.decode().then(
    () => {
      ready = true
      if (active) wake()
    },
    () => events.abort(),
  )
  host.addEventListener('pointerenter', move, options)
  host.addEventListener('pointermove', move, options)
  host.addEventListener('pointerleave', leave, options)
  host.addEventListener('pointercancel', leave, options)
  window.addEventListener('scroll', onScroll, options)
  window.addEventListener('resize', reset, options)
  window.addEventListener('blur', reset, options)
  document.addEventListener('visibilitychange', reset, options)
  return () => {
    events.abort()
    reset()
  }
}
