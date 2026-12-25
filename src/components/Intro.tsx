import { useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import '@fontsource/geist/latin-500.css'
import '@fontsource/geist-mono/latin-400.css'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useMotion } from '../motion/Motion'
export function Intro({ onReady }: { onReady: (ready: boolean) => void }) {
  const { reduced, lock, unlock } = useMotion()
  const [show, setShow] = useState(
    () =>
      !reduced &&
      !location.hash &&
      !scrollY &&
      (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming)?.type !==
        'back_forward',
  )
  const overlay = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (!show) {
      onReady(true)
      return
    }
    if (reduced) {
      setShow(false)
      return
    }
    const site = document.getElementById('site')!,
      el = overlay.current!
    function finish() {
      setShow(false)
    }
    function onLiftEnd(event: AnimationEvent) {
      if (event.animationName === 'intro-lift' && event.target === el.lastElementChild) finish()
    }
    lock('intro')
    site.inert = true
    el.addEventListener('animationend', onLiftEnd)
    window.addEventListener('pagehide', finish)
    window.addEventListener('keydown', finish)
    const backup = window.setTimeout(finish, 5500)
    return () => {
      clearTimeout(backup)
      el.removeEventListener('animationend', onLiftEnd)
      window.removeEventListener('pagehide', finish)
      window.removeEventListener('keydown', finish)
      site.inert = false
      unlock('intro')
      ScrollTrigger.refresh()
    }
  }, [lock, unlock, reduced, show, onReady])
  return show ? (
    <div className="curtains" ref={overlay} aria-hidden="true">
      {Array.from('Hey!', (letter, i) => (
        <div className="pillar" key={letter} style={{ '--i': i } as CSSProperties}>
          <small>[ 0{i + 1} ]</small>
          <span>{letter}</span>
        </div>
      ))}
    </div>
  ) : null
}
