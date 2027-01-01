import {
  useRef,
  useEffect,
  useLayoutEffect,
  useState,
  createContext,
  useContext,
  type CSSProperties,
  type RefObject,
} from 'react'
import { flushSync } from 'react-dom'
import { ArrowUpRight, ArrowRight, X, LockKeyhole, Pause, Play } from 'lucide-react'
import { projects, type Project } from '../data/projects'
import { Diagram } from '../components/Diagram'
import { useMotion } from '../motion/Motion'
export const ShowProject = createContext<(index: number) => void>(() => {})
const Playback = createContext<{
  paused: boolean
  toggle: () => void
  caseOpen: boolean
  positions: RefObject<Map<string, number>>
}>(null!)

function projectStyle(p: Project) {
  return { '--project-color': p.color } as CSSProperties
}

function PlaybackToggle() {
  const { reduced } = useMotion()
  const { paused, toggle } = useContext(Playback)
  if (reduced) return null
  const label = paused ? 'Play project previews' : 'Pause project previews'
  return (
    <button className="icon playback" onClick={toggle} aria-label={label} title={label}>
      {paused ? <Play size={17} /> : <Pause size={17} />}
    </button>
  )
}

function Recording({ name, alt, detail }: { name: string; alt: string; detail: boolean }) {
  const ref = useRef<HTMLVideoElement>(null)
  const { reduced } = useMotion()
  const { paused, caseOpen, positions } = useContext(Playback)
  const enabled = !reduced && !paused && detail === caseOpen

  useEffect(() => {
    const video = ref.current
    if (!video || !enabled) return
    const times = positions.current
    let visible = false
    const sync = () => {
      if (!visible || document.hidden) {
        video.pause()
        return
      }
      if (!video.hasAttribute('src')) video.src = '/videos/projects/' + name + '.mp4'
      // Continue at the same point when moving between the card and its expanded view.
      const time = times.get(name)
      if (time !== undefined) {
        video.currentTime = time
        times.delete(name)
      }
      video.play().catch(() => {
        // A browser can block autoplay or interrupt play() when the card leaves the screen.
        // The screenshot remains visible until the first playing event.
      })
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting && entry.intersectionRatio >= 0.1
        sync()
      },
      { threshold: 0.1 },
    )
    observer.observe(video)
    document.addEventListener('visibilitychange', sync)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', sync)
      video.pause()
      if (video.currentTime > 0) times.set(name, video.currentTime)
    }
  }, [enabled, name, positions])

  return (
    <div className="project-preview screenshot">
      <div className="preview-screen">
        <img src={'/images/projects/' + name + '.webp'} alt={alt} loading="lazy" decoding="async" />
        {!reduced && (
          <video
            ref={ref}
            aria-hidden="true"
            muted
            loop
            playsInline
            disablePictureInPicture
            preload="none"
            onPlaying={(event) => event.currentTarget.classList.add('started')}
            onError={(event) => event.currentTarget.classList.remove('started')}
          />
        )}
      </div>
    </div>
  )
}

function Preview({ p, detail = false }: { p: Project; detail?: boolean }) {
  if ('recording' in p.preview) {
    return <Recording key={p.slug} name={p.preview.recording} alt={p.alt} detail={detail} />
  }
  return (
    <div className={'project-preview diagram ' + p.preview.diagram}>
      <Diagram name={p.preview.diagram} alt={p.alt} />
    </div>
  )
}

