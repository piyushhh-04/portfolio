// Adapted from the transparent Canvas renderer in VenomButton.tsx.
// All positions are local to the glass. Its containing PDF link stays in the layout.
import { R, canvas, clamp, gauss, glassArtwork, mix, smooth } from './venomArt'

type Pen = CanvasRenderingContext2D
type P = { x: number; y: number }
const { PI, cos, sin, min, max, exp, hypot, atan2, floor, round } = Math
const pt = (x = 0, y = 0): P => ({ x, y })
const along = (a: P, b: P, t: number): P => pt(mix(a.x, b.x, t), mix(a.y, b.y, t))
const dist = (a: P, b: P) => hypot(b.x - a.x, b.y - a.y)
const unit = (x: number, y: number) => {
  const length = hypot(x, y) || 1
  return pt(x / length, y / length)
}
const rotate = (a: P, angle: number) =>
  pt(cos(angle) * a.x - sin(angle) * a.y, sin(angle) * a.x + cos(angle) * a.y)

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
  const { cap, pearl, texW, texH, ground, raised, sw, sh } = glassArtwork(A)
  let dark = document.documentElement.dataset.theme === 'dark'
  const quarter = (R * PI) / 2,
    perimeter = 4 * (A + quarter)
  const mod = (v: number, m: number) => ((v % m) + m) % m
  const wrap = (v: number, m = perimeter) => mod(v + 0.5 * m, m) - 0.5 * m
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

  // A small coverage mask makes the penumbra independent of screen resolution.
  // Only the rectangle occupied by the moving threads is copied on each frame.
  const penumbra = canvas(70, 70)
  const mask = penumbra.getContext('2d')!

  const grow = spring(0.14, 0.72)
  const leanX = spring(0.16, 0.74),
    leanY = spring(0.16, 0.74)
  const tipX = spring(0.22, 0.66),
    tipY = spring(0.22, 0.66)
  let pointerPos = pt(),
    tip = pt(),
    lag = pt(),
    lamp = pt(-A * 0.88, -R)
  let clock = 0,
    idleFor = 0,
    stretch = 0,
    growth = 0
  let mouse = false,
    pointerIn = false,
    held = false
  let turn = 0,
    spin = 0,
    lift = 0,
    lightPower = 0,
    impulse = 0,
    pressure = 0
  type NodeP = P & { r: number }
  type Rope = {
    index: number
    seed: number
    offset: number
    short: boolean

    midX: ReturnType<typeof spring>
    midY: ReturnType<typeof spring>
    weight: number
    radius: number
    lockAt: number
    snapAt: number
    phase: 'idle' | 'growing' | 'bound' | 'snapping'
    age: number
    anchor: number
    velocity: number
    path: NodeP[]
    broken: NodeP[]
    tail: P
  }
  const strands: Rope[] = [-54, -27, -0.4, 27, 54].map((offset, i) => ({
    index: i,
    offset,
    seed: [2.2, 4.41, 0.57, 3.19, 5.6][i],
    short: false,
    midX: spring(0.07 + (i % 3) * 0.025, 0.82),
    midY: spring(0.07 + (i % 3) * 0.025, 0.82),
    weight: [2.65, 2.95, 3.25, 2.7, 2.6][i],
    radius: [1.2, 1.08, 1.42, 1.02, 1.18][i],
    lockAt: [87, 106, 100, 74, 94][i],
    snapAt: [193, 222, 243, 150, 181][i],
    phase: 'idle',
    age: 0,
    anchor: 0,
    velocity: 0,
    path: [],
    broken: [],
    tail: pt(),
  }))
  const smallStrands: Rope[] = [-40, -13, 13, 40].map((offset, i) => ({
    index: strands.length + i,
    offset,
    seed: [0.92, 2.71, 4.14, 5.63][i],
    short: true,
    midX: spring(0.075 + (i % 2) * 0.018, 0.83),
    midY: spring(0.075 + (i % 2) * 0.018, 0.83),
    weight: [1.55, 1.75, 1.48, 1.6][i],
    radius: [0.82, 0.94, 0.78, 0.88][i],
    lockAt: [116, 121, 112, 118][i],
    snapAt: [164, 174, 158, 169][i],
    phase: 'idle',
    age: 0,
    anchor: 0,
    velocity: 0,
    path: [],
    broken: [],
    tail: pt(),
  }))
  const ropes = [...strands, ...smallStrands]
  const hasWeb = () => ropes.some((s) => s.phase === 'bound' || s.phase === 'growing')
  function sample(path: NodeP[], t: number): NodeP {
    const u = clamp(t) * (path.length - 1),
      i = min(floor(u), path.length - 2)
    const a = path[i],
      b = path[i + 1]
    return { x: mix(a.x, b.x, u - i), y: mix(a.y, b.y, u - i), r: mix(a.r, b.r, u - i) }
  }
  // A different release distance for every strand gives the glue hysteresis.
  // Save the last curve so there is no pop if the pointer jumps off the page.
  function release(s: Rope) {
    s.phase = 'snapping'
    s.age = 0
    s.broken = s.path
    s.path = []
    const end = s.broken[s.broken.length - 1] || tip
    s.tail = pt(end.x, end.y)
  }
  function plan(s: Rope, dt: number, canAttach: boolean, gap: number) {
    s.age += dt
    const i = s.index
    let arc = nearArc(tip) + clamp(tip.x / A, -1, 1) * clamp(tip.y / 69, -1, 1) * min(A * 0.36, 15)
    const t = clock * (0.81 + i * 0.06) + s.seed
    const fan = mix(0.75, 1.2, smooth(-13, 42, gap)) * 0.85
    const organic = 2.2
    arc += fan * (s.offset + organic * (3.2 * sin(t) + 2.15 * cos(t * 1.96))) + 2 * sin(1.9 * t)
    if (s.phase === 'snapping' && s.age > 0.19 + 0.014 * i) s.phase = 'idle'
    if (s.phase === 'idle' && canAttach && gap < s.lockAt) {
      s.phase = 'growing'
      s.age = 0
      s.midX.reset(tip.x)
      s.midY.reset(tip.y)
      s.anchor = arc
      s.velocity = 0
    }
    if (s.phase === 'idle' || s.phase === 'snapping') return
    if (!canAttach || gap > s.snapAt) {
      release(s)
      return
    }
    const duration = 0.125 + i * 0.015
    if (s.age >= duration) s.phase = 'bound'
    const rate = 19 + 0.9 * i
    // Critically damped arc-length spring, integrated analytically.
    const difference = wrap(s.anchor - arc)
    const v = s.velocity + rate * difference
    const decay = exp(-dt * rate)
    s.anchor = arc + (difference + v * dt) * decay
    s.velocity = (s.velocity - v * rate * dt) * decay
    const rootPoint = rim(s.anchor, 6.55 + 0.45 * sin(t * 0.74))
    const n = normal(rootPoint)
    const dir = unit(tip.x - rootPoint.x, tip.y - rootPoint.y)
    const side = pt(-dir.y, dir.x)
    const grip = s.short
      ? pt(1.8 * sin(s.seed * 2), 1.8 * cos(s.seed * 2))
      : rotate(pt((i - 2) * 3.2, [4.5, 8, 3, 8.4, 1.9][i]), turn)
    let end: P
    if (s.short) {
      const shortReach = min(dist(rootPoint, tip), 31 + 9 * (0.5 + 0.5 * sin(t * 1.3)))
      const heading = rotate(dir, 0.16 * sin(t + s.seed))
      end = pt(
        rootPoint.x + heading.x * shortReach + grip.x,
        rootPoint.y + heading.y * shortReach + grip.y,
      )
    } else {
      end = pt(tip.x + grip.x, tip.y + grip.y)
      if (!mouse) end = tip
    }
    const len = dist(rootPoint, end)
    const stress = smooth(40, s.snapAt + 20, len)
    const pull = clamp(
      (lag.x - tip.x) * side.x + (lag.y - tip.y) * side.y,
      -min(67, len * 0.68),
      min(67, len * 0.68),
    )
    const delay = (1.04 - 0.34 * sin(i * 2.5)) * (1 - 0.42 * stress)
    const flex = (1 - stress * 0.78) * min(len * 0.16, 11.5)
    const arch = flex * (sin(t * 1.4) * 0.94 + 0.35 * cos(2.7 * t) + s.offset * 0.014)
    const bulge = clamp(0.08 * len, 1.1, 8.3) * (1 - stress * 0.83)
    const bounceAge = max(0, s.age - i * 0.021)
    const bounce = (s.short ? 3 : 2.35) * sin(bounceAge * 20) * exp(-bounceAge * 5.2)

    // The grip stays under the finger. The HTML tip and independent Bézier
    // springs move the body of each thread, including when the hand reverses.
    const center = along(rootPoint, end, 0.5)
    const sag = 37 * (R / 44) * (1 - stretch) * smooth(0, R, len)
    const dx = s.midX.step(center.x + (lag.x - tip.x) / 2, dt) - center.x
    const dy = s.midY.step(center.y + (lag.y - tip.y) / 2 + sag, dt) - center.y
    const bend = min(1, (len * 0.68) / (hypot(dx, dy) || 1))
    // Keep the reference gauge at rest. Slack gathers a thicker bead of
    // liquid in a moving thread and thins again as the pull goes taut.
    const weight = smooth(0, R, dist(tip, lag)) * (1 - stress)
    const gauge =
      mix(
        s.radius * (1 - 0.39 * stress) * (0.86 + 0.17 * smooth(-11, 15, gap)),
        s.weight * (1 - stretch * 0.65),
        weight,
      ) * growth
    const N = clamp(Math.ceil(len * 0.33), 21, 68)
    const path: NodeP[] = []
    for (let j = 0; j <= N; j++) {
      const u = j / N
      const bow = sin(PI * u)
      const kink = flex * (0.34 * sin(6.6 * u + 1.9 * t) + 0.13 * cos(10 * u - 3 * t))
      const wave =
        bow * (arch + kink + pull * delay * (0.68 + 0.4 * u) + bounce) * smooth(0, 7, len * u)
      const flare = (1 - u) * bow * (s.short ? 1.5 : 1.9) * bulge

      const bezier = 2 * u * (1 - u) * bend
      const x = mix(rootPoint.x, end.x, u) + bezier * dx + side.x * wave + n.x * flare
      const y =
        mix(rootPoint.y, end.y, u) +
        bezier * dy +
        side.y * wave +
        n.y * flare +
        bow * (1 - stress) * 1.5
      const radius =
        gauge *
          (0.94 +
            0.077 * cos(8 * u + t) +
            0.066 * sin(26 * u - 2.7 * t) +
            0.061 * cos(u * len * 0.73 + t) +
            0.033 * sin(55 * u + 2.8 * t)) +
        (s.short ? 2.3 : 2.8) * exp(-max(0, u * len - 4) / 4.4) +
        (s.short ? 1.45 : 1.75) * exp((-(1 - u) * len) / 6) +
        0.18 * gauss((u - 0.31 - 0.17 * sin(t)) / 0.039)
      path.push({ x, y, r: radius })
    }
    s.path = path
  }

  // Draw a liquid cylinder as a tapered ribbon. The two flanks receive
  // separate cool and warm reflections and fine, broken specular streaks.
  type Strand = { path: NodeP[]; seed: number; silk: boolean }
  const drawList: Strand[] = []
  function segment(path: NodeP[], start: number, end: number, taperFront: boolean) {
    const count = max(4, round((end - start) * path.length))
    const line: NodeP[] = []
    for (let i = 0; i <= count; i++) {
      const f = i / count,
        p = sample(path, mix(start, end, f))
      p.r *= 0.065 + 0.935 * smooth(0, 0.36, taperFront ? f : 1 - f)
      line.push(p)
    }
    return line
  }
  function collect(s: Rope) {
    if (s.phase === 'idle') return
    const seed = s.seed
    const add = (path: NodeP[], silk = false) => drawList.push({ path, seed, silk })
    if (s.phase === 'bound') {
      add(s.path)
      return
    }
    if (s.phase === 'growing') {
      const f = smooth(0.007, 0.125 + s.index * 0.015, s.age)
      if (f < 0.01 || s.path.length < 2) return
      add(segment(s.path, 0, f, false))
      return
    }
    if (s.broken.length < 2) return
    const time = s.age / (0.19 + 0.014 * s.index),
      shrink = (1 - time) ** 2
    if (shrink < 0.02) return
    const where = 0.45 + 0.16 * cos(seed)
    const base = segment(s.broken, 0, where * shrink, false)
    const toe = segment(s.broken, 1 - (1 - where) * shrink, 1, true)
    for (let k = 0; k < base.length; k++) {
      const f = k / (base.length - 1)
      base[k].x += f * sin(PI * time) * sin(seed) * 7
      base[k].y += f * sin(PI * time) * cos(seed) * 8
      base[k].r *= 1 - time * 0.71
    }
    add(base)
    if (dist(s.tail, tip) < 195 && (pointerIn || held)) {
      for (let k = 0; k < toe.length; k++) {
        const f = k / (toe.length - 1)
        toe[k].x +=
          (tip.x - s.tail.x) * (0.86 + 0.14 * f) + 5 * (1 - f) * sin(9 * time + seed) + f * 2.7
        toe[k].y +=
          (tip.y - s.tail.y) * (0.86 + 0.14 * f) + 5 * (1 - f) * cos(8 * time + seed) + f * 6.1
        toe[k].r *= 1 - time * 0.71
      }
      add(toe)
    }
  }

  // Thin wet bridges connect neighboring strands close to the base. They
  // stretch, neck down and disappear when the two parent threads separate.
  function capillaries(gap: number) {
    if (gap < 6) return
    const strength = smooth(6, 32, gap) * (1 - smooth(96, 172, gap))
    for (let i = 0; i < strands.length - 1; i++) {
      const a = strands[i],
        b = strands[i + 1]
      if (a.phase !== 'bound' || b.phase !== 'bound') continue
      const seed = a.seed
      const phase = 1.45 * clock + seed
      const t = 0.135 + 0.055 * sin(phase) + 0.035 * i
      const p = sample(a.path, t),
        q = sample(b.path, t + 0.052 * cos(phase))
      const f = strength * smooth(34, 9, dist(p, q)) * (0.8 + 0.2 * sin(phase))
      if (f < 0.05) continue
      const path: NodeP[] = []
      for (let j = 0; j <= 12; j++) {
        const u = j / 12,
          v = along(p, q, u)
        const lift = sin(u * PI) * (0.4 * sin(15 * u + phase) - 2.8 + 1.6 * cos(phase))
        const dir = unit(tip.x - v.x, tip.y - v.y)
        path.push({
          x: v.x + dir.x * lift,
          y: v.y + dir.y * lift,
          r: f * (0.12 + 0.48 * (2 * u - 1) ** 6 + 0.06 * cos(19 * u + phase)),
        })
      }
      drawList.push({ path, seed, silk: true })
    }
  }
  const webLinks = [
    { a: 0, b: 5, at: 0.22, bt: 0.76, seed: 1.7, rate: 1.15 },
    { a: 1, b: 6, at: 0.28, bt: 0.69, seed: 4.3, rate: 0.92 },
    { a: 3, b: 7, at: 0.31, bt: 0.74, seed: 2.8, rate: 1.31 },
    { a: 4, b: 8, at: 0.24, bt: 0.81, seed: 5.1, rate: 1.04 },
  ] as const
  function webJoins(gap: number) {
    const reach = 1 - smooth(112, 190, gap)
    if (reach < 0.01) return
    for (const link of webLinks) {
      const a = ropes[link.a],
        b = ropes[link.b]
      if (a.phase !== 'bound' || b.phase !== 'bound') continue
      const phase = clock * link.rate + link.seed
      const pulse = (0.32 + 0.68 * max(0, sin(phase)) ** 1.7) * reach
      if (reach < 0.035) continue
      const p = sample(a.path, link.at + 0.025 * sin(phase * 0.83))
      const q = sample(b.path, link.bt + 0.025 * cos(phase * 0.71))
      const span = dist(p, q)
      if (span < 3 || span > 46) continue
      const side = unit(q.x - p.x, q.y - p.y)
      const lift = (2.2 + 1.2 * sin(phase * 1.37)) * pulse
      const joint = pt(
        (p.x + q.x) / 2 - side.y * lift,
        (p.y + q.y) / 2 + side.x * lift,
      )
      for (const [start, end, offset] of [
        [p, joint, 0],
        [q, joint, 1.8],
      ] as const) {
        const path: NodeP[] = []
        const bend = 1.4 * sin(phase + offset) * pulse
        for (let j = 0; j <= 8; j++) {
          const u = j / 8
          path.push({
            x: mix(start.x, end.x, u) - side.y * sin(PI * u) * bend,
            y: mix(start.y, end.y, u) + side.x * sin(PI * u) * bend,
            r: pulse * (0.17 + 0.28 * sin(PI * u)),
          })
        }
        drawList.push({ path, seed: link.seed + offset, silk: true })
      }
    }
  }
  // Project each ribbon onto the ground. The tip and root have different
  // heights, and the shadow widens across the free span between them.
  function shadowWeb() {
    if (!drawList.length) return
    g.save()
    g.lineCap = g.lineJoin = 'round'
    const ox = 11 + lift * 8,
      oy = 14 + lift * 9
    const soft = new Path2D(),
      core = new Path2D()
    let left = Infinity,
      right = -Infinity,
      top = Infinity,
      bottom = -Infinity
    for (const { path, silk } of drawList) {
      if (silk) continue
      const count = path.length
      const d = dist(path[0], path[count - 1])
      const factor = clamp(d / 58, 0.37, 1)
      const s: P[] = []
      for (let j = 0; j < count; j++) {
        const p = path[j],
          u = j / (count - 1)
        const h = (1 - 0.13 * sin(PI * u) + 0.08 * u) * smooth(-0.11, 0.43, u)
        const x = p.x + ox * h * factor
        const y = p.y + oy * h * factor
        s.push(pt(x, y))
        left = min(left, x)
        right = max(right, x)
        top = min(top, y)
        bottom = max(bottom, y)
        if (!j) soft.moveTo(x, y)
        else soft.lineTo(x, y)
      }
      for (let k = 0; k < count * 2; k++) {
        const j = k < count ? k : 2 * count - 1 - k
        const r = path[j].r * (k < count ? 1 : -1) * 0.91
        const a = s[max(0, j - 1)],
          b = s[min(count - 1, j + 1)]
        const n = unit(a.y - b.y, b.x - a.x)
        const x = s[j].x + r * n.x,
          y = s[j].y + r * n.y
        if (k === 0) core.moveTo(x, y)
        else core.lineTo(x, y)
      }
      core.closePath()
    }
    if (!Number.isFinite(left)) {
      g.restore()
      return
    }
    const ratio = 0.54
    const x0 = floor(left * ratio) - 5,
      y0 = floor(top * ratio) - 5
    const w = Math.ceil(right * ratio) - x0 + 5,
      h = Math.ceil(bottom * ratio) - y0 + 5
    if (w > penumbra.width) penumbra.width = Math.ceil(w / 32) * 32
    if (h > penumbra.height) penumbra.height = Math.ceil(h / 32) * 32
    mask.setTransform(1, 0, 0, 1, 0, 0)
    mask.clearRect(0, 0, w, h)
    mask.setTransform(ratio, 0, 0, ratio, -x0, -y0)
    mask.fillStyle = 'rgba(12,10,9,.88)'
    mask.lineJoin = mask.lineCap = 'round'
    mask.lineWidth = 4.85
    mask.strokeStyle = 'rgba(12,10,9,.34)'
    mask.stroke(soft)
    mask.fill(core)
    g.globalAlpha = 0.289
    g.drawImage(penumbra, 0, 0, w, h, x0 / ratio, y0 / ratio, w / ratio, h / ratio)
    g.restore()
  }
  function tube(s: Strand) {
    const path = s.path,
      n = path.length,
      seed = s.seed
    if (n < 2) return
    const perp: P[] = []
    for (let j = 0; j < n; j++) {
      const prev = path[max(0, j - 1)],
        next = path[min(n - 1, j + 1)]
      const t = unit(prev.y - next.y, next.x - prev.x)
      perp.push(pt(t.x * path[j].r, t.y * path[j].r))
    }
    const band = (left: number, right: number, color: string) => {
      g.fillStyle = color
      g.beginPath()
      for (let j = 0; j < n; j++)
        g.lineTo(path[j].x + perp[j].x * left, path[j].y + perp[j].y * left)
      for (let j = n - 1; j >= 0; j--)
        g.lineTo(path[j].x + perp[j].x * right, path[j].y + perp[j].y * right)
      g.closePath()
      g.fill()
    }
    band(-1, 1, dark ? '#dce5f3' : '#050507')
    if (s.silk) return
    band(-0.86, -0.53, dark ? '#99afc9' : '#272832')
    band(0.62, 0.83, dark ? '#a1a8b5' : '#282325')
    band(-0.27, 0.35, dark ? '#f5f8ff' : '#0b0a10')
    const a = path[0],
      b = path[n - 1]
    const grad = g.createLinearGradient(a.x, a.y, b.x, b.y)
    for (let i = 0; i <= 12; i++) {
      const m = i / 12,
        k = m * 12.4 + clock * 1.85 + seed
      const strength = 0.04 + 0.82 * (0.5 + 0.5 * sin(k + 0.64 * sin(k * 2.3))) ** 4
      grad.addColorStop(m, (dark ? 'rgba(255,255,255,' : 'rgba(221,229,250,') + strength + ')')
    }
    g.fillStyle = grad
    g.beginPath()
    for (let j = 0; j < n; j++) g.lineTo(path[j].x - perp[j].x * 0.7, path[j].y - perp[j].y * 0.7)
    for (let j = n - 1; j >= 0; j--)
      g.lineTo(path[j].x - perp[j].x * 0.41, path[j].y - perp[j].y * 0.41)
    g.fill()
    g.lineCap = 'round'
    for (let j = 1; j < n - 1; j++) {
      const k = (j / n) * 37 + seed * 17.7 - clock * 1.36
      const e = 0.5 + 0.5 * sin(k + 0.81 * sin(k * 2.4))
      if (e < 0.715) continue
      const o = sin(seed * 8 + j * 2.24) > 0.39 ? 0.68 : -0.51
      const p = path[j],
        q = path[j + 1]
      const dash = 0.22 + 0.57 * (0.5 + 0.5 * cos(j * 3.61 + seed))
      g.lineWidth = clamp(p.r * (0.19 + 0.17 * dash), 0.22, 0.77)
      g.strokeStyle = 'rgba(244,246,255,' + 0.98 * smooth(0.715, 0.94, e) + ')'
      g.beginPath()
      g.moveTo(p.x + perp[j].x * o, p.y + perp[j].y * o)
      g.lineTo(mix(p.x, q.x, dash) + perp[j].x * o, mix(p.y, q.y, dash) + perp[j].y * o)
      g.stroke()
    }
  }

  function glass(gap: number) {
    g.save()
    g.translate(0, reduced ? 0 : pressure * 1.4)
    const squash = reduced ? 1 : 1 - pressure * 0.039 + impulse * 0.014
    g.scale(squash, squash)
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
    for (const s of ropes) {
      if (!s.path.length || s.phase === 'idle' || s.phase === 'snapping') continue
      const a = rim(s.anchor, 0.9),
        n = normal(a)
      const amount = smooth(-8, 12, gap) * smooth(0, 0.13, s.age)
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
    g.restore()
  }

  let z = 1,
    px = 1
  const reach = max(...ropes.map((s) => s.snapAt))
  const catchRadius = max(...ropes.map((s) => s.lockAt))

  function paint(dt: number, first = false) {
    const gap = edge(pointerPos)
    const active = pointerIn && !reduced
    const pulling = active && gap <= reach && (hasWeb() || gap < catchRadius)
    stretch = pulling ? min(hypot(pointerPos.x, pointerPos.y) / 320, 1) : 0
    growth = clamp(grow.step(+pulling, dt), 0, 1.3)
    const lx = leanX.step(pointerPos.x * stretch * 0.12, dt)
    const ly = leanY.step(pointerPos.y * stretch * 0.14, dt)
    const sx = 1 + growth * stretch * 0.05,
      sy = 1 - growth * stretch * 0.04
    // Transform the grip back into glass coordinates. Moving the button and the
    // web together keeps the roots buried in the rim and the tip on the cursor.
    tip = pt((pointerPos.x - lx) / sx, (pointerPos.y - ly) / sy)
    lag = pt(tipX.step(tip.x, dt), tipY.step(tip.y, dt))
    const proximity = active ? 1 - smooth(12, 186, gap) : 0
    const target = active ? tip : pt(-A * 0.88, -R)
    const ease = (r: number) => (first || reduced ? 1 : 1 - exp(-dt * r))
    lamp = along(lamp, target, ease(14.7))

    for (const s of ropes) plan(s, dt, active, gap)
    const bound = hasWeb()
    const hand = bound || (active && gap < 1)
    const show = active && mouse && (hand || gap < 186)
    link.toggleAttribute('data-venom-cursor', show)
    link.toggleAttribute('data-pulling', bound && gap > 0)
    const roll = hand
      ? clamp((tip.x - lag.x) * 0.008, -0.32, 0.32) +
        clamp(tip.x / 87, -1, 1) * (0.16 + 0.13 * clamp(tip.y / 69, -1, 1)) +
        0.018 * sin(clock * 3.17)
      : 0
    if (first) turn = roll
    const shiftAngle = turn - roll,
      omega = 24
    const vel = spin + omega * shiftAngle
    turn = roll + (shiftAngle + dt * vel) * exp(-omega * dt)
    spin = (spin - dt * omega * vel) * exp(-omega * dt)
    lightPower = mix(lightPower, max(proximity, bound ? 0.53 : 0), ease(14))
    lift = mix(lift, active ? (1 - smooth(-3, 98, gap)) * 0.96 : 0, ease(12))
    pressure = mix(pressure, held ? 1 : 0, ease(35))
    impulse = max(0, impulse - dt * 3.1)
    drawList.length = 0

    if (!reduced && !first) {
      for (const s of ropes) collect(s)
      capillaries(gap)
      if (bound) webJoins(gap)
    }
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
    g.globalAlpha = 1
    shadowWeb()
    for (const thread of drawList) tube(thread)

    if (bound && gap > 0) {
      const drop = 5.2 * smooth(0, 8, gap)
      g.save()
      g.translate(tip.x, tip.y)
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
    glass(gap)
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
    if (hasWeb() || held || idleFor < 0.99) frame = requestAnimationFrame(tick)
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
    lightPower = lift = pressure = impulse = turn = spin = 0
    pointerPos = pt()
    for (const s of [leanX, leanY, tipX, tipY, grow]) s.reset()
    for (const strand of ropes) {
      strand.phase = 'idle'
      strand.path = []
      strand.broken = []
    }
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
    // A transparent, pointer-inert stage extends far enough for the longest
    // strand, its drop shadow and the hand, without enlarging the link.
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
      for (const s of ropes) {
        if (s.phase === 'bound' || s.phase === 'growing') release(s)
      }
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
