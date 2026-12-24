import {
  createContext,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from 'react'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
gsap.registerPlugin(ScrollTrigger)
export function useQuery(q: string) {
  const query = useMemo(() => matchMedia(q), [q])
  return useSyncExternalStore(
    (fn) => {
      query.addEventListener('change', fn)
      return () => query.removeEventListener('change', fn)
    },
    () => query.matches,
  )
}
type Reason = 'intro' | 'menu' | 'dialog'
type Motion = {
  reduced: boolean
  fine: boolean
  lock: (r: Reason) => void
  unlock: (r: Reason) => void
  scrollToSection: (id: string, instant?: boolean, push?: boolean) => void
}
const Context = createContext<Motion>(null!)
export const useMotion = () => useContext(Context)
export function MotionProvider({ children }: { children: ReactNode }) {
  const reduced = useQuery('(prefers-reduced-motion: reduce)'),
    fine = useQuery('(hover:hover) and (pointer:fine)')
  const engine = useRef<Lenis | null>(null)
  const controls = useMemo(() => {
    const locks = new Set<Reason>()
    function lock(r: Reason) {
      locks.add(r)
      engine.current?.stop()
      document.documentElement.classList.add('locked')
    }
    function unlock(r: Reason) {
      locks.delete(r)
      if (!locks.size) {
        document.documentElement.classList.remove('locked')
        engine.current?.start()
      }
    }
    function scrollToSection(id: string, instant = false, push = true) {
      const section = document.getElementById(id)
      if (!section || locks.size) return
      const top =
        id === 'home'
          ? 0
          : section.getBoundingClientRect().top + scrollY - (id === 'projects' ? 0 : 60)
      function arrive() {
        if (push && location.hash !== '#' + id) history.pushState(null, '', '#' + id)
        section?.querySelector<HTMLElement>('h1,h2')?.focus({ preventScroll: true })
      }
      if (!instant && engine.current) {
        engine.current.scrollTo(top, {
          duration: Math.min(1.45, 0.65 + Math.abs(scrollY - top) / 12000),
          easing: (t) => 1 - (1 - t) ** 4,
          onComplete: arrive,
        })
      } else {
        if (engine.current) engine.current.scrollTo(top, { immediate: true, force: true })
        else window.scrollTo(0, top)
        arrive()
      }
    }
    return { lock, unlock, scrollToSection }
  }, [])
  useLayoutEffect(() => {
    if (reduced) return
    const lenis = new Lenis({
      lerp: 0.08,
      wheelMultiplier: 0.9,
      smoothWheel: true,
      syncTouch: false,
      autoRaf: false,
    })
    engine.current = lenis
    if (document.documentElement.classList.contains('locked')) lenis.stop()
    const tick = (s: number) => lenis.raf(s * 1000)
    const sync = () => ScrollTrigger.update()
    lenis.on('scroll', sync)
    gsap.ticker.add(tick)
    const keyboard = (e: KeyboardEvent) => {
      if (
        e.defaultPrevented ||
        e.altKey ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        lenis.isStopped ||
        (e.target as Element)?.closest?.('input,textarea,dialog,[contenteditable]')
      )
        return
      // Native page-down momentum can swallow Home/End. Settle that jump before the next wheel event.
      if (e.key === 'Home' || e.key === 'End') {
        e.preventDefault()
        lenis.scrollTo(e.key === 'End' ? lenis.limit : 0, { immediate: true })
        return
      }
      if (
        ['PageUp', 'PageDown', ' ', 'ArrowDown', 'ArrowUp', 'Tab'].includes(e.key) &&
        lenis.isScrolling === 'smooth'
      ) {
        lenis.stop()
        lenis.start()
      }
    }
    window.addEventListener('keydown', keyboard)
    return () => {
      window.removeEventListener('keydown', keyboard)
      gsap.ticker.remove(tick)
      lenis.off('scroll', sync)
      lenis.destroy()
      engine.current = null
    }
  }, [reduced])
  useLayoutEffect(() => {
    const route = () => {
      controls.scrollToSection(location.hash.slice(1) || 'home', true, false)
    }
    const historyRoute = () => requestAnimationFrame(route)
    const click = (e: MouseEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button !== 0)
        return
      const link = (e.target as Element)?.closest<HTMLAnchorElement>('a[href^="#"]')
      if (!link || !document.getElementById(link.hash.slice(1))) return
      e.preventDefault()
      controls.scrollToSection(link.hash.slice(1))
    }
    const initial = location.hash
    let live = true
    document.fonts.ready.then(() => {
      if (live) {
        ScrollTrigger.refresh()
        engine.current?.resize()
        if (initial && initial === location.hash) route()
      }
    })
    const restore = () => {
      engine.current?.resize()
      ScrollTrigger.refresh()
    }
    window.addEventListener('pageshow', restore)
    window.addEventListener('popstate', historyRoute)
    document.addEventListener('click', click)
    return () => {
      live = false
      window.removeEventListener('pageshow', restore)
      window.removeEventListener('popstate', historyRoute)
      document.removeEventListener('click', click)
    }
  }, [controls])
  return <Context.Provider value={{ reduced, fine, ...controls }}>{children}</Context.Provider>
}
