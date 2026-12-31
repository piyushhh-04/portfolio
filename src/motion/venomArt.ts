// Procedural glass and cursor artwork from VenomButton.tsx, using its transparent scene.
// Bake both finishes in one pass so the portfolio's theme switch can repaint instantly.
type Pen = CanvasRenderingContext2D
const { cos, sin, min, max, exp, sqrt, hypot, round } = Math
export const R = 29.7
const q = 4
export const clamp = (x: number, a = 0, b = 1) => min(b, max(a, x))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export const gauss = (x: number) => exp(-x * x)
export const canvas = (w = 1, h = 1) => {
  const c = document.createElement('canvas')
  c.width = Math.ceil(w)
  c.height = Math.ceil(h)
  c.setAttribute('aria-hidden', 'true')
  return c
}
export function glassArtwork(A: number) {
  const B = A + R
  // The cap is shaded once at high resolution. Its nested distance contours are
  // the outer meniscus, bevel, inner lens and the thin reflected studio lamps.
  const texW = Math.ceil(B) + 2,
    texH = 32
  const cap = canvas(2 * texW * q, 2 * texH * q)

  const pearl = canvas(cap.width, cap.height)
  function makeCap() {
    const ctx = cap.getContext('2d')!
    const img = ctx.createImageData(cap.width, cap.height),
      pixels = img.data

    const silverImage = ctx.createImageData(cap.width, cap.height)
    const silverPixels = silverImage.data
    for (let j = 0, i = 0; j < cap.height; j++) {
      const y = (j + 0.5) / q - texH
      for (let k = 0; k < cap.width; k++, i += 4) {
        const x = (k + 0.5) / q - texW
        const dx = x - clamp(x, -A, A),
          len = hypot(dx, y),
          d = R - len
        if (d < -0.16) continue
        const nx = dx / (len || 1),
          ny = y / (len || 1),
          u = x / B
        const pane = R - hypot(x - clamp(x, -A + 1, A - 1), y + 0.7)
        const face = smooth(11.9, 13.4, pane)
        const dark = 0.46
        const air = 0.72 + dark * 0.28
        const side = clamp(-nx * 0.87 - ny * 0.45)
        const skylight = (smooth(0.86, -0.89, u) * 0.58 + 0.42) * smooth(8, -19, y)
        const silver = clamp(nx * 0.83 + ny * 0.41)
        const panelTop = -17.3 + 2.7 * cos(u * 1.77) - 2.15 * gauss((x + A - 2) / 15)
        const board = 1 - smooth(-0.55, 0.45, y - panelTop)
        const ceiling = smooth(-1.1, -0.45, u) * smooth(0.95, 0.43, u)
        const reflection = smooth(-2, 3, x * 0.47 - y + 10) * 0.88 + 0.12
        const tint = smooth(17, -11, y) * 0.5 + 0.5
        const edgeFromLeft = x + A
        const fan = gauss((edgeFromLeft + 16 - 0.12 * y) / 7.4) * gauss((y + 1) / 16)
        let value = 1.2 + 1.8 * skylight + 1.8 * smooth(4, -19, y)
        value += 1.8 * gauss((d - 1.5) / 1.5) + 1.2 * gauss((d - 5) / 2)
        value += face * (4 + dark * (9 + 29 * reflection * tint) + 6 * smooth(22, -11, y))
        value += board * ceiling * gauss((y + 20) / 6.1) * (5 + 15 * smooth(27, -30, x))
        let cool = 0,
          warm = 0
        // A bent, soft rectangle reflected by the top-left shoulder.
        cool += gauss((d - 9.4) / 3.65) * side * 44 * smooth(20, -14, y) * smooth(12, -21, x)
        cool += gauss((d - 7.6) / 3.35) * skylight * gauss((edgeFromLeft - 4) / 26) * 29
        cool +=
          smooth(4.2, 4.88, d) *
          smooth(11, 10.1, d) *
          gauss((edgeFromLeft + 9) / 23) *
          smooth(-2, -17, y) *
          17
        cool += gauss((d - 6) / 1.4) * skylight * gauss((edgeFromLeft - 13) / 27) * 12
        cool += gauss((edgeFromLeft + 11 - y * 0.13) / 8.5) * gauss((y + 14) / 10) * 37
        cool += gauss((edgeFromLeft + 9) / 11) * gauss((y + 11) / 3.7) * 13
        value += fan * 16 + gauss((edgeFromLeft + 4 - 0.32 * y) / 3.6) * gauss((y + 5) / 16) * 10
        warm += fan * 20 + gauss((edgeFromLeft + 11 - 0.16 * y) / 1.25) * gauss((y + 2) / 12) * 15
        // The return glint curves up around the lower right corner.
        warm +=
          silver *
          (42 * gauss((d - 6.8) / 4.1) + 27 * gauss((d - 4.8) / 2.3)) *
          smooth(-13, 5, y) *
          smooth(A - 24, A + 18, x)
        warm += gauss((d - 2.8) / 1.43) * smooth(2, 28, y) * gauss((x - A + 4) / 27) * 16
        value +=
          gauss((d - 2.0) / 0.64) * silver * 52 * smooth(-12, 10, y) * smooth(A - 10, A + 22, x)
        value +=
          gauss((d - 1.22) / 0.51) * silver * 70 * smooth(-6, 15, y) * smooth(A - 14, A + 21, x)
        const diffuse = value
        // Crisp grazing reflectance is broken in places by the environment.
        const thin = gauss((d - 0.93) / 0.42),
          lowerLine = gauss((d - 1.91) / 0.34)
        const left = gauss((edgeFromLeft + 16) / 10.0) * smooth(-2, -21, y)
        const strip = smooth(-49, -39, x) * smooth(B * 0.86, -A * 0.46, x) * smooth(-18, -28, y)
        const topRight = smooth(0.14, 0.93, nx) * smooth(3, -22, y)
        const shine =
          thin * (9 + 241 * left + 204 * strip + 198 * topRight) +
          lowerLine * (93 * left + 112 * strip)
        value += shine * air
        value += gauss((d - 0.29) / 0.28) * (12 + 49 * skylight + 19 * silver)
        value +=
          gauss((d - 3.17) / 0.34) *
          (213 * gauss((y + 16) / 5.1) * smooth(0.68, 0.82, nx) +
            104 * gauss((y + 13) / 7) * smooth(-0.61, -0.88, nx))
        cool += gauss((d - 2.95) / 0.54) * skylight * gauss((edgeFromLeft - 4) / 26) * 47
        value += gauss((edgeFromLeft + 18.85) / 2.6) * gauss((y + 21.37) / 1.35) * 74
        value += gauss((edgeFromLeft + 18.9) / 0.75) * gauss((y + 21.35) / 0.7) * 131
        value += gauss((d - 3.35) / 0.54) * smooth(0.78, 0.94, nx) * gauss((y + 6.5) / 1.67) * 159
        value += gauss((d - 9.2) / 0.34) * smooth(0.74, 0.93, nx) * gauss((y + 5) / 1.1) * 82
        value += gauss((d - 1.7) / 0.46) * smooth(0.7, 0.95, nx) * gauss((y - 6) / 6) * 117
        // Tangential streaks from narrow white and amber softboxes.
        value += gauss((d - 1.35) / 0.24) * smooth(0.26, 0.83, nx) * smooth(0, -6, y) * 96
        value += gauss((d - 3.5) / 0.24) * smooth(0.58, 0.89, nx) * smooth(-9, -13, y) * 151
        value +=
          gauss((d - 1.25) / 0.26) * gauss((edgeFromLeft - 12) / 21) * smooth(-6, -19, y) * 104
        value +=
          gauss((d - 4.75) / 0.4) * gauss((edgeFromLeft + 13) / 2.55) * smooth(-4, -14, y) * 74
        warm += gauss((d - 2.7) / 0.58) * gauss((x - A - 21) / 7.5) * smooth(-1, 14, y) * 66
        warm += gauss((d - 8.85) / 3.46) * smooth(-2, 14, y) * gauss((x - A - 13) / 8) * 13
        const bloom = gauss((edgeFromLeft + 12.8) / 6.2) * gauss((y + 12.1) / 4.3)
        value += bloom * 23
        const f = 1 - 0.36 * smooth(0.45, -0.1, d)
        cool *= air
        warm *= dark
        pixels[i] = (value + 0.78 * cool + 1.04 * warm) * f
        pixels[i + 1] = (value + 0.887 * cool + 0.947 * warm) * f
        pixels[i + 2] = (value + cool + 0.83 * warm) * f
        pixels[i + 3] = 255 * clamp(0.5 + d * q)

        // Reflect the same room in white glass. The dark bands beside the
        // lamps leave contrast for the fine rim lights and the two softboxes.
        const top = smooth(7, -15, y)
        const keyShade = gauss((edgeFromLeft + 13) / 15) * gauss((y + 13) / 9)
        const bevel =
          (13 + 25 * top) * gauss((d - 7.5) / 5) +
          (37 + 51 * top) * gauss((d - 3.75) / 1.39) +
          (38 + 83 * top) * gauss((d - 1.69) / 1.25)
        const specular = value - diffuse
        const white =
          251 -
          1.26 * diffuse +
          0.94 * specular -
          0.24 * cool -
          0.23 * warm -
          bevel -
          129 * keyShade -
          76 * silver * gauss((d - 6) / 2.6) -
          5 * top +
          6 * face
        const cast = (255 - white) * 0.06
        silverPixels[i] = (white - cast + 0.78 * cool + 1.04 * warm) * f
        silverPixels[i + 1] = (white - 0.4 * cast + 0.887 * cool + 0.947 * warm) * f
        silverPixels[i + 2] = (white + 0.44 * cast + cool + 0.83 * warm) * f
        silverPixels[i + 3] = pixels[i + 3]
      }
    }
    ctx.putImageData(img, 0, 0)

    pearl.getContext('2d')!.putImageData(silverImage, 0, 0)
  }
  makeCap()
  // Cache the penumbra. The second cast is for the extra lift when hovering.
  const sw = Math.ceil(A) + 132,
    sh = 125
  function shadow(lift: number) {
    // Integrate soft occlusion directly in float precision. Repeated faint
    // alpha stamps would vanish on platforms that quantize them to 8 bits.
    const density = 1.65
    const layer = canvas(sw * 2 * density, sh * 2 * density)
    const ctx = layer.getContext('2d')!
    const img = ctx.createImageData(layer.width, layer.height)
    const data = img.data
    for (let j = 0, k = 0; j < layer.height; j++) {
      const y = (j + 0.5 - layer.height * 0.5) / density
      for (let i = 0; i < layer.width; i++, k += 4) {
        const x = (i + 0.5 - layer.width * 0.5) / density
        const penumbra = (dx: number, dy: number, soft: number, inset = 0) => {
          const v = max(0, Math.abs(x - dx) - A)
          const u = y - dy
          const sd = sqrt(v * v + u * u) - R + inset
          return 1 / (1 + exp((1.765 * sd) / soft))
        }
        let tr = 1
        tr *= 1 - 0.16 * penumbra(0, 0, 22, -7)
        tr *= 1 - 0.32 * penumbra(0, 0, 9)
        tr *= 1 - 0.34 * penumbra(0, 0, 3.75)
        tr *= 1 - 0.212 * penumbra(11 + 11 * lift, 14 + 12 * lift, 1.1 + lift, 1.15)
        tr *= 1 - 0.136 * penumbra(5 + 4 * lift, 6 + 6 * lift, 4.2)
        data[k] = 14
        data[k + 1] = 13
        data[k + 2] = 13
        data[k + 3] = 255 * (1 - tr) * smooth(sw, sw - 14, Math.abs(x))
      }
    }
    ctx.putImageData(img, 0, 0)
    return layer
  }
  const ground = shadow(0),
    raised = shadow(1)

  // Bake the white glass's reflected light once, outside the moving canvas.
  const halo = canvas(sw * 2, sh * 2)
  const glow = halo.getContext('2d')!
  glow.shadowColor = 'rgba(218,230,255,0.32)'
  glow.shadowOffsetX = sw * 2
  for (const blur of [12, 42]) {
    glow.shadowBlur = blur
    glow.drawImage(pearl, -sw - texW, sh - texH, texW * 2, texH * 2)
  }

  return { cap, pearl, texW, texH, ground, raised, halo, sw, sh }
}

