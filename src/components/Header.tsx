import { HeaderPortrait } from './HeaderPortrait'
import WelcomeBubble from './WelcomeBubble'
import { useLayoutEffect, useState, useRef } from 'react'
import { Menu, X, MonitorCog } from 'lucide-react'
import gsap from 'gsap'
import { useMotion, useQuery } from '../motion/Motion'
import { profile } from '../data/profile'

const nav = ['Projects', 'About', 'Skills', 'Experience', 'GitHub', 'Contact']
function Eye() {
  const system = useQuery('(prefers-color-scheme:dark)')
  const { fine, reduced } = useMotion()
  const [manual, choose] = useState<string | null>(() => {
    try {
      return localStorage.getItem('theme')
    } catch {
      return null
    }
  })
  const dark = manual === 'dark' || (manual !== 'light' && system)
  const pupil = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  }, [dark])
  function save(value: string | null) {
    choose(value)
    try {
      if (value) localStorage.setItem('theme', value)
      else localStorage.removeItem('theme')
    } catch {
      /* in-memory preference */
    }
  }
  useLayoutEffect(() => {
    if (!fine || reduced) return
    const p = pupil.current!,
      eye = p.parentElement!
    let x = 0,
      y = 0,
      px = 0,
      py = 0,
      tracking = false,
      until = 0
    const tick = (_: number, dt: number) => {
      if (performance.now() > until) return
      const b = eye.getBoundingClientRect(),
        dx = x - b.x - b.width / 2,
        dy = y - b.y - b.height / 2
      const f = tracking ? 6 / Math.max(24, Math.hypot(dx, dy)) : 0
      const k = 1 - Math.exp(-dt / 65)
      px += (dx * f - px) * k
      py += (dy * f - py) * k
      p.style.transform = 'translate(' + px + 'px,' + py + 'px)'
    }
    function move(e: PointerEvent) {
      tracking = e.pointerType === 'mouse'
      x = e.clientX
      y = e.clientY
      until = performance.now() + 900
    }
    function lose() {
      tracking = false
      until = performance.now() + 600
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('blur', lose)
    document.addEventListener('pointerleave', lose)
    gsap.ticker.add(tick)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('blur', lose)
      document.removeEventListener('pointerleave', lose)
      gsap.ticker.remove(tick)
      p.style.transform = ''
    }
  }, [fine, reduced])
  return (
    <div className="switch-area">
      <button
        className="eye precise"
        aria-label="Toggle colour theme"
        role="switch"
        aria-checked={dark}
        onClick={() => {
          if (!reduced)
            pupil.current?.parentElement?.animate(
              [
                { scale: '1' },
                { scale: '1.35 .76', offset: 0.4 },
                { scale: '.82 1.12', offset: 0.75 },
                { scale: '1' },
              ],
              { duration: 470 },
            )
          save(dark ? 'light' : 'dark')
        }}
      >
        <span>
          <i>
            <b ref={pupil} />
          </i>
        </span>
      </button>
      {manual && (
        <button
          className="icon reset"
          title="Use system theme"
          aria-label="Use system theme"
          onClick={() => save(null)}
        >
          <MonitorCog size={18} />
        </button>
      )}
    </div>
  )
}
export function Header({ introReady }: { introReady: boolean }) {
  const { lock, unlock, reduced } = useMotion()
  const menu = useRef<HTMLDialogElement>(null),
    header = useRef<HTMLElement>(null)
  const [active, setActive] = useState(''),
    [open, setOpen] = useState(false)
  const wide = useQuery('(min-width: 900px)')
  useLayoutEffect(() => {
    const el = header.current!,
      sections = [
        'Projects',
        'About',
        'Skills',
        'Experience',
        'Education',
        'Github',
        'Contact',
      ].map((n) => document.getElementById(n.toLowerCase())!)
    let last = 'initial'
    function resize() {
      const t = Math.min(1, Math.max(0, scrollY / 120))
      el.style.setProperty('--compress', String(reduced ? Number(t > 0) : t))
      el.classList.toggle('scrolled', scrollY > 1)
      const current =
        sections.filter((s) => s.getBoundingClientRect().top <= innerHeight * 0.32).at(-1)?.id ?? ''
      if (current !== last) {
        setActive(current)
        last = current
      }
    }
    resize()
    window.addEventListener('scroll', resize)
    window.addEventListener('resize', resize)
    return () => {
      window.removeEventListener('scroll', resize)
      window.removeEventListener('resize', resize)
    }
  }, [reduced])
  useLayoutEffect(() => {
    if (!open || wide) {
      if (wide) setOpen(false)
      return
    }
    const dialog = menu.current!
    lock('menu')
    dialog.showModal()
    return () => {
      dialog.close()
      unlock('menu')
    }
  }, [open, wide, lock, unlock])
  const links = nav.map((n, i) => (
    <a
      key={n}
      className="navlink"
      style={{ animationDelay: i * 40 + 'ms' }}
      aria-current={
        (active === 'education' ? 'experience' : active) === n.toLowerCase() ? 'location' : undefined
      }
      href={'#' + n.toLowerCase()}
      onClick={() => {
        if (open) {
          menu.current?.close()
          unlock('menu')
          setOpen(false)
        }
      }}
    >
      <span>{n}</span>
    </a>
  ))
  return (
    <header ref={header}>
      <div className="wrap flex items-center justify-between h-full">
        <div className="brand-wrap">
          <a className="brand" href="#home" aria-label={profile.name + ' home'}>
            <HeaderPortrait />
            {wide ? profile.name : 'PR.'}
          </a>
          {introReady && !open && !active && <WelcomeBubble />}
        </div>
        <div className="flex items-center">
          {wide && <nav aria-label="Main">{links}</nav>}
          <Eye />
          {!wide && (
            <button
              className="icon"
              aria-expanded={open}
              aria-controls="menu"
              aria-label="Open menu"
              onClick={() => setOpen(true)}
            >
              <Menu />
            </button>
          )}
        </div>
      </div>
      <dialog
        ref={menu}
        id="menu"
        aria-label="Navigation"
        onCancel={() => setOpen(false)}
        onClick={(e) => {
          if (e.target === menu.current) setOpen(false)
        }}
      >
        <button className="icon" aria-label="Close menu" onClick={() => setOpen(false)}>
          <X />
        </button>
        <nav>{links}</nav>
      </dialog>
    </header>
  )
}
