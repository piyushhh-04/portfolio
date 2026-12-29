// Coordinates are CSS pixels relative to the centre of the (stationary) hit area.
const point = () => ({ x: 0, y: 0 })
const clamp = (n: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const xy = (x: number, y: number) => Math.round(x * 10) / 10 + ',' + Math.round(y * 10) / 10

// Unwrap the capsule into a track. The roots can slide around either cap without
// jumping from the bottom edge to the top as the pointer crosses the centreline.
export function surface(x: number, y: number, width: number, height: number) {
  const r = height / 2
  const a = width / 2 - r
  const corner = (r * Math.PI) / 2
  const half = 2 * (a + corner)
  const u = Math.abs(x) - a
  const arc =
    u < 0 ? corner + a - x : (x < 0 ? half : 0) + Math.sign(x) * r * Math.atan2(Math.abs(y), u)
  return {
    x,
    y,
    r,
    a,
    corner,
    half,
    origin: y < 0 ? -arc : arc,
    gap: Math.hypot(Math.max(0, u), y) - r,
  }
}
type Surface = ReturnType<typeof surface>

function rootAt(s: Surface, arc: number) {
  const d = Math.abs(arc)
  const side = arc < 0 ? -1 : 1
  const radius = s.r - 6
  if (d > s.corner && d < s.half - s.corner) return { x: s.corner + s.a - d, y: side * radius }
  const right = d <= s.corner
  const angle = (right ? d : s.half - d) / s.r
  return {
    x: (right ? 1 : -1) * (s.a + radius * Math.cos(angle)),
    y: side * radius * Math.sin(angle),
  }
}

// Each fibre has its own anchor, waist, lateral bend and arrival time.
export const fibres = [
  { offset: -0.95, girth: 0.92, bow: -0.84, delay: 0.052 },
  { offset: -0.47, girth: 1.42, bow: 0.72, delay: 0.021 },
  { offset: 0.04, girth: 1.78, bow: -0.28, delay: 0 },
  { offset: 0.38, girth: 0.69, bow: -0.92, delay: 0.091 },
  { offset: 0.93, girth: 1.16, bow: 0.87, delay: 0.034 },
]

const spans = 6
const samples = spans * 4
function spline(a: number, b: number, c: number, d: number, t: number) {
  return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))
}

