# Original glass transition

Snapshot from 360716468f3a28bb12e77511e5ff85c2dc3cbeb4. The original hero, styles and lens shader are included below.

To restore, replace the three files below with their saved contents. In `Projects.tsx`, remove the `work-horizon` element and put `<div className="bevel" aria-hidden="true" />` after the gallery surface, just before the closing section tag.

## src/motion/Hero.tsx

```tsx
import { useLayoutEffect, useRef } from 'react'
import { ArrowDown, MapPin } from 'lucide-react'
import HaloButton from '../components/HaloButton'
import { Venom } from '../components/Venom'
import { profile } from '../data/profile'
import { useMotion, useQuery } from './Motion'
import { createLens } from './glass'

const clamp = (v: number) => Math.max(0, Math.min(1, v))
const smooth = (v: number) => clamp(v) ** 2 * (3 - 2 * clamp(v))

export function Hero() {
  const home = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const link = home.current!.querySelector('.halo-btn')!
    const observer = new IntersectionObserver(([entry]) =>
      link.toggleAttribute('data-visible', entry.isIntersecting),
    )
    observer.observe(link)
    return () => observer.disconnect()
  }, [])
  const { reduced } = useMotion()
  const fits = useQuery(
    '(min-height: 600px) and (min-width: 700px), (min-height: 675px) and (max-width: 699px)',
  )
  const pin = !reduced && fits
  useLayoutEffect(() => {
    const root = home.current!,
      stage = root.querySelector<HTMLElement>('.stage')!,
      anchor = root.querySelector<HTMLElement>('.lens-position')!,
      lens = root.querySelector<HTMLElement>('.lens')!
    const bevel = document.querySelector<HTMLElement>('.bevel')!
    const gallery = document.querySelector<HTMLElement>('.gallery-surface')!,
      copy = root.querySelector<HTMLElement>('.identity')!
    const base = root.querySelector<HTMLElement>('.baseline')!,
      ring = root.querySelector<SVGElement>('.trajectory')!,
      first = gallery.querySelector<HTMLElement>('.media')!,
      art = lens.querySelector<HTMLElement>('.art')!
    let shader: ReturnType<typeof createLens>
    if (!reduced) {
      try {
        shader = createLens(art.querySelector('canvas')!, art.querySelector('img')!)
      } catch {
        /* CSS surface stays visible */
      }
    }
    if (!pin) return () => shader?.dispose()
    let x = 0,
      y = 0,
      w = 0,
      h = 0,
      W = 0,
      H = 0,
      end = 0,
      last = -1,
      fx = 0,
      fy = 0,
      fw = 0,
      fh = 0
    function update() {
      const p = scrollY >= Math.floor(end) ? 1 : clamp(scrollY / end)
      if (last === p) return
      last = p
      shader?.update(p)
      const expand = smooth((p - 0.15) / 0.75),
        align = smooth((p - 0.7) / 0.25)
      const X = x * (1 - expand),
        Y = y * (1 - expand),
        width = w + (W - w) * expand,
        height = h + (H - h) * expand
      const radius = 32 * (1 - align),
        fade = smooth(p / 0.15),
        content = 1 - smooth((p - 0.16) / 0.32)
      copy.style.transform =
        'translate3d(' + -expand * W * 0.42 + 'px,' + -expand * H * 0.19 + 'px,0)'
      copy.style.opacity = String(content)
      base.style.opacity = String(1 - smooth(p / 0.28))
      lens.style.transform =
        'translate3d(' +
        (X - x) +
        'px,' +
        (Y - y) +
        'px,0) scale(' +
        width / w +
        ',' +
        height / h +
        ')'
      lens.style.opacity = String(1 - align)
      ring.style.opacity = String(content)
      art.style.opacity = String(1 - fade)
      // Skip the covered artwork and inset border, retaining the outer rim and shadow.
      lens.classList.toggle('covered', fade === 1)
      // A single live gallery. Compensate for remaining travel until its natural position reaches the top.
      // Zoom out from the first preview, moving the crop back to the grid origin.
      const zoom = smooth((p - 0.23) / 0.5)
      const scale = (1 - zoom) * Math.max(width / fw, height / fh) + (zoom * width) / W
      const left = Math.max(0, (fx + fw / 2 - width / (2 * scale)) * (1 - zoom))
      const top = Math.max(0, (fy + fh / 2 - height / (2 * scale)) * (1 - zoom))
      const right = Math.max(0, W - left - width / scale)
      // Keep the transparent gallery below the fold until the reveal starts.
      gallery.style.transform =
        p === 0 || p === 1
          ? ''
          : 'translate3d(' +
            (X - left * scale) +
            'px,' +
            (Y - (end - scrollY) - top * scale) +
            'px,0) scale(' +
            scale +
            ')'
      gallery.style.clipPath =
        p === 1
          ? ''
          : 'inset(' +
            top +
            'px ' +
            right +
            'px calc(100% - ' +
            (height / scale + top) +
            'px) ' +
            left +
            'px round ' +
            radius / scale +
            'px)'
      gallery.style.opacity = String(fade)
      bevel.style.opacity = String(fade * (1 - align))
      bevel.style.transform =
        'translate3d(' +
        X +
        'px,' +
        (Y - (end - scrollY)) +
        'px,0) scale(' +
        width / W +
        ',' +
        height / H +
        ')'
      bevel.style.borderRadius = (radius * W) / width + 'px / ' + (radius * H) / height + 'px'
      gallery.style.pointerEvents = scrollY < Math.floor(end * 0.95) ? 'none' : ''
      stage.style.pointerEvents = p >= 0.6 ? 'none' : ''
    }
    function measure() {
      const box = anchor.getBoundingClientRect(),
        s = stage.getBoundingClientRect()
      fx = first.offsetLeft
      fy = first.offsetTop
      fw = first.offsetWidth
      fh = first.offsetHeight
      x = box.left
      y = box.top - s.top
      w = box.width
      h = box.height
      W = s.width
      H = s.height
      end = root.offsetHeight - H
      last = -1
      update()
    }
    const observer = new ResizeObserver(measure)
    observer.observe(first)
    observer.observe(gallery)
    observer.observe(stage)
    observer.observe(anchor)
    measure()
    function focus(e: FocusEvent) {
      const target = e.target as HTMLElement
      if (gallery.contains(target) && last < 0.95) window.scrollTo(0, end)
      if (root.contains(target) && last > 0.3) window.scrollTo(0, 0)
    }
    document.addEventListener('focusin', focus)
    window.addEventListener('scroll', update, { passive: true })
    return () => {
      observer.disconnect()
      shader?.dispose()
      lens.classList.remove('covered')
      document.removeEventListener('focusin', focus)
      window.removeEventListener('scroll', update)
      for (const el of [gallery, copy, base, lens, stage, ring, art, bevel])
        el.removeAttribute('style')
    }
  }, [pin, reduced])
  return (
    <section id="home" className={pin ? 'pinned' : ''} ref={home} aria-label="Introduction">
      <div className="stage">
        <div className="hero wrap">
          <div className="identity">
            <h1 tabIndex={-1} aria-label={profile.name}>
              {profile.name.split(' ').map((part, i) => (
                <span key={part}>
                  <span>
                    {i ? (
                      <em>
                        {part}
                        <b>.</b>
                      </em>
                    ) : (
                      part
                    )}
                  </span>
                </span>
              ))}
            </h1>
            <p>
              Computer Engineering student{' '}
              <span>
                <span className="separator">· </span>Python &amp; AI
              </span>
            </p>
            <div className="hero-actions flex items-center">
              <HaloButton href="#projects" className="precise" />
              <Venom label="Résumé" />
            </div>
          </div>
          <div className="lens-position" aria-hidden="true">
            <svg className="trajectory" viewBox="0 0 600 480">
              <ellipse cx="300" cy="240" rx="418" ry="116" transform="rotate(19 300 240)" />
              <circle cx="-94" cy="99" r="5" />
              <circle cx="694" cy="381" r="5" />
            </svg>
            <div className="lens">
              <div className="art">
                <img src="/images/knot.webp" alt="" fetchPriority="high" />
                <canvas />
              </div>
            </div>
          </div>
          <div className="baseline flex justify-between items-center">
            <span>
              <MapPin size={16} /> Bilimora, India
            </span>
            <a href="#projects">
              Scroll to explore <ArrowDown size={17} />
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
```

