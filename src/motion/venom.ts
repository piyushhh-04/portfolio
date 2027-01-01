// Adapted from the transparent Canvas renderer in VenomButton.tsx.
// All positions are local to the glass. Its containing PDF link stays in the layout.
import { R, clamp, glassArtwork, mix, smooth } from './venomArt'

type Pen = CanvasRenderingContext2D
type P = { x: number; y: number }
const { PI, cos, sin, min, max, exp, hypot, atan2, round } = Math
const pt = (x = 0, y = 0): P => ({ x, y })
const along = (a: P, b: P, t: number): P => pt(mix(a.x, b.x, t), mix(a.y, b.y, t))
const dist = (a: P, b: P) => hypot(b.x - a.x, b.y - a.y)
const unit = (x: number, y: number) => {
  const length = hypot(x, y) || 1
  return pt(x / length, y / length)
}

// venom_button.html advances v = (v + (target - x) * k) * damping, x += v.
// Take a fractional power of that 60 Hz step so 120 Hz displays get the same bounce.
function spring(k: number, damping: number) {
  const radius = Math.sqrt(damping)
  const angle = Math.acos((1 + damping - k * damping) / (2 * radius))
  let x = 0,
    v = 0
  return {
    reset(value = 0) {
      x = value
      v = 0
    },
    step(target: number, dt: number) {
      const frames = dt * 60
      const decay = radius ** frames
      const wave = Math.sin(frames * angle) / Math.sin(angle)
      const a = decay * (Math.cos(frames * angle) - Math.cos(angle) * wave)
      const b = (decay * wave) / radius
      const offset = x - target
      const nextV = (v - offset * k) * damping
      x = target + a * offset + b * (offset + nextV)
      v = a * v + b * nextV
      return x
    },
  }
}

