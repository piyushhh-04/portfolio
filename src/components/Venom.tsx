import { useLayoutEffect, useRef } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { useMotion } from '../motion/Motion'
import { profile } from '../data/profile'

const roots = [-78, -44, -6, 34, 76]
const widths = [4, 6, 7.5, 5, 3.5]
const snapDistance = 320
const spring = () => ({ x: 0, v: 0 })
function step(s: ReturnType<typeof spring>, target: number, stiffness: number, damping: number) {
  s.v = (s.v + (target - s.x) * stiffness) * damping
  return (s.x += s.v)
}

export function Venom({ label = 'View résumé' }: { label?: string }) {
  const link = useRef<HTMLAnchorElement>(null)
  const { reduced } = useMotion()
  useLayoutEffect(() => {
    if (reduced) return
    const el = link.current!
    const face = el.querySelector<HTMLElement>('.goo-face')!
    const svg = el.querySelector<SVGSVGElement>('.strands')!
    const drop = svg.querySelector('circle')!
    const strands = Array.from(svg.querySelectorAll('path'), (path, i) => ({
      path,
      dx: roots[i],
      width: widths[i],
      stiffness: 0.07 + (i % 3) * 0.025,
      midX: spring(),
      midY: spring(),
    }))
    const grow = spring(),
      tipX = spring(),
      tipY = spring(),
      leanX = spring(),
      leanY = spring()
    let x = 0,
      y = 0,
      width = 0,
      height = 0,
      frame = 0,
      stuck = false,
      pressed = false
    let pointer: number | null = null
    function draw() {
      const pull = stuck ? Math.min(Math.hypot(x, y) / snapDistance, 1) : 0
      const g = step(grow, Number(stuck), 0.14, 0.72)
      step(tipX, x, 0.22, 0.66)
      step(tipY, y, 0.22, 0.66)
      const lx = step(leanX, x * pull * 0.12, 0.16, 0.74)
      const ly = step(leanY, y * pull * 0.14, 0.16, 0.74)
      if (
        !stuck &&
        Math.max(
          Math.abs(g),
          Math.abs(grow.v),
          Math.abs(lx),
          Math.abs(ly),
          Math.abs(leanX.v),
          Math.abs(leanY.v),
        ) < 0.03
      ) {
        svg.style.visibility = 'hidden'
        face.style.transform = ''
        frame = 0
        return
      }
      const squish = pressed ? 0.05 : 0
      face.style.transform = `translate(${lx}px, ${ly}px) scale(${1 + pull * 0.05 - squish}, ${1 - pull * 0.04 - squish})`
      svg.style.visibility = Math.abs(g) > 0.03 ? 'visible' : 'hidden'
      strands.forEach(({ path, dx, midX, midY, stiffness, width: thickness }, i) => {
        const ax = (dx * width) / 230 + lx
        const ay = (Math.sign(tipY.x || 1) * height * 28) / 88 + ly
        const ex = ax + (tipX.x + (i - 2) * 4 - ax) * g
        const ey = ay + (tipY.x - ay) * g
        const mx = step(midX, (ax + ex) / 2, stiffness, 0.82)
        const my = step(midY, (ay + ey) / 2 + 30 * (1 - pull), stiffness, 0.82)
        const left = [],
          right = []
        // Offset both sides of a quadratic curve to make a thin waist and bulbous ends.
        for (let n = 0; n <= 30; n++) {
          const p = n / 30,
            q = 1 - p
          const px = q * q * ax + 2 * q * p * mx + p * p * ex,
            py = q * q * ay + 2 * q * p * my + p * p * ey
          const tx = q * (mx - ax) + p * (ex - mx),
            ty = q * (my - ay) + p * (ey - my)
          const radius =
            (thickness * (1 - pull * 0.65) + 11 * q ** 4 + 5 * p ** 5) *
            Math.min(Math.abs(g) * 2, 1)
          const normal = radius / (Math.hypot(tx, ty) || 1)
          left.push(`${px - ty * normal},${py + tx * normal}`)
          right.push(`${px + ty * normal},${py - tx * normal}`)
        }
        path.setAttribute('d', 'M' + left.concat(right.reverse()).join(' L') + 'Z')
      })
      drop.setAttribute('cx', String(tipX.x * g))
      drop.setAttribute('cy', String(tipY.x * g))
      drop.setAttribute('r', String(11 * Math.min(Math.abs(g), 1)))
      frame = requestAnimationFrame(draw)
    }
    function release() {
      stuck = pressed = false
      pointer = null
    }
    function move(e: PointerEvent) {
      if (e.pointerId !== pointer) return
      const rect = el.getBoundingClientRect()
      width = rect.width
      height = rect.height
      x = e.clientX - rect.left - width / 2
      y = e.clientY - rect.top - height / 2
      if (
        Math.hypot(x, y) > snapDistance ||
        ((e.target as Element)?.closest?.('a,button,input,textarea') &&
          !el.contains(e.target as Node))
      )
        release()
    }
    function attach(e: PointerEvent) {
      if (!e.isPrimary) return
      pointer = e.pointerId
      move(e)
      if (!frame) {
        for (const s of [tipX, ...strands.map((s) => s.midX)]) Object.assign(s, { x, v: 0 })
        for (const s of [tipY, ...strands.map((s) => s.midY)]) Object.assign(s, { x: y, v: 0 })
      }
      stuck = true
      if (!frame) frame = requestAnimationFrame(draw)
    }
    function down(e: PointerEvent) {
      attach(e)
      pressed = e.isPrimary
    }
    function up(e: PointerEvent) {
      if (pointer !== e.pointerId) return
      pressed = false
      if (e.pointerType !== 'mouse') release()
    }
    el.addEventListener('pointerenter', attach)
    el.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', release)
    window.addEventListener('blur', release)
    window.addEventListener('scroll', release)
    document.addEventListener('pointerleave', release)
    return () => {
      cancelAnimationFrame(frame)
      face.style.transform = ''
      svg.style.visibility = 'hidden'
      el.removeEventListener('pointerenter', attach)
      el.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', release)
      window.removeEventListener('blur', release)
      window.removeEventListener('scroll', release)
      document.removeEventListener('pointerleave', release)
    }
  }, [reduced])
  return (
    <a className="venom precise" ref={link} target="_blank" rel="noopener" href={profile.resume}>
      <svg className="strands" aria-hidden="true">
        {roots.map((dx) => (
          <path key={dx} />
        ))}
        <circle />
      </svg>
      <span className="goo-face">
        {label} <ArrowUpRight size={17} aria-hidden="true" />
      </span>
    </a>
  )
}