function Sources({ p }: { p: Project }) {
  const restricted = p.visibility === 'private'
  const label = p.privateApiRepo ? 'Frontend' : 'GitHub'
  return (
    <div className="sources">
      <a
        className="source inline-link"
        href={p.repo}
        target="_blank"
        rel="noopener"
        aria-label={
          p.title +
          (p.privateApiRepo ? ' frontend' : '') +
          ' on GitHub' +
          (restricted ? ', private · access required' : '')
        }
      >
        {restricted ? (
          <>
            <LockKeyhole size={14} />
            Private · access required
          </>
        ) : (
          label
        )}{' '}
        <ArrowUpRight size={16} />
      </a>
      {p.privateApiRepo && (
        <a
          className="source inline-link"
          href={p.privateApiRepo}
          target="_blank"
          rel="noopener"
          aria-label={'Tutor API · Private GitHub repository for ' + p.title + ', access required'}
        >
          <LockKeyhole size={14} /> Tutor API · Private <ArrowUpRight size={16} />
        </a>
      )}
    </div>
  )
}
function Tags({ p }: { p: Project }) {
  return (
    <ul className="tags">
      {p.tags.map((t) => (
        <li key={t}>{t}</li>
      ))}
    </ul>
  )
}
function Card({ index }: { index: number }) {
  const p = projects[index],
    open = useContext(ShowProject),
    ref = useRef<HTMLDivElement>(null)
  const { reduced, fine } = useMotion()
  useLayoutEffect(() => {
    if (reduced || index < 2) return
    const button = ref.current!
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          button.classList.add('unveil')
          io.disconnect()
        }
      },
      { threshold: 0.06 },
    )
    io.observe(button)
    return () => io.disconnect()
  }, [index, reduced])
  return (
    <article id={'project-' + index} style={projectStyle(p)}>
      <div
        className="media"
        ref={ref}
        onPointerMove={(e) => {
          if (!fine || reduced) return
          const b = e.currentTarget.getBoundingClientRect(),
            x = (e.clientX - b.left) / b.width - 0.5,
            y = (e.clientY - b.top) / b.height - 0.5
          const el = e.currentTarget.firstElementChild as HTMLElement
          el.style.transform = 'rotateX(' + -y * 8 + 'deg) rotateY(' + x * 8 + 'deg)'
          el.style.setProperty('--dx', x * 12 + 'px')
          el.style.setProperty('--dy', y * 12 + 'px')
        }}
        onPointerLeave={(e) => e.currentTarget.firstElementChild?.removeAttribute('style')}
      >
        <Preview p={p} />
        <button
          data-cursor="VIEW"
          aria-label={'View ' + p.title + ' details'}
          onClick={() => open(index)}
        />
      </div>
      <div className="card-copy">
        <h3>{p.title}</h3>
        <p>{p.summary}</p>
        <Tags p={p} />
        <div className="actions">
          <button
            className="inline-link"
            onClick={() => open(index)}
            aria-label={'View details for ' + p.title}
          >
            View details <ArrowRight size={17} />
          </button>
          <Sources p={p} />
        </div>
      </div>
    </article>
  )
}
export function Projects() {
  return (
    <section id="projects" aria-labelledby="selected">
      <div className="work-horizon" aria-hidden="true">
        <svg viewBox="0 0 1000 100" preserveAspectRatio="none" fill="none">
          <defs>
            <linearGradient id="work-rim">
              <stop stopColor="#758092" />
              <stop offset=".22" stopColor="#edf2f4" />
              <stop offset=".45" stopColor="#8993a3" />
              <stop offset=".68" stopColor="#fff" />
              <stop offset="1" stopColor="#81889a" />
            </linearGradient>
          </defs>
          <path d="M0 78 Q500 -62 1000 78 V102 H0Z" fill="var(--canvas)" />
          <path d="M0 78 Q500 -62 1000 78 V96 Q500 -44 0 96Z" fill="url(#work-rim)" opacity=".18" />
          <path d="M0 96 Q500 -44 1000 96" stroke="url(#work-rim)" strokeWidth="2" />
          <path d="M0 78 Q500 -62 1000 78" stroke="var(--accent)" />
        </svg>
        <i />
      </div>
      <div className="gallery-surface">
        <div className="wrap">
          <div className="section-top">
            <h2 tabIndex={-1} id="selected">
              Selected <em>work.</em>
            </h2>
            <div className="gallery-controls">
              <PlaybackToggle />
              <span className="label">01 — {projects.length}</span>
            </div>
          </div>
          <div className="gallery">
            {projects.map((p, i) => (
              <Card key={p.slug} index={i} />
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
export function ProjectProvider({ children }: { children: React.ReactNode }) {
  const [index, setIndex] = useState<number | null>(null)
  const [paused, setPaused] = useState(false)
  const positions = useRef(new Map<string, number>())
  const dialog = useRef<HTMLDialogElement>(null),
    origin = useRef<HTMLElement | null>(null)
  const { lock, unlock, reduced } = useMotion()
  const p = index === null ? null : projects[index]
  useLayoutEffect(() => () => unlock('dialog'), [unlock])
  function show(i: number) {
    const el = dialog.current!
    const first = !el.open
    if (first) origin.current = document.activeElement as HTMLElement
    const media = document.querySelector<HTMLElement>('#project-' + i + ' .project-preview')!
    const r = media.getBoundingClientRect()
    const canMove =
      first && !reduced && r.bottom > 60 && r.top < innerHeight && document.startViewTransition
    function update() {
      media.style.viewTransitionName = ''
      flushSync(() => setIndex(i))
      if (first) {
        lock('dialog')
        el.showModal()
      }
      el.scrollTop = 0
      el.querySelector('h2')?.focus({ preventScroll: true })
    }
    if (canMove) {
      media.style.viewTransitionName = 'case-image'
      document.startViewTransition(update)
    } else update()
  }
  return (
    <Playback.Provider
      value={{ paused, toggle: () => setPaused((value) => !value), caseOpen: !!p, positions }}
    >
      <ShowProject.Provider value={show}>
        {children}
        <dialog
          ref={dialog}
          className="case"
          aria-labelledby="case-title"
          data-lenis-prevent=""
          onClick={(e) => {
            if (e.target === dialog.current) dialog.current.close()
          }}
          onClose={() => {
            unlock('dialog')
            origin.current?.focus({ preventScroll: true })
            setIndex(null)
          }}
        >
          {p && index !== null && (
            <div style={projectStyle(p)}>
              <Preview p={p} detail />
              <div className="case-controls">
                {'recording' in p.preview && <PlaybackToggle />}
                <button
                  className="icon close"
                  onClick={() => dialog.current?.close()}
                  aria-label="Close case study"
                >
                  <X />
                </button>
              </div>
              <div className="story">
                <h2 id="case-title" tabIndex={-1}>
                  {p.title}
                </h2>
                <Tags p={p} />
                {Object.entries({
                  'The problem': p.problem,
                  'My contribution': p.contribution,
                  'How it works': p.process,
                  Result: p.result,
                }).map(([label, value]) => (
                  <div key={label}>
                    <h3>{label}</h3>
                    <p>{value}</p>
                  </div>
                ))}
                <div className="actions">
                  <Sources p={p} />
                </div>
              </div>
            </div>
          )}
        </dialog>
      </ShowProject.Provider>
    </Playback.Provider>
  )
}