export function mountVenom(
  link: HTMLAnchorElement,
  ink: HTMLCanvasElement,
  label: string,
  reduced: boolean,
  fine: boolean,
) {
  const g = ink.getContext('2d')!
  const font = "900 19px 'Helvetica Neue',Arial,sans-serif"
  g.font = font
  const wordWidth = max(23, g.measureText(label).width)
  const A = max(5, wordWidth / 2),
    B = A + R
  const { cap, pearl, texW, texH, ground, raised, halo, sw, sh } = glassArtwork(A)
  let dark = document.documentElement.dataset.theme === 'dark'
  const quarter = (R * PI) / 2,
    perimeter = 4 * (A + quarter)
  const mod = (v: number, m: number) => ((v % m) + m) % m
  // Arc length along the capsule keeps the roots moving smoothly around the corners.
  function rim(s: number, inset = 0) {
    s = mod(s + quarter, perimeter)
    const rad = R - inset
    if (s < 2 * quarter) {
      const a = s / R - PI / 2
      return pt(A + rad * cos(a), rad * sin(a))
    }
    s -= 2 * quarter
    if (s < 2 * A) return pt(A - s, rad)
    s -= 2 * A
    if (s < 2 * quarter) {
      const a = PI / 2 + s / R
      return pt(-A + rad * cos(a), rad * sin(a))
    }
    return pt(-A + s - 2 * quarter, -rad)
  }
  const edge = (p: P) => hypot(p.x - clamp(p.x, -A, A), p.y) - R
  const nearArc = (p: P) =>
    p.x >= A
      ? R * atan2(p.y, p.x - A)
      : p.x <= -A
        ? perimeter / 2 + R * atan2(-p.y, -p.x - A)
        : (p.y < 0 ? -1 : 1) * (quarter + A - p.x)
  const normal = (p: P) => unit(p.x - clamp(p.x, -A, A), p.y)
  const capsule = (c: Pen, inset = 0) => {
    c.beginPath()
    c.arc(A, 0, R - inset, -PI / 2, PI / 2)
    c.arc(-A, 0, R - inset, PI / 2, PI * 1.5)
    c.closePath()
  }

  function textLayer(c: Pen) {
    c.save()

    c.fillStyle = dark ? '#101116' : '#f3f3f1'
    c.font = font
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(label, 0, 0.85, wordWidth)
    c.restore()
  }
  // Soft lamps can be placed on any clipped surface without a filter dependency.
  function light(
    c: Pen,
    x: number,
    y: number,
    rx: number,
    ry: number,
    rgb: string,
    a: number,
    angle = 0,
  ) {
    if (a < 0.002) return
    c.save()
    c.translate(x, y)
    c.rotate(angle)
    c.scale(rx, ry)
    const grad = c.createRadialGradient(0, 0, 0, 0, 0, 1)
    grad.addColorStop(0, 'rgba(' + rgb + ',' + a + ')')
    grad.addColorStop(0.42, 'rgba(' + rgb + ',' + a * 0.52 + ')')
    grad.addColorStop(0.77, 'rgba(' + rgb + ',' + a * 0.12 + ')')
    grad.addColorStop(1, 'rgba(' + rgb + ',0)')
    c.fillStyle = grad
    c.fillRect(-1, -1, 2, 2)
    c.restore()
  }

  const grow = spring(0.14, 0.72)
  const leanX = spring(0.16, 0.74),
    leanY = spring(0.16, 0.74)
  const tipX = spring(0.22, 0.66),
    tipY = spring(0.22, 0.66)
  let pointerPos = pt(),
    lamp = pt(-A * 0.88, -R)
  let clock = 0,
    idleFor = 0
  let bound = false,
    mouse = false,
    pointerIn = false,
    held = false
  let lift = 0,
    lightPower = 0,
    impulse = 0,
    pressure = 0

  // Catch and release the entire fan together, at the original outer thresholds.
  const catchRadius = 121,
    reach = 243
  // Four heavier strands interleaved with four fine ones. Each midpoint
  // trails the tip independently, using the springs from venom_button.html.
  const strands = [
    [-1, 1],
    [-0.7, 3.1],
    [-0.45, 0.85],
    [-0.18, 4.4],
    [0.18, 3.9],
    [0.45, 1.05],
    [0.7, 3],
    [1, 0.8],
  ].map(([lane, width], i) => {
    const k = 0.07 + (i % 3) * 0.025
    return {
      lane,
      width,
      midX: spring(k, 0.82),
      midY: spring(k, 0.82),
    }
  })
  const roots: number[] = []
  const steps = 30
  const right = new Float32Array(2 * (steps + 1))

  // Follow the normal of the quadratic curve on both sides. The fourth
  // and fifth powers flare the root and tip without thickening the middle.
  function strand(start: P, mid: P, end: P, width: number, stretch: number, size: number) {
    const flare = width < 2 ? 0.28 : 1
    const waist = width * (1 - stretch * 0.65)
    for (let i = 0; i <= steps; i++) {
      const t = i / steps
      const ax = mix(start.x, mid.x, t),
        ay = mix(start.y, mid.y, t)
      const bx = mix(mid.x, end.x, t),
        by = mix(mid.y, end.y, t)
      const x = mix(ax, bx, t),
        y = mix(ay, by, t)
      const radius = (waist + flare * (7 * (1 - t) ** 4 + 3 * t ** 5)) * size
      const scale = radius / (hypot(bx - ax, by - ay) || 1)
      const nx = (ay - by) * scale,
        ny = (bx - ax) * scale
      if (i === 0) g.moveTo(x + nx, y + ny)
      else g.lineTo(x + nx, y + ny)
      right[2 * i] = x - nx
      right[2 * i + 1] = y - ny
    }
    for (let i = steps; i >= 0; i--) g.lineTo(right[2 * i], right[2 * i + 1])
    g.closePath()
  }

  function threads(tip: P, growth: number, stretch: number, dt: number) {
    const gap = edge(tip)
    const fresh = roots.length === 0
    roots.length = 0
    if (gap <= 0 || growth < 0.03 || (fresh && !bound)) return

    const arc = nearArc(tip)
    const axis = normal(tip)
    const spread = mix(40, A + 12, smooth(0, 38, A - Math.abs(tip.x)))
    const amount = min(growth, 1)
    const grip = along(rim(arc), tip, amount)
    const size = amount * smooth(0, 18, gap) * mix(0.72, 1, smooth(45, 150, gap))
    const sag = 20 * (1 - stretch) * smooth(0, 55, gap) * amount
    const drop = 7.5 * amount
    const bow = (4 + 13 * Math.abs(axis.x)) * smooth(0, 60, gap) * amount

    g.save()
    g.beginPath()
    for (const { lane, width, midX, midY } of strands) {
      const anchor = arc + lane * spread
      if (width > 2) roots.push(anchor)
      const start = rim(anchor, width > 2 ? 9 : 5)
      const offset = lane * drop * 0.56
      const end = pt(grip.x - axis.y * offset, grip.y + axis.x * offset)
      const target = along(start, end, 0.5)
      if (fresh) {
        midX.reset(target.x)
        midY.reset(target.y)
      }
      target.y += sag
      const lag = pt(midX.step(target.x, dt), midY.step(target.y, dt))
      // Keep a fast reversal from folding the threads back across the glass.
      const mid = along(target, lag, min(1, (gap * 0.25) / (dist(target, lag) || 1)))
      // Leave space between the threads even on the short, rounded sides.
      mid.x -= axis.y * lane * bow
      mid.y += axis.x * lane * bow
      strand(start, mid, end, width, stretch, size)
    }
    g.fillStyle = dark ? '#dce5f3' : '#060608'
    g.shadowColor = dark ? '#cbdaf533' : '#0004'
    g.shadowBlur = 9 * px * z
    g.shadowOffsetY = 5 * px * z
    g.fill()
    g.restore()

    g.save()
    g.translate(grip.x, grip.y)
    const bead = g.createRadialGradient(-0.32 * drop, -0.39 * drop, 0, 0, 0, drop)
    bead.addColorStop(0, dark ? '#fff' : '#a3abb5')
    bead.addColorStop(0.28, dark ? '#f5f8ff' : '#373a40')
    bead.addColorStop(0.58, dark ? '#dce5f3' : '#070709')
    bead.addColorStop(0.86, dark ? '#b9c9df' : '#060608')
    bead.addColorStop(1, dark ? '#8292ab' : '#434346')
    g.fillStyle = bead
    g.beginPath()
    g.arc(0, 0, drop, 0, 2 * PI)
    g.fill()
    light(g, -0.38 * drop, -0.44 * drop, 0.34 * drop, 0.14 * drop, '250,252,255', 0.88, -0.36)
    g.restore()
  }

  function glass(gap: number) {
    g.drawImage(dark ? pearl : cap, -texW, -texH, texW * 2, texH * 2)
    g.save()
    capsule(g)
    g.clip()
    const x = clamp(lamp.x, -B, B),
      y = clamp(lamp.y, -R, R)
    const move = lightPower
    const f = clamp(x / B, -1, 1)
    // Split window on the curved shoulder. The light follows the pointer
    // more slowly than the hand, and slides through the cap on reversals.
    const keyX = -A - 8.3 + f * 4.8
    const keyY = -12.2 + y * 0.075
    const brightness = 0.54
    light(g, keyX, keyY, 16.1, 6.4, '197,216,245', 0.156 + 0.15 * move, -0.04)
    light(g, keyX - 0.16, keyY + 0.5, 1.1, 17, '212,221,235', 0.086 + 0.05 * move, -0.08)
    light(g, keyX - 1.2, keyY, 15, 1.1, '236,242,250', 0.095 + 0.109 * move, -0.04)
    light(g, keyX - 1.1, keyY, 2.04, 1.29, '251,254,255', 0.18 + 0.16 * move)
    if (dark) {
      // The same moving key needs a brighter core on the white shoulder.
      const shine = 0.42 + 0.36 * move
      light(g, keyX, keyY, 6.6, 6.6, '255,255,255', shine)
      light(g, keyX, keyY, 1, 12, '255,255,255', shine, 0.17)
      light(g, keyX, keyY, 10, 1.1, '255,255,255', shine, 0.17)
      light(g, keyX, keyY, 2.5, 2.5, '255,255,255', 0.82)
    }
    const hx = x * 0.59 + f * 2.9
    const gleam = clamp(0.2 + move * 0.61 + impulse * 0.25)
    light(g, hx - 11, -21.4 + y * 0.08, 38, 5.2, '155,176,203', gleam * 0.31, 0.023 * f)
    light(g, hx - 12, -24.6 + y * 0.074, 28, 1.35, '232,240,255', gleam * 0.32, 0.021 * f)
    light(g, x * 0.67, 13 + y * 0.36, 23, 5.7, '195,186,164', move * 0.12, 0.032)
    light(
      g,
      A + 16,
      -3.7 + y * 0.28,
      6.3,
      18.6,
      '254,233,200',
      0.085 + max(0, f) * move * 0.19,
      0.38,
    )
    if (move > 0.01) {
      const s = nearArc(lamp)
      g.beginPath()
      for (let i = -38; i <= 38; i++) {
        const u = i / 38
        const p = rim(s + i, 6.45 + sin(3.1 * u + clock) * 0.55)
        g.lineTo(p.x, p.y)
      }
      for (let i = 38; i >= -38; i--) {
        const u = i / 38,
          w = 1 - u * u
        const p = rim(
          s + i,
          6.45 + w * (6.41 + 2.7 * sin(u * 5 - clock * 0.9)) + sin(3.1 * u + clock) * 0.55,
        )
        g.lineTo(p.x, p.y)
      }
      const spot = rim(s, 8.1)
      const aura = g.createRadialGradient(spot.x, spot.y, 0, spot.x, spot.y, 37)
      aura.addColorStop(0, 'rgba(214,220,235,' + move * brightness * 0.67 + ')')
      aura.addColorStop(0.61, 'rgba(177,191,216,' + move * 0.12 + ')')
      aura.addColorStop(1, 'rgba(174,190,215,0)')
      g.fillStyle = aura
      g.fill()
      g.save()
      g.clip()
      light(g, spot.x, spot.y, 8.4, 8.4, '210,218,230', 0.13 * move)
      g.restore()
      light(g, spot.x, spot.y, 14, 13, '169,179,195', 0.16 * move)
      light(g, x * 0.72, y * 0.56, 28, 17, '199,218,246', smooth(14, -17, gap) * 0.17 * move)
    }
    // At a root the exterior glint rolls over a small pool of fluid.
    for (const anchor of roots) {
      const a = rim(anchor, 0.9),
        n = normal(a)
      const amount = smooth(-8, 12, gap)
      if (amount < 0.01) continue
      const angle = atan2(n.y, n.x)
      light(g, a.x, a.y, 4.4, 6.9, dark ? '187,201,222' : '0,0,3', 0.94 * amount, angle)
      light(
        g,
        a.x - 2 * n.x + 2 * n.y,
        a.y - 2 * n.y - 2 * n.x,
        1.2,
        2.4,
        dark ? '255,255,255' : '160,169,193',
        0.31 * amount,
        angle + 0.17,
      )
    }
    textLayer(g)
    // A faint diagonal pane reflected *over* the ink.
    capsule(g, 12.9)
    g.clip()
    const shiftX = x * 0.16 - 5
    const glaze = g.createLinearGradient(shiftX - 26, 0, shiftX + 37, -52)
    glaze.addColorStop(0, 'rgba(133,151,176,0)')
    glaze.addColorStop(0.48, 'rgba(158,174,202,.009)')
    glaze.addColorStop(0.483, 'rgba(163,180,201,.056)')
    glaze.addColorStop(1, 'rgba(168,182,211,.095)')
    g.fillStyle = glaze
    g.fillRect(-B, -R, B * 2, R * 2)
    const flareX = (2.3 * impulse - 1.18) * B
    if (reduced) light(g, 0, 0, B, R, '232,241,255', 0.12 * max(pressure, impulse))
    else if (impulse > 0.02) light(g, flareX, -3, 13, 58, '232,241,255', 0.19 * impulse, 0.55)
    g.restore()
  }

  let z = 1,
    px = 1

  function paint(dt: number, first = false) {
    const gap = edge(pointerPos)
    const active = pointerIn && !reduced
    bound = active && gap <= reach && (bound || gap < catchRadius)
    const pull = min(hypot(pointerPos.x, pointerPos.y) / 320, 1)
    const stretch = bound ? pull : 0
    const growth = clamp(grow.step(+bound, dt), 0, 1.3)
    const lx = leanX.step(pointerPos.x * stretch * 0.12, dt)
    const ly = leanY.step(pointerPos.y * stretch * 0.14, dt)
    const sx = 1 + growth * stretch * 0.05,
      sy = 1 - growth * stretch * 0.04
    // Transform the pointer back into glass coordinates.
    const tip = pt((pointerPos.x - lx) / sx, (pointerPos.y - ly) / sy)
    const bead = pt(tipX.step(tip.x, dt), tipY.step(tip.y, dt))
    const proximity = active ? 1 - smooth(12, 186, gap) : 0
    const target = active ? tip : pt(-A * 0.88, -R)
    const ease = (r: number) => (first || reduced ? 1 : 1 - exp(-dt * r))
    lamp = along(lamp, target, ease(14.7))

    link.toggleAttribute('data-venom-cursor', bound && mouse)
    link.toggleAttribute('data-pulling', bound && gap > 0)
    lightPower = mix(lightPower, max(proximity, bound ? 0.53 : 0), ease(14))
    lift = mix(lift, active ? (1 - smooth(-3, 98, gap)) * 0.96 : 0, ease(12))
    pressure = mix(pressure, held ? 1 : 0, ease(35))
    impulse = max(0, impulse - dt * 3.1)

    g.setTransform(1, 0, 0, 1, 0, 0)
    g.clearRect(0, 0, ink.width, ink.height)
    g.setTransform(px * z, 0, 0, px * z, ink.width / 2, ink.height / 2)
    g.translate(lx, ly)
    g.scale(sx, sy)
    g.imageSmoothingEnabled = true
    const elevation = round(lift * 64) / 64
    g.globalAlpha = 1 - elevation
    g.drawImage(ground, -sw, -sh, sw * 2, sh * 2)
    if (elevation) {
      g.globalAlpha = elevation
      g.drawImage(raised, -sw, -sh, sw * 2, sh * 2)
    }
    if (dark) {
      g.globalAlpha = 0.72 + 0.28 * lightPower
      g.drawImage(halo, -sw, -sh, sw * 2, sh * 2)
    }
    g.globalAlpha = 1
    // The roots share both the button's lean and its press transform.
    g.save()
    const shift = reduced ? 0 : pressure * 1.4
    const squash = reduced ? 1 : 1 - pressure * 0.039 + impulse * 0.014
    g.translate(0, shift)
    g.scale(squash, squash)
    threads(pt(bead.x / squash, (bead.y - shift) / squash), growth, pull, dt)
    glass(gap)
    g.restore()
  }

  let visible = false,
    frame = 0,
    last = 0
  let pressOrigin: P | null = null,
    pulled = false
  function tick(stamp: number) {
    frame = 0
    if (!visible || document.hidden) return
    const dt = last ? clamp((stamp - last) / 1000, 0, 0.048) : 1 / 60
    last = stamp
    clock += dt
    idleFor += dt
    paint(dt)
    if (bound || held || idleFor < 0.99) frame = requestAnimationFrame(tick)
    else last = 0
  }
  function wake() {
    idleFor = 0
    if (!frame && visible && !document.hidden) frame = requestAnimationFrame(tick)
  }
  function exit() {
    if (!pointerIn && !held) return
    pointerIn = held = false
    if (pressOrigin) pulled = true
    pressOrigin = null
    wake()
  }
  function reset() {
    exit()
    cancelAnimationFrame(frame)
    frame = last = 0
    lightPower = lift = pressure = impulse = 0
    pointerPos = pt()
    for (const s of [leanX, leanY, tipX, tipY, grow]) s.reset()
    bound = false
    link.removeAttribute('data-venom-cursor')
    link.removeAttribute('data-pulling')
    if (visible) paint(0, true)
  }
  function fit() {
    if (!visible) return
    const box = link.getBoundingClientRect()
    if (!box.width || !box.height) return
    z = min(box.height / 60, box.width / (2 * B + 0.6))
    px = clamp(window.devicePixelRatio || 1, 1.5, 2.75)
    // Leave room for the longest pull without enlarging the link.
    const margin = reduced ? 0 : reach + 76
    const w = 2 * Math.ceil((reduced ? sw : B + margin) * z)
    const h = 2 * Math.ceil((reduced ? sh : R + margin) * z)
    ink.width = round(w * px)
    ink.height = round(h * px)
    ink.style.width = w + 'px'
    ink.style.height = h + 'px'
    reset()
    link.setAttribute('data-venom-ready', '')
  }
  function move(e: PointerEvent) {
    if (!visible || !e.isPrimary || document.hidden) return
    if (e.pointerType === 'touch' ? !held : !fine && !held) return
    const target = e.target
    if (
      !(target instanceof Element) ||
      (!link.contains(target) &&
        !held &&
        (e.buttons ||
          target.closest(
            'a,button,input,textarea,select,summary,dialog,[contenteditable],[data-cursor],.curtains',
          )))
    ) {
      exit()
      return
    }
    if (pressOrigin && hypot(e.clientX - pressOrigin.x, e.clientY - pressOrigin.y) > 9)
      pulled = true
    const box = link.getBoundingClientRect()
    const next = pt(
      (e.clientX - box.left - box.width / 2) / z,
      (e.clientY - box.top - box.height / 2) / z,
    )
    if (edge(next) > reach || !box.height || box.bottom <= 0 || box.top >= innerHeight)
      return exit()
    if (!pointerIn || dist(next, pointerPos) > 290) {
      bound = false
      tipX.reset(next.x)
      tipY.reset(next.y)
    }
    pointerPos = next
    pointerIn = true
    mouse = e.pointerType === 'mouse'
    wake()
  }
  function down(e: PointerEvent) {
    if (!e.isPrimary || e.button !== 0) return
    pressOrigin = pt(e.clientX, e.clientY)
    held = true
    pulled = false
    link.setPointerCapture(e.pointerId)
    move(e)
  }
  function up(e: PointerEvent) {
    if (!e.isPrimary || !held) return
    if (pressOrigin && hypot(e.clientX - pressOrigin.x, e.clientY - pressOrigin.y) > 9)
      pulled = true
    pressOrigin = null
    held = false
    if (e.pointerType !== 'mouse') pointerIn = false
    wake()
  }

  const events = new AbortController()
  const options = { signal: events.signal, passive: true }
  const resize = new ResizeObserver(fit)
  resize.observe(link)
  const theme = new MutationObserver(() => {
    dark = document.documentElement.dataset.theme === 'dark'
    if (visible) paint(0)
  })
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  if (!reduced) {
    window.addEventListener('pointermove', move, options)
    link.addEventListener('pointerdown', down, options)
    window.addEventListener('pointerup', up, options)
    link.addEventListener(
      'click',
      (e) => {
        // The link still opens normally for a click, a tap or keyboard activation.
        if (pulled && e.detail > 0) {
          e.preventDefault()
          return
        }
        impulse = 1
        wake()
      },
      { signal: events.signal },
    )
    const interrupt = () => {
      if (pointerIn || frame || held) reset()
    }
    window.addEventListener('scroll', interrupt, options)
    window.addEventListener('blur', interrupt, options)
    window.addEventListener('keydown', interrupt, options)
    window.addEventListener('pointercancel', interrupt, options)
    document.addEventListener('visibilitychange', interrupt, options)
    document.addEventListener('pointerleave', exit, options)
  }
  return {
    setVisible(value: boolean) {
      visible = value
      if (visible) fit()
      else reset()
    },
    dispose() {
      events.abort()
      resize.disconnect()
      theme.disconnect()
      visible = false
      reset()
      link.removeAttribute('data-venom-ready')
    },
  }
}