export function filament(group: SVGGElement, index: number) {
  const body = group.querySelector('path')!
  const [shine, fork] = group.querySelectorAll('polyline')
  const spec = fibres[index]
  const knots = Array.from({ length: spans + 1 }, () => ({ ...point(), vx: 0, vy: 0 }))
  const curve = Array.from({ length: samples + 1 }, point)
  let age = 0,
    arc = 0,
    strength = 0,
    slack = 0,
    length = 0
  let attached = false,
    severed = false
  const speed = 32 + index * 3.7
  const phase = index * 2.47

  function stretch(s: Surface, dt: number, time: number, init: boolean) {
    const tension = clamp(s.gap / (s.r * 8.2))
    const vertical = Math.abs(s.y) / (Math.hypot(s.x, s.y) || 1)
    const spread = (s.r * 0.95 + s.a * vertical) * (1 - 0.9 * tension ** 1.36)
    const target = s.origin + spread * (spec.offset + 0.085 * Math.sin(phase + time * 4))
    const wrap = (v: number) => v - Math.round(v / (2 * s.half)) * 2 * s.half
    const lag = init ? 0 : clamp(wrap(arc - target), -s.r * 1.9, s.r * 1.9)
    arc = wrap(target + lag * Math.exp(-dt * (13 + 3 * index)))
    const start = rootAt(s, arc)
    const dx = s.x - start.x,
      dy = s.y - start.y
    length = Math.hypot(dx, dy) || 1
    slack = (1 - tension ** 1.6) * clamp(s.gap / s.r)
    const swing = slack ** 1.5 * Math.min(0.19 * length, 0.76 * s.r)
    const wave = time * 5 + phase
    // Interior knots retain momentum during a turn while the tip stays pinned.
    // Substeps keep the spring response consistent on 60 and 120 Hz displays.
    for (let j = 0; j <= spans; j++) {
      const p = j / spans
      const k = knots[j]
      const bend =
        swing *
        Math.sin(Math.PI * p) *
        (spec.bow + 0.44 * Math.sin(wave - p * 5) + 0.21 * Math.sin(p * 11 + phase - time * 3))
      const tx = start.x + dx * p - (dy / length) * bend
      const ty = start.y + dy * p + (dx / length) * bend
      if (init || !j || j === spans) {
        k.x = tx
        k.y = ty
        k.vx = k.vy = 0
        continue
      }
      const rate = speed + j * 1.6 + tension * 13
      for (let left = dt; left > 0; left -= 1 / 120) {
        const step = Math.min(left, 1 / 120)
        k.vx += ((tx - k.x) * rate ** 2 - 1.22 * rate * k.vx) * step
        k.vy += ((ty - k.y) * rate ** 2 - 1.22 * rate * k.vy) * step
        k.x += k.vx * step
        k.y += k.vy * step
      }
      // A very fast pointer jump must not leave a loop across the label.
      const maxLag = Math.min(s.r * 1.6, length * 0.3)
      const scale = Math.min(1, maxLag / (Math.hypot(k.x - tx, k.y - ty) || 1))
      k.x = tx + (k.x - tx) * scale
      k.y = ty + (k.y - ty) * scale
    }
    for (let j = 0; j < samples; j++) {
      const i = Math.floor(j / 4)
      const p = j / 4 - i
      const a = knots[Math.max(0, i - 1)],
        b = knots[i],
        c = knots[i + 1],
        d = knots[Math.min(spans, i + 2)]
      curve[j].x = spline(a.x, b.x, c.x, d.x, p)
      curve[j].y = spline(a.y, b.y, c.y, d.y, p)
    }
    Object.assign(curve[samples], knots[spans])
  }

  // Paint a tapered ribbon along the spline. The specular line follows one
  // shoulder of the wet thread, even as the thread bends back on itself.
  function ribbon(from: number, to: number, time: number, recoil: number) {
    let left = '',
      right = '',
      glint = ''
    const count = Math.max(2, Math.ceil((to - from) * samples))
    for (let j = 0; j <= count; j++) {
      const p = mix(from, to, j / count)
      const f = p * samples
      const i = Math.min(samples - 1, Math.floor(f))
      const a = curve[i],
        b = curve[i + 1]
      const px = mix(a.x, b.x, f - i),
        py = mix(a.y, b.y, f - i)
      const before = curve[Math.max(0, i - 1)]
      const after = curve[Math.min(samples, i + 2)]
      const dx = after.x - before.x,
        dy = after.y - before.y
      const dist = Math.hypot(dx, dy) || 1
      const nx = -dy / dist,
        ny = dx / dist
      const ripple = 0.13 * Math.sin(phase + p * 16 - time * 6)
      const waist = spec.girth * (0.72 + slack * 0.34 + ripple)
      const root = 7.4 * Math.exp((-p * length) / 8)
      const tip = 2.4 * Math.exp((-(1 - p) * length) / 6)
      const taper = to < 1 ? 1 - j / count : from ? j / count : 1
      const radius = (waist + root + tip) * (0.1 + 0.9 * clamp(taper * 3)) * (1 - recoil * 0.6)
      left += xy(px + nx * radius, py + ny * radius) + ' '
      right = xy(px - nx * radius, py - ny * radius) + ' ' + right
      glint += xy(px + nx * radius * 0.49, py + ny * radius * 0.49) + ' '
    }
    return { d: 'M' + left + right + 'Z', glint }
  }

  function draw(s: Surface, dt: number, time: number, live: boolean) {
    const init = live && !attached && strength === 0
    if (live !== attached) {
      if (!live) severed = s.gap > s.r * 7 && strength > 0.95
      age = 0
      attached = live
    }
    age += dt
    if (live) {
      const start = spec.delay * clamp(s.gap / (s.r * 2))
      if (age > start) strength = Math.min(1, strength + dt / (0.097 + spec.delay * 0.55))
      stretch(s, dt, time, init)
    } else {
      strength = Math.max(0, strength - dt / (0.14 + spec.delay * 0.75))
    }
    if (!strength) {
      group.style.display = 'none'
      return false
    }
    group.style.display = ''
    const progress = 1 - (1 - strength) ** 2
    const cut = !live && severed
    const split = 0.5 + 0.13 * Math.sin(phase)
    const end = cut ? split * strength ** 2 : progress
    const base = ribbon(0, end, time, live ? 0 : 1 - strength)
    const loose = cut ? ribbon(1 - (1 - split) * strength ** 2, 1, time, 1 - strength) : null
    body.setAttribute('d', base.d + (loose?.d ?? ''))
    shine.setAttribute('points', base.glint)
    // Short finer forks split from the rim and braid back into the long threads.
    const forkEnd = Math.round((7 + (index % 3) * 4) * end)
    let vein = ''
    if (forkEnd > 2 && slack > 0.1) {
      const a = curve[0],
        b = curve[forkEnd]
      const scale = ((index % 2 ? -1 : 1) * slack) / (Math.hypot(b.x - a.x, b.y - a.y) || 1)
      const nx = (a.y - b.y) * scale,
        ny = (b.x - a.x) * scale
      for (let j = 0; j <= forkEnd; j++) {
        const p = j / forkEnd
        const offset = (1 - p) * (10 + 4 * Math.sin(phase + time * 6 + p * 6)) * clamp(0.28 + p * 5)
        vein += xy(curve[j].x + nx * offset, curve[j].y + ny * offset) + ' '
      }
    }
    fork.setAttribute('points', vein)
    return true
  }
  return {
    draw,
    curve,
    get joined() {
      return attached && strength === 1
    },
  }
}

// Gossamer bridges follow adjacent cords. When the bundle draws taut these
// disappear into the main threads, then separate again as tension falls.
export function bridge(
  line: SVGPolylineElement,
  a: ReturnType<typeof filament>,
  b: ReturnType<typeof filament>,
  index: number,
) {
  const start = a.curve[9 + index * 3]
  const end = b.curve[13 + index * 3]
  const dx = end.x - start.x,
    dy = end.y - start.y
  const length = Math.hypot(dx, dy)
  if (!a.joined || !b.joined || length < 7 || length > 52) {
    line.removeAttribute('points')
    return
  }
  let points = ''
  for (let j = 0; j <= 10; j++) {
    const u = j / 10
    const curve = (index === 1 ? -1 : 1) * Math.sin(u * Math.PI) * 0.14
    points += xy(start.x + u * dx - curve * dy, start.y + u * dy + curve * dx) + ' '
  }
  line.setAttribute('points', points)
}