## src/styles/hero.css

```css
.curtains {
  position: fixed;
  inset: 0;
  z-index: 9999;
  font-family: Geist, system-ui, sans-serif;
  font-weight: 500;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
}
.curtains .pillar {
  position: relative;
  overflow: hidden;
  background: #0c0c0d;
  color: #f2f0eb;
  box-shadow: inset -1px 0 #fff1;
  animation: intro-lift 1.4s cubic-bezier(0.76, 0, 0.24, 1) calc(2.8s + var(--i) * 0.13s) forwards;
}
.curtains .pillar small {
  position: absolute;
  top: 24px;
  left: 16px;
  font:
    12px 'Geist Mono',
    monospace;
  opacity: 0.6;
}
.curtains .pillar span {
  position: absolute;
  bottom: 4vh;
  width: 100%;
  text-align: center;
  white-space: nowrap;
  font-size: clamp(3rem, 15vw, 16rem);
  line-height: 1.2;
  letter-spacing: -0.05em;
  translate: 0 130%;
  animation: intro-rise 1.3s cubic-bezier(0.16, 1, 0.3, 1) calc(0.3s + var(--i) * 0.16s) forwards;
}
@keyframes intro-rise {
  to {
    translate: 0 0;
  }
}
@keyframes intro-lift {
  to {
    transform: translateY(-101%);
  }
}
@media (prefers-reduced-motion: reduce) {
  .curtains {
    display: none;
  }
}
.showcase {
  overflow: clip;
}
.bevel {
  opacity: 0;
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100svh;
  pointer-events: none;
  transform-origin: 0 0;
  box-shadow:
    inset 0 0 0 1.5px #fff9,
    inset 0 0 0 7px #fff1,
    inset 0 0 22px #fff4,
    inset 0 -4px 7px #20212755;
}
#home {
  position: relative;
}
#home.pinned {
  height: 230svh;
  margin-bottom: -100svh;
}
.pinned .stage {
  position: sticky;
  top: 0;
  height: 100svh;
  overflow: clip;
}
.hero {
  display: grid;
  grid-template-columns: 48% 52%;
  align-items: center;
  min-height: max(100svh, 600px);
  padding: calc(var(--header) + 32px) 0 100px;
  position: relative;
}
.identity {
  position: relative;
  z-index: 1;
}
h1 {
  font-size: min(11.6vw, 19svh, 178px);
  line-height: 0.91;
  letter-spacing: -0.062em;
  width: fit-content;
}
h1 > span {
  display: block;
  overflow: clip;
  padding: 0.14em 0.1em 0.23em;
  margin: -0.14em -0.1em -0.23em;
}
h1 > span > span {
  display: block;
}
h1 em {
  letter-spacing: -0.059em;
}
h1 b {
  font-weight: 400;
  color: var(--accent);
  display: inline-block;
  position: relative;
}
h1 b:after {
  content: '';
  position: absolute;
  bottom: 0;
  left: -43%;
  width: 190%;
  height: 0.12em;
  border: 1px solid currentColor;
  border-radius: 50%;
  transform: rotate(19deg) scale(0.7);
  opacity: 0;
}
@media (hover: hover) and (pointer: fine) {
  h1:hover b:after {
    animation: turn 0.8s var(--ease);
  }
}
@keyframes turn {
  50% {
    opacity: 1;
    transform: rotate(-19deg) scale(1.25);
  }
}
.identity p {
  margin: clamp(24px, 4svh, 44px) 0 clamp(24px, 4svh, 42px);
  font-size: clamp(16px, 1.45vw, 22px);
  letter-spacing: -0.03em;
}
.identity p span {
  white-space: nowrap;
}
.hero-actions {
  gap: clamp(20px, 2.7vw, 46px);
}
.baseline {
  position: absolute;
  inset: auto 0 clamp(14px, 3.6svh, 40px);
  letter-spacing: 0.085em;
}
.baseline :is(a, span) {
  gap: 10px;
}
.lens-position {
  justify-self: end;
  width: min(100%, 83svh);
  aspect-ratio: 1.21;
  position: relative;
}
.lens {
  position: absolute;
  inset: 0;
  border-radius: 32px;
  transform-origin: 0 0;
  box-shadow:
    0 28px 56px -20px var(--shadow),
    0 10px 12px -6px var(--shadow);
  overflow: hidden;
  background: var(--surface);
}
.lens:after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  box-shadow:
    inset 0 0 1px 1px #fff9,
    inset 0 0 0 5px #ffffff19,
    inset 0 -2px 4px #20212799,
    inset 0 7px 10px #ffffff45;
  pointer-events: none;
}
.lens:before {
  content: '';
  position: absolute;
  inset: 6px;
  border: 1px solid #fff6;
  border-radius: 26px;
  z-index: 1;
  pointer-events: none;
  mask-image: linear-gradient(125deg, black, transparent 43%, black);
}
.lens.covered::before,
.lens.covered .art {
  visibility: hidden;
}
.art {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  background: radial-gradient(ellipse at 60% 40%, var(--canvas), #8d99ae88);
}
.art img {
  position: absolute;
  height: 84%;
  width: 84%;
  object-fit: contain;
  filter: drop-shadow(0 14px 13px #15162630);
}
.art canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
}

.trajectory {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  stroke: var(--accent);
  fill: none;
  stroke-width: 0.8;
}
.trajectory circle {
  fill: var(--accent);
}
#projects {
  position: relative;
  scroll-margin-top: 0;
  pointer-events: none;
}
.gallery-surface {
  position: relative;
  background: var(--canvas);
  padding-top: clamp(96px, 8vw, 126px);
  transform-origin: 0 0;
  pointer-events: auto;
  transition: background-color 0.38s;
}
@media (max-width: 1020px) {
  .identity p {
    max-width: 26ch;
  }
  .identity p > span {
    display: block;
  }
  .identity .separator {
    display: none;
  }
  .hero-actions {
    gap: 16px;
  }
}
@media (max-width: 899px) {
  .hero-actions .inline-link {
    display: none;
  }
}
@media (max-width: 699px) {
  #home.pinned {
    height: 184svh;
  }
  .hero {
    grid-template-columns: 1fr;
    align-content: center;
    gap: clamp(18px, 3.5svh, 42px);
    min-height: max(100svh, 675px);
    padding: calc(var(--header) + 14px) 0 68px;
  }
  h1 {
    font-size: min(22vw, 11svh);
    line-height: 0.89;
  }
  .identity p {
    font-size: clamp(14px, 3.95vw, 18px);
    margin: 17px 0 18px;
    max-width: none;
  }
  .identity p > span,
  .identity .separator {
    display: inline;
  }
  .lens-position {
    justify-self: center;
    width: min(100%, 49svh);
    aspect-ratio: 1.39;
  }
  .baseline {
    bottom: 9px;
    letter-spacing: 0.04em;
  }
  .baseline :is(a, span) {
    gap: 6px;
  }
}
@media (min-width: 365px) and (max-width: 699px) {
  .hero-actions .inline-link {
    display: flex;
  }
  .hero-actions {
    gap: 24px;
  }
}
@media (max-height: 599px) and (min-width: 700px) {
  h1 {
    font-size: 11vw;
  }
  .lens-position {
    width: 100%;
  }
}
```

