import { useLayoutEffect, useRef } from 'react'
import { useMotion } from '../motion/Motion'
import { bridge, fibres, filament, surface } from '../motion/filaments'
import { profile } from '../data/profile'

function bindVenom(el: HTMLAnchorElement) {
  const svg = el.querySelector<SVGSVGElement>('.strands')!
  const tip = svg.querySelector('circle')!
  const glass = el.querySelector<HTMLElement>('.goo-reflection')!
  const rim = el.querySelector<HTMLElement>('.goo-rim i')!
  const threads = Array.from(svg.querySelectorAll<SVGGElement>('.fibre'), filament)
  const bridges = Array.from(svg.querySelectorAll<SVGPolylineElement>('.bridge'))
  const events = new AbortController()
  const options = { signal: events.signal, passive: true }
  let shape = surface(0, 0, 1, 1)
  let frame = 0,
    last = 0,
    caught = false,
    visible = false
  let lightX = 0,
    lightY = 0,
    glow = 0,
    lastMove = 0,
    clock = 0,
    jellyX = 0,
    jellyY = 0,
    jellyVX = 0,
    jellyVY = 0
  const face = el.querySelector<HTMLElement>('.goo-face')!

  function render(now: number) {
    const dt = Math.min(0.04, (now - last) / 1000) || 1 / 60
    last = now
    clock += dt
    frame = 0
    const { x, y, r, gap } = shape
    const follow = 1 - Math.exp(-dt * 19)
    const energy = caught ? 1 - Math.min(1, Math.max(0, gap) / (r * 10)) ** 2 : 0
    const distance = Math.max(r, Math.hypot(x, y))
    lightX += ((x / distance) * energy - lightX) * follow
    lightY += ((y / distance) * energy - lightY) * follow
    glow += (energy - glow) * follow
    // Let the glass lag behind the pointer like a heavy gel capsule. The
    // pointer tip stays exact while the face flexes and settles on its own.
    const pull = caught ? Math.min(1, Math.hypot(x, y) / (r * 5.2)) : 0
    const targetX = x * 0.12 * pull
    const targetY = y * 0.14 * pull
    jellyVX += ((targetX - jellyX) * 88 - jellyVX * 17) * dt
    jellyVY += ((targetY - jellyY) * 88 - jellyVY * 17) * dt
    jellyX += jellyVX * dt
    jellyY += jellyVY * dt
    if (Math.abs(jellyX) + Math.abs(jellyY) + Math.abs(jellyVX) + Math.abs(jellyVY) > 0.015) {
      face.style.transform = `translate3d(${jellyX}px,${jellyY}px,0) scale(${1 + pull * 0.05},${1 - pull * 0.04})`
    } else {
      jellyX = jellyY = jellyVX = jellyVY = 0
      face.style.removeProperty('transform')
    }
    glass.style.transform = `translate3d(${lightX * 27}%,${lightY * 20}%,0) rotate(${lightX * lightY * -12}deg)`
    rim.style.transform = `translate3d(${lightX * 51}%,${lightY * 51}%,0)`
    glass.style.opacity = String(glow)
    rim.style.opacity = String(glow)

    const pulling = caught && gap > 1
    let active = false
    for (const thread of threads) if (thread.draw(shape, dt, clock, pulling)) active = true
    if (active) bridges.forEach((line, i) => bridge(line, threads[i], threads[i + 1], i))
    svg.style.visibility = active ? 'visible' : 'hidden'
    if (pulling) {
      tip.setAttribute('cx', String(x))
      tip.setAttribute('cy', String(y))
    }
    tip.style.opacity = pulling && threads.some((t) => t.joined) ? '1' : '0'

    // No idle ticker. Let the final ripples settle after the pointer stops.
    if (
      now - lastMove < 950 &&
      (caught || active || glow > 0.003 || Math.abs(jellyX) + Math.abs(jellyY) + Math.abs(jellyVX) + Math.abs(jellyVY) > 0.015)
    ) {
      frame = requestAnimationFrame(render)
    } else {
      last = 0
    }
  }
  function wake() {
    lastMove = performance.now()
    if (!frame) {
      last = lastMove - 1000 / 60
      frame = requestAnimationFrame(render)
    }
  }
  function release() {
    if (!caught) return
    caught = false
    el.removeAttribute('data-pulling')
    wake()
  }
  function reset() {
    if (!caught && !frame && !glow) return
    release()
    cancelAnimationFrame(frame)
    last = frame = lightX = lightY = glow = jellyX = jellyY = jellyVX = jellyVY = 0
    face.style.removeProperty('transform')
    svg.style.visibility = 'hidden'
    glass.style.opacity = rim.style.opacity = '0'
    // Drain the old spring state so re-entry after scrolling starts at the new rim.
    for (const thread of threads) thread.draw(shape, 1, 0, false)
  }
  function move(e: PointerEvent) {
    if (!visible || !e.isPrimary || e.pointerType === 'touch') return
    const target = e.target
    if (
      !(target instanceof Element) ||
      (!el.contains(target) &&
        (e.buttons ||
          target.closest(
            'a,button,input,textarea,select,summary,dialog,[contenteditable],[data-cursor]',
          )))
    ) {
      release()
      return
    }
    const box = el.getBoundingClientRect()
    if (!box.height || box.bottom <= 0 || box.top >= innerHeight) return release()
    const x = e.clientX - box.left - box.width / 2
    const y = e.clientY - box.top - box.height / 2
    shape = surface(x, y, box.width, box.height)
    // Capture before hover, then allow extra travel before the threads tear.
    if (shape.gap > box.height * (caught ? 4.1 : 2.85)) return release()
    caught = true
    el.toggleAttribute('data-pulling', shape.gap > 1)
    wake()
  }

  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (!visible) reset()
  })
  observer.observe(el)
  window.addEventListener('pointermove', move, options)
  window.addEventListener('pointercancel', reset, options)
  window.addEventListener('keydown', reset, options)
  window.addEventListener('blur', reset, options)
  window.addEventListener('scroll', reset, options)
  window.addEventListener('resize', reset, options)
  document.addEventListener('pointerleave', release, options)
  document.addEventListener('visibilitychange', reset, options)
  return () => {
    events.abort()
    observer.disconnect()
    reset()
  }
}

export function Venom({ label = 'View résumé' }: { label?: string }) {
  const link = useRef<HTMLAnchorElement>(null)
  const { reduced, fine } = useMotion()
  useLayoutEffect(() => {
    if (fine && !reduced) return bindVenom(link.current!)
  }, [fine, reduced])
  return (
    <a className="venom precise" ref={link} target="_blank" rel="noopener" href={profile.resume}>
      <svg className="strands" aria-hidden="true" focusable="false">
        <g className="web">
          {fibres.map(({ offset }) => (
            <g key={offset} className="fibre">
              <path />
              <polyline className="silk" />
              <polyline className="fork" />
            </g>
          ))}
          {[0, 1, 2].map((i) => (
            <polyline className="bridge" key={i} />
          ))}
          <circle r="3.5" />
        </g>
      </svg>
      <span className="goo-face">
        <span className="goo-rim" aria-hidden="true">
          <i />
        </span>
        <span className="goo-reflection" aria-hidden="true" />
        <span className="goo-label">{label}</span>
      </span>
    </a>
  )
}
