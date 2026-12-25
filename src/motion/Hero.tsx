import { useLayoutEffect, useRef } from 'react'
import { ArrowDown, MapPin } from 'lucide-react'
import { Venom } from '../components/Venom'
import { profile } from '../data/profile'
import { useMotion, useQuery } from './Motion'
import { createLens } from './glass'

const clamp = (v: number) => Math.max(0, Math.min(1, v))
const smooth = (v: number) => clamp(v) ** 2 * (3 - 2 * clamp(v))

export function Hero() {
  const home = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const link = home.current!.querySelector('.explore-halo')!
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
      // Zoom out from the actual first diagram, moving the crop back to the grid origin.
      const zoom = smooth((p - 0.23) / 0.5)
      const scale = (1 - zoom) * Math.max(width / fw, height / fh) + (zoom * width) / W
      const left = Math.max(0, (fx + fw / 2 - width / (2 * scale)) * (1 - zoom))
      const top = Math.max(0, (fy + fh / 2 - height / (2 * scale)) * (1 - zoom))
      const right = Math.max(0, W - left - width / scale)
      gallery.style.transform =
        p === 1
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
              <a href="#projects" className="explore-halo precise">
                <i aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24">
                  <path fill="currentColor" d="M12 2Q13 11 22 12Q13 13 12 22Q11 13 2 12Q11 11 12 2Z"/>
                </svg></i>
                <span>Explore projects</span>
                <svg className="pill-track" aria-hidden="true">
                  <rect pathLength="100" stroke="#9acbff" strokeDasharray="32 68"/>
                  <rect pathLength="100" stroke="#ffce94" strokeDasharray="15 85"/>
                  <rect pathLength="100" stroke="white" strokeDasharray="6 94"/>
                </svg>
              </a>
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