// The two résumé links share the same enamel pointer stamps.
let badges: ReturnType<typeof makeBadges> | undefined
export function cursorArtwork() {
  return (badges ??= makeBadges())
}
function makeBadges() {
  const stamp = (make: (ctx: Pen) => void, w: number, h: number, density: number) => {
    const image = canvas(w * 2 * density, h * 2 * density)
    const ctx = image.getContext('2d')!
    ctx.setTransform(density, 0, 0, density, image.width / 2, image.height / 2)
    make(ctx)
    return image
  }
  const finger = new Path2D(
    'M-3.5 17.4V4Q-3.5 .45 .15 .45Q3.8 .45 3.8 4V10H5V8.8H10V10H11.8V11.6H13.3V10.2H17.5V11.5H19.2V13.3H21V12.4H24.1V13.7H26V16H27.2V24.5H26V28.5H24V31H22V34.3H21V38.1H.1V35H-1.8V33H-4V30.8H-6V28.6H-8V26.1H-10V23H-12.1V19.2Q-12.1 15.9-8.7 15.9H-6.7V17.4Z',
  )
  const joints = new Path2D(
    'M-3.4 16V21.5M3.9 9.7V14.25M11.5 11V15.4M19.2 12.5V16.5M4 24.3V31.2M10.2 23V31.2M16.3 23.7V31.4M1.3 34.8H20.8',
  )
  const arrow = new Path2D('M.8 1.9L.8 34.8L8.55 27.6L14.4 40.35L19.9 37.94L14.18 25.25H25.03Z')
  function pointerBadge(hand: boolean) {
    return stamp(
      (c) => {
        const shape = hand ? finger : arrow
        const color = c.createLinearGradient(-4, 0, 11, 40)
        color.addColorStop(0, hand ? '#f5f5f3' : '#1a1a1b')
        color.addColorStop(0.62, hand ? '#fcfcfc' : '#121214')
        color.addColorStop(1, hand ? '#d1d1ce' : '#303035')
        c.lineJoin = hand ? 'round' : 'miter'
        c.lineCap = 'round'
        c.strokeStyle = hand ? '#080808' : '#303033'
        c.lineWidth = hand ? 3.8 : 2.8
        c.stroke(shape)
        c.fillStyle = color
        c.fill(shape)
        c.lineWidth = hand ? 2.05 : 2.1
        c.strokeStyle = hand ? '#0b0a0c' : '#f7f7f6'
        c.stroke(shape)
        if (!hand) return
        c.strokeStyle = '#131315'
        c.stroke(joints)
        c.lineWidth = 0.43
        c.strokeStyle = 'rgba(245,247,255,.25)'
        c.stroke(joints)
        c.save()
        c.clip(shape)
        c.lineWidth = 3.2
        c.strokeStyle = '#060608'
        c.stroke(shape)
        c.lineWidth = 1
        c.strokeStyle = '#28282b'
        c.stroke(shape)
        c.restore()
        // Curved pinlights on the raised ridges of the glove.
        c.strokeStyle = '#050507'
        c.lineWidth = 2.6
        c.stroke(
          new Path2D(
            'M-3.4 5.7L3.75 5.7M-3.4 10.8L3.75 10.8M4.1 13.35L11 13.35M12.3 14.7H18.7M19.3 16.2H26M-11.6 21.1L-5.7 18.3',
          ),
        )
        c.lineWidth = 0.9
        c.strokeStyle = 'rgba(248,251,255,.85)'
        c.stroke(
          new Path2D(
            'M-2.1 2.35Q-.7 .47 1.5 1.63 M-1.9 5.2L1.15 5.3 M-2.65 10.5L.51 10.5 M5.1 9.12L8.45 9.1 M13 10.5L15.95 10.5 M21 12.63L23.5 12.7 M5.8 12.9H9.3 M13.41 14.28H16.88 M21 15.6H24 M-11.19 18.57Q-10.2 16.1-8.3 16.46 M-10.8 20.8L-8.2 19.51 M3 34.8H7.47M11 34.8H14.2 M25.6 18.3V20',
          ),
        )
      },
      37,
      50,
      q,
    )
  }
  const glove = pointerBadge(true),
    pointer = pointerBadge(false)
  // Use the cursor's linework as a height map. A narrow key light rolls over
  // the black ridges while the inside of the hand stays milky white.
  function enamel(badge: HTMLCanvasElement) {
    const ctx = badge.getContext('2d')!
    const w = badge.width,
      h = badge.height
    const image = ctx.getImageData(0, 0, w, h),
      data = image.data
    const relief = new Float32Array(w * h)
    for (let i = 0; i < relief.length; i++) {
      relief[i] = (1 - data[i * 4] / 255) * (data[i * 4 + 3] / 255)
    }
    const step = max(1, round(q * 0.69))
    for (let y = step; y < h - step; y++) {
      for (let x = step; x < w - step; x++) {
        const i = y * w + x
        if (relief[i] < 0.35) continue
        const h0 = relief[i + step] - relief[i - step],
          v = relief[i + w * step] - relief[i - w * step]
        const nx =
          h0 * 0.9 +
          0.36 *
            (relief[i + step * w + step] +
              relief[i - step * w + step] -
              relief[i + step * w - step] -
              relief[i - step * w - step])
        const ny =
          v * 0.9 +
          0.36 *
            (relief[i + step * w + step] +
              relief[i + step * w - step] -
              relief[i - step * w + step] -
              relief[i - step * w - step])
        const angle = 0.54 * nx + 0.84 * ny
        const k = 1 + 0.19 * sin((x * 1.7) / q + (y * 1.4) / q) + 0.05 * sin(x * 0.8)
        const a = 0.26 + 0.26 * sin((x * 0.31) / q + (y * 0.24) / q) ** 2
        const power =
          (115 * gauss((angle - 1.49) / 0.45) + 33 * gauss((angle + 1.23) / 0.34)) *
          a *
          k *
          relief[i]
        data[i * 4] += power * 0.92
        data[i * 4 + 1] += power * 0.96
        data[i * 4 + 2] += power
      }
    }
    ctx.putImageData(image, 0, 0)
  }
  enamel(glove)
  const pointerShade = (hand: boolean) =>
    stamp(
      (c) => {
        c.fillStyle = '#121113'
        const p = hand ? finger : arrow
        const ox = 18,
          oy = 23
        c.lineWidth = hand ? 3 : 2.8
        c.strokeStyle = '#080809'
        for (let i = 0; i < 68; i++) {
          const ph = 2.39996 * i,
            r = sqrt(-2 * Math.log((i + 0.5) / 68))
          const soft = i < 31
          const b = soft ? 4.8 : 1.9
          c.save()
          c.translate((soft ? 1 : ox) + r * b * cos(ph), (soft ? 3 : oy) + r * b * sin(ph))
          c.globalAlpha = soft ? 0.013 : 0.0067
          c.fill(p)
          c.stroke(p)
          c.restore()
        }
      },
      76,
      90,
      1.5,
    )
  const gloveShade = pointerShade(true),
    arrowShade = pointerShade(false)

  return { glove, pointer, gloveShade, arrowShade }
}