## src/motion/glass.ts

```ts
import gsap from 'gsap'
const vertex = `attribute vec2 pos; void main(){gl_Position=vec4(pos,0.,1.);}`
const fragment = `
precision highp float;
uniform sampler2D art;
uniform vec2 size;
uniform float radius, time, amount, dark;
float box(vec2 p){
 vec2 q=abs(p)-size*.5+radius;
 return length(max(q,0.))+min(max(q.x,q.y),0.)-radius;
}
void main(){
 vec2 p=gl_FragCoord.xy-size*.5;
 float d=max(0.,-box(p));
 vec2 n=normalize(vec2(box(p+vec2(1.,0.))-box(p-vec2(1.,0.)),box(p+vec2(0.,1.))-box(p-vec2(0.,1.)))+.0001);
 float span=min(size.x,size.y);
 float bend=exp(-d/(span*.033))*amount;
 vec2 q=p-n*bend*span*.055;
 float r=.034*sin(time*.48);
 vec2 uv=mat2(cos(r),sin(r),-sin(r),cos(r))*q/(span*.835)+.5;
 uv.y=1.-uv.y+.012*sin(time*.73);
 vec4 knot=texture2D(art,uv);
 float glow=exp(-dot(q,q)/(span*span*.22));
 float band=.5+.5*cos((q.x+q.y*.65)/span*8.+time*.52);
 vec3 bg=mix(vec3(.72,.76,.8)+.18*glow+.1*q.y/span,vec3(.075,.08,.116)+glow*vec3(.19,.205,.24),dark);
 bg+=.06*band;
 vec3 rgb=mix(bg,knot.rgb,knot.a);
 float shine=.5+.5*cos(atan(n.y,n.x)*4.+time*.68);
 rgb+=bend*(.36*shine-.15)+.28*exp(-abs(d-3.)*.72)*amount;
 rgb+=.11*pow(band,10.)*amount;
 gl_FragColor=vec4(rgb,1.);
}`
export function createLens(canvas: HTMLCanvasElement, source: HTMLImageElement) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false })
  if (!gl) return
  const program = gl.createProgram()!
  function attach(type: number, code: string) {
    const shader = gl!.createShader(type)!
    gl!.shaderSource(shader, code)
    gl!.compileShader(shader)
    gl!.attachShader(program, shader)
    gl!.deleteShader(shader)
  }
  attach(gl.VERTEX_SHADER, vertex)
  attach(gl.FRAGMENT_SHADER, fragment)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program)
    return
  }
  gl.useProgram(program)
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const loc = gl.getAttribLocation(program, 'pos')
  gl.enableVertexAttribArray(loc)
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
  const tex = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, tex)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  for (const mode of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
    gl.texParameteri(gl.TEXTURE_2D, mode, gl.CLAMP_TO_EDGE)
  const [size, radius, time, amount, dark] = ['size', 'radius', 'time', 'amount', 'dark'].map((i) =>
    gl.getUniformLocation(program, i),
  )
  let loaded = false,
    last = -1,
    visible = true,
    progress = 0
  function load() {
    if (!source.naturalWidth || !gl) return
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)
    loaded = true
  }
  if (source.complete) load()
  source.addEventListener('load', load)
  const resize = new ResizeObserver(([entry]) => {
    const { width, height } = entry.contentRect,
      scale = Math.min(devicePixelRatio, 1.5, 1024 / Math.max(width, height))
    canvas.width = Math.round(width * scale)
    canvas.height = Math.round(height * scale)
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.uniform2f(size, canvas.width, canvas.height)
    gl.uniform1f(radius, 32 * scale)
  })
  resize.observe(canvas)
  const tick = (t: number) => {
    if (
      !loaded ||
      !visible ||
      progress >= 0.15 ||
      document.hidden ||
      t - last < 1 / 35 ||
      gl.isContextLost()
    )
      return
    last = t
    gl.uniform1f(time, t)
    gl.uniform1f(amount, 1 - progress)
    gl.uniform1f(dark, Number(document.documentElement.dataset.theme === 'dark'))
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    canvas.style.opacity = '1'
  }
  const lost = () => {
    visible = false
    canvas.style.opacity = '0'
  }
  canvas.addEventListener('webglcontextlost', lost)
  gsap.ticker.add(tick)
  return {
    update: (p: number) => {
      progress = p
    },
    dispose: () => {
      lost()
      gsap.ticker.remove(tick)
      resize.disconnect()
      source.removeEventListener('load', load)
      canvas.removeEventListener('webglcontextlost', lost)
      gl.deleteTexture(tex)
      gl.deleteProgram(program)
      gl.deleteBuffer(buffer)
    },
  }
}
```
