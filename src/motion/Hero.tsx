import { useLayoutEffect, useRef } from 'react'
import { ArrowDown, MapPin } from 'lucide-react'
import HaloButton from '../components/HaloButton'
import { Venom } from '../components/Venom'
import { profile } from '../data/profile'
import { useMotion, useQuery } from './Motion'
import { createLens } from './glass'
import { mountWorkTransition } from './workTransition'

export function Hero() {
  const home = useRef<HTMLElement>(null)
  const { reduced } = useMotion()
  const fits = useQuery('(min-height: 540px)')
  const pin = !reduced && fits
  useLayoutEffect(() => {
    const root = home.current!
    const projects = document.getElementById('projects')!
    const link = root.querySelector('.halo-btn')!
    const art = root.querySelector('.art')!
    if (reduced) return
    const unmount = mountWorkTransition(root, projects, pin)
    let shader: ReturnType<typeof createLens>
    try {
      shader = createLens(art.querySelector('canvas')!, art.querySelector('img')!)
    } catch {
      // The CSS lens and local image remain visible without WebGL.
    }

    // Pause the animated light and halo while the work rises over them.
    let resting: boolean | undefined
    function update() {
      const atHome = scrollY < 2
      if (resting === atHome) return
      resting = atHome
      shader?.setPaused(!atHome)
      link.toggleAttribute('data-visible', atHome)
    }
    function focus(event: FocusEvent) {
      const target = event.target as Element
      if (!pin || !target.matches(':focus-visible')) return
      // On short phones the scroll link can sit below the first screen.
      // Stop where the full baseline is visible, before it begins to fade.
      const top = target.closest('.baseline')
        ? projects.getBoundingClientRect().top + scrollY - document.documentElement.clientHeight
        : 0
      window.scrollTo(0, Math.max(0, top))
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    root.addEventListener('focusin', focus)
    return () => {
      root.removeEventListener('focusin', focus)
      window.removeEventListener('scroll', update)
      unmount()
      shader?.dispose()
      link.removeAttribute('data-visible')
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
