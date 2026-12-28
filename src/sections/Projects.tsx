import {
  useRef,
  useLayoutEffect,
  useState,
  createContext,
  useContext,
  type CSSProperties,
} from 'react'
import { flushSync } from 'react-dom'
import { ArrowUpRight, ArrowRight, X, LockKeyhole } from 'lucide-react'
import { projects, type Project } from '../data/projects'
import { Diagram } from '../components/Diagram'
import { useMotion } from '../motion/Motion'
export const ShowProject = createContext<(index: number) => void>(() => {})

function projectStyle(p: Project) {
  return { '--project-color': p.color } as CSSProperties
}

function Preview({ p }: { p: Project }) {
  if ('image' in p.preview) {
    return (
      <div className="project-preview screenshot">
        <img
          src={'/images/projects/' + p.preview.image}
          alt={p.alt}
          loading="lazy"
          decoding="async"
        />
      </div>
    )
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
      <div className="gallery-surface">
        <div className="wrap">
          <div className="section-top">
            <h2 tabIndex={-1} id="selected">
              Selected <em>work.</em>
            </h2>
            <span className="label">01 — {projects.length}</span>
          </div>
          <div className="gallery">
            {projects.map((p, i) => (
              <Card key={p.slug} index={i} />
            ))}
          </div>
        </div>
      </div>
      <div className="bevel" aria-hidden="true" />
    </section>
  )
}
export function ProjectProvider({ children }: { children: React.ReactNode }) {
  const [index, setIndex] = useState<number | null>(null)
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
            <Preview p={p} />
            <button
              className="icon close"
              onClick={() => dialog.current?.close()}
              aria-label="Close case study"
            >
              <X />
            </button>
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
  )
}
