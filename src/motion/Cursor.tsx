import gsap from 'gsap'
import { useLayoutEffect, useRef } from 'react'
import { useMotion } from './Motion'
export function Cursor() {
  const layer = useRef<HTMLDivElement>(null)
  const { fine, reduced } = useMotion()
  useLayoutEffect(() => {
    if (!fine || reduced) return
    const root = document.documentElement,
      el = layer.current!,
      dot = el.children[0] as HTMLElement,
      ring = el.children[1] as HTMLElement
    let x = 0,
      y = 0,
      rx = 0,
      ry = 0,
      alive = false,
      visible = false,
      down = false,
      target: Element | null = null
    let magnet: HTMLElement | null = null
    function resetMagnet() {
      if (magnet) {
        gsap.to(magnet, { x: 0, y: 0, duration: 0.45, ease: 'back.out(1.6)', overwrite: true })
        const svg = magnet.querySelector('svg')
        if (svg) gsap.to(svg, { x: 0, y: 0, duration: 0.35 })
        magnet = null
      }
    }
    function clear() {
      visible = false
      root.classList.remove('custom')
      resetMagnet()
      down = false
      alive = false
      target = null
    }
    function move(e: PointerEvent) {
      const t = e.target as Element
      if (
        e.pointerType !== 'mouse' ||
        !t.closest ||
        t.closest('dialog,input,textarea,[contenteditable],.precise') ||
        window.getSelection()?.type === 'Range'
      ) {
        clear()
        return
      }
      x = e.clientX
      y = e.clientY
      if (!visible) {
        rx = x
        ry = y
        visible = true
      }
      target = t
      alive = true
      dot.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)'
      root.classList.add('custom')
    }
    function tick(_: number, dt: number) {
      if (!alive || !target) return
      const action = target.closest<HTMLElement>('a,button,summary,[data-cursor],h1')
      const name = action?.dataset.cursor || ''
      const box = action?.getBoundingClientRect()
      const outline = action && !name && action.tagName !== 'H1'
      const mode = name || (outline ? 'outline' : action ? 'invert' : '')
      const newMagnet = action?.querySelector<HTMLElement>('[data-magnetic]') ?? null
      if (newMagnet !== magnet) {
        resetMagnet()
        magnet = newMagnet
      }
      if (magnet && box) {
        const dx = gsap.utils.clamp(-6, 6, (x - box.x - box.width / 2) * 0.14),
          dy = gsap.utils.clamp(-6, 6, (y - box.y - box.height / 2) * 0.2)
        gsap.to(magnet, { x: dx, y: dy, duration: 0.24, overwrite: true })
        const icon = magnet.querySelector('svg')
        if (icon) gsap.to(icon, { x: dx * 0.5, y: dy * 0.5, duration: 0.22, overwrite: true })
      }
      const tx = outline && box ? box.left + box.width / 2 : x,
        ty = outline && box ? box.top + box.height / 2 : y
      const k = 1 - Math.pow(0.85, dt * 0.06)
      const dx = tx - rx,
        dy = ty - ry,
        d = Math.hypot(dx, dy)
      rx += dx * k
      ry += dy * k
      const stretch = mode ? 1 : 1 + Math.min(0.35, d * 0.0035),
        scale = down ? 0.88 : 1
      ring.dataset.mode = mode
      if (ring.textContent !== name) ring.textContent = name
      ring.style.width = outline && box ? box.width + 10 + 'px' : ''
      ring.style.height = outline && box ? Math.min(64, box.height + 4) + 'px' : ''
      ring.style.transform =
        'translate3d(' +
        rx +
        'px,' +
        ry +
        'px,0) rotate(' +
        (mode ? 0 : Math.atan2(dy, dx)) +
        'rad) scale(' +
        stretch * scale +
        ',' +
        scale / stretch +
        ')'
      if (d < 0.1) alive = false
    }
    const press = () => {
        down = true
        alive = true
      },
      up = () => {
        down = false
        alive = true
      }
    const scroll = () => {
      if (visible) {
        target = document.elementFromPoint(x, y)
        if (target?.closest('dialog,input,textarea,.precise')) clear()
        else alive = true
      }
    }
    const selection = () => {
      if (window.getSelection()?.type === 'Range') clear()
    }
    const ac = new AbortController(),
      opts = { signal: ac.signal }
    window.addEventListener('pointermove', move, opts)
    window.addEventListener('pointerdown', press, opts)
    window.addEventListener('pointerup', up, opts)
    window.addEventListener('scroll', scroll, opts)
    document.addEventListener('selectionchange', selection, opts)
    document.addEventListener('pointerleave', clear, opts)
    for (const name of ['blur', 'error', 'keydown', 'dragstart', 'pointercancel'])
      window.addEventListener(name, clear, opts)
    gsap.ticker.add(tick)
    return () => {
      clear()
      ac.abort()
      gsap.ticker.remove(tick)
    }
  }, [fine, reduced])
  return (
    <div className="cursor" ref={layer} aria-hidden="true">
      <i />
      <span />
    </div>
  )
}
