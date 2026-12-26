import { useContext, useRef, useLayoutEffect, useState } from 'react'
import {
  Pause,
  Play,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  LayoutGrid,
  Orbit,
  Network,
  Database,
  Cloud,
  Pencil,
  Code2,
  BrainCircuit,
  Workflow,
  Cable,
  ListTree,
  Route,
  Boxes,
  Monitor,
  type LucideIcon,
} from 'lucide-react'
import gsap from 'gsap'
import { skills, learning } from '../data/skills'
import { useMotion } from '../motion/Motion'
import { ShowProject } from './Projects'
import { projects } from '../data/projects'
import '../styles/skills.css'

const shortcuts = [
  { skill: 'Python', projects: ['CommitVerse', 'AI Calendar Agent'] },
  { skill: 'FastAPI', projects: ['CareerSim AI', 'CommitVerse'] },
  { skill: 'PostgreSQL', projects: ['CommitVerse', 'AI News Aggregator'] },
  { skill: 'Docker', projects: ['AI News Aggregator', 'CommitVerse'] },
  { skill: 'AI agents', projects: ['Multi-Agent Research Assistant', 'AI Calendar Agent'] },
]
const brands: Record<string, string> = {
  Python: 'python',
  JavaScript: 'javascript',
  HTML: 'html5',
  CSS: 'css3',
  React: 'react',
  'Tailwind CSS': 'tailwindcss',
  Bootstrap: 'bootstrap',
  FastAPI: 'fastapi',
  'Node.js': 'nodejs',
  Express: 'express',
  Gemini: 'gemini',
  PostgreSQL: 'postgresql',
  MongoDB: 'mongodb',
  Firestore: 'firebase',
  Git: 'git',
  GitHub: 'github',
  'VS Code': 'vscode',
  Docker: 'docker',
  Linux: 'linux',
  Postman: 'postman',
  Pydantic: 'pydantic',
}
// These have no official logo here, so each gets its own coloured icon.
const glyphs: Record<string, [LucideIcon, string]> = {
  SQL: [Database, '#4f9cf9'],
  'REST APIs': [Cloud, '#38bdf8'],
  'AI agents': [Network, '#a78bfa'],
  'prompt writing': [Pencil, '#fbbf24'],
  Groq: [BrainCircuit, '#f55036'],
  'multi-agent workflows': [Workflow, '#f472b6'],
  'API integration': [Cable, '#2dd4bf'],
  'Data structures': [ListTree, '#4ade80'],
  algorithms: [Route, '#fb923c'],
  OOP: [Boxes, '#c084fc'],
  DBMS: [Database, '#22d3ee'],
  OS: [Monitor, '#94a3b8'],
  networks: [Network, '#60a5fa'],
}
function Mark({ name }: { name: string }) {
  if (brands[name]) {
    const mono = name === 'Express' || name === 'GitHub' ? ' invert-dark' : ''
    return <img className={'skill-mark' + mono} src={`/skill-icons/${brands[name]}.svg`} alt="" />
  }
  const [Glyph, color] = glyphs[name] ?? [Code2, 'currentColor']
  return <Glyph className="skill-mark" color={color} aria-hidden="true" strokeWidth={1.75} />
}
function label(name: string) {
  return name === 'AI agents' ? 'AI Agents' : name[0].toUpperCase() + name.slice(1)
}

function Caption({ name }: { name: string }) {
  if (name === 'Python') return <span className="primary-skill">Primary</span>
  return learning.has(name) ? <small>Learning</small> : null
}

function Evidence({ name }: { name: string }) {
  const open = useContext(ShowProject)
  const match = shortcuts.find((entry) => entry.skill === name)
  return (
    <div className="skill-evidence">
      {match && (
        <>
          <span>Used in</span>
          {match.projects.map((title) => {
            const index = projects.findIndex((project) => project.title === title)
            return (
              index >= 0 && (
                <button
                  key={title}
                  onClick={(event) => {
                    event.currentTarget.focus({ preventScroll: true })
                    open(index)
                  }}
                >
                  {title}
                  <ArrowUpRight size={15} />
                </button>
              )
            )
          })}
        </>
      )}
    </div>
  )
}

function SkillGrid() {
  return (
    <ol className="skills-grid">
      {skills.map(([title, Icon, names]) => (
        <li key={title} tabIndex={-1}>
          <Icon aria-hidden="true" size={26} strokeWidth={1.5} />
          <h3>{title}</h3>
          <ul>
            {names.map((name) => (
              <li key={name}>
                <Mark name={name} />
                {name}
                <Caption name={name} />
              </li>
            ))}
          </ul>
          {names
            .filter((name) => shortcuts.some((entry) => entry.skill === name))
            .map((name) => (
              <Evidence key={name} name={name} />
            ))}
        </li>
      ))}
    </ol>
  )
}

function wrap(value: number, count: number) {
  return ((value % count) + count) % count
}

function rotation(index: number) {
  return {
    phase: index,
    target: index,
    hold: 3200,
    manual: false,
    pointer: -1,
    startX: 0,
    startY: 0,
    startPhase: 0,
    dragging: false,
    suppressClick: false,
    spacing: 170,
  }
}

export function Skills() {
  const { reduced, fine } = useMotion()
  const [all, setAll] = useState(false)
  const grid = all || reduced
  const [selection, setSelection] = useState({ category: 0, index: 0 })
  const { category } = selection
  const [front, setFront] = useState(0)
  const [paused, setPaused] = useState(false)
  const [announcement, announce] = useState('')
  const [title, , names] = skills[category]
  const count = names.length
  const track = useRef<HTMLOListElement>(null)
  const section = useRef<HTMLElement>(null)
  const motion = useRef(rotation(0))
  const motionPaused = useRef(false)
  useLayoutEffect(() => {
    motionPaused.current = paused
  }, [paused])

  function select(group: number, index = 0) {
    const [groupName, , list] = skills[group]
    setFront(index)
    setSelection({ category: group, index })
    announce(groupName + ' · ' + label(list[index]))
    if (grid) section.current?.querySelectorAll<HTMLElement>('.skills-grid>li')[group]?.focus()
  }

  useLayoutEffect(() => {
    Object.assign(motion.current, rotation(selection.index))
  }, [selection])
  useLayoutEffect(() => {
    if (grid) return
    const el = track.current!
    const root = section.current!
    const cards = Array.from(el.children) as HTMLElement[]
    const s = motion.current
    // Stop the visible arc at a quarter turn so neighbours never reverse
    // direction on their way to the front in a three-item category.
    const step = Math.min(Math.PI / 2, (2 * Math.PI) / count)
    const radius = 1 / Math.sin(step)
    let visible = false
    let previous = Infinity
    let current = wrap(Math.round(s.phase), count)
    function render() {
      if (previous === s.phase) return
      previous = s.phase
      const active = wrap(Math.round(s.phase), count)
      if (current !== active) {
        current = active
        setFront(active)
      }
      cards.forEach((card, i) => {
        const distance = wrap(i - s.phase + count / 2, count) - count / 2
        const depth = Math.min(1, Math.abs(distance))
        const visibility = Math.max(0, Math.min(1, 3 - 2 * Math.abs(distance)))
        card.hidden = !visibility
        if (!visibility) return
        // A pair slides between two stops. Keep each neighbour on its
        // own side so the faces stay distinct even halfway through a drag.
        const side = count === 2 ? (i === 0 ? -depth : depth) : Math.sin(step * distance) * radius
        card.style.opacity = String((1 - depth * 0.28) * visibility)
        card.style.zIndex = String(Math.round(100 - depth * 90))
        card.style.transform = `translate(-50%,-50%) translateX(${side * s.spacing}px) perspective(800px) rotateY(${-22 * side}deg) scale(${1 - depth * 0.15})`
      })
    }
    const resize = new ResizeObserver(([entry]) => {
      s.spacing = Math.min(174, Math.max(152, entry.contentRect.width * 0.44))
      previous = Infinity
      render()
    })
    resize.observe(el)
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
    })
    observer.observe(el)
    function tick(_: number, elapsed: number) {
      if (!visible || document.hidden || document.documentElement.classList.contains('locked'))
        return
      if (s.pointer !== -1) {
        render()
        return
      }
      const dt = Math.min(50, elapsed)
      if (!s.manual && (motionPaused.current || count === 1)) return
      const focused = document.activeElement
      if (focused?.closest('.skill-evidence')) return
      if (!s.manual) {
        if (
          (root.contains(focused) && focused?.matches(':focus-visible:not(.play, h2)')) ||
          (fine && root.querySelector('.skill-evidence:hover, .skill-face:hover'))
        )
          return
        if (s.phase === s.target) {
          s.hold -= dt
          if (s.hold > 0) return
          s.target = count === 2 ? 1 - s.target : s.target + 1
        }
      }
      s.phase += (s.target - s.phase) * (1 - Math.exp(-dt / 115))
      if (Math.abs(s.target - s.phase) < 0.001) {
        s.phase = s.target = wrap(s.target, count)
        s.hold = 3600
        s.manual = false
      }
      render()
    }
    gsap.ticker.add(tick)
    return () => {
      resize.disconnect()
      observer.disconnect()
      gsap.ticker.remove(tick)
      Object.assign(s, rotation(wrap(Math.round(s.phase), count)))
    }
  }, [grid, category, count, selection, fine])

  function toggleGrid() {
    // A manual step is a selection even if the grid interrupts its first frame.
    const s = motion.current
    if (!grid && s.manual) {
      const index = wrap(s.target, count)
      setFront(index)
      setSelection({ category, index })
    }
    setAll(!all)
  }

  function settle(target: number) {
    const s = motion.current
    s.target = count === 2 ? wrap(target, count) : target
    s.manual = true
    setPaused(true)
    announce(label(names[wrap(target, count)]))
  }
  function move(direction: number) {
    const s = motion.current
    settle((s.manual ? s.target : Math.round(s.phase)) + direction)
  }
  function release(event: React.PointerEvent<HTMLOListElement>) {
    const s = motion.current
    if (s.pointer !== event.pointerId) return
    s.pointer = -1
    if (s.dragging) {
      s.dragging = false
      s.suppressClick = true
      const delta = s.phase - s.startPhase
      const target =
        Math.abs(delta) > 0.22 && Math.abs(delta) < 0.5
          ? Math.round(s.startPhase) + Math.sign(delta)
          : Math.round(s.phase)
      settle(target)
    }
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId)
  }

  return (
    <section id="skills" className="chapter wrap" ref={section}>
      <div className="section-top">
        <h2 tabIndex={-1}>Skills.</h2>
        {!reduced && (
          <button className="inline-link" onClick={toggleGrid}>
            {all ? <Orbit size={18} /> : <LayoutGrid size={18} />}
            {all ? 'Show orbit' : 'Show all skills'}
          </button>
        )}
      </div>
      <div className="core-stack">
        <span className="label">Core stack</span>
        {shortcuts.map(({ skill }) => {
          const group = skills.findIndex(([, , list]) => list.includes(skill))
          return (
            <button
              key={skill}
              aria-pressed={names[front] === skill}
              onClick={() => select(group, skills[group][2].indexOf(skill))}
            >
              <Mark name={skill} />
              {label(skill)}
            </button>
          )
        })}
      </div>
      <span className="sr-only" role="status">
        {announcement}
      </span>
      {grid ? (
        <SkillGrid />
      ) : (
        <>
          <div className="skill-categories">
            <label className="label" htmlFor="skill-category">
              Category
            </label>
            <select
              id="skill-category"
              value={category}
              onChange={(e) => select(Number(e.target.value))}
            >
              {skills.map(([name], i) => (
                <option key={name} value={i}>
                  {name}
                </option>
              ))}
            </select>
            <div role="group" aria-label="Category">
              {skills.map(([name], i) => (
                <button key={name} aria-pressed={category === i} onClick={() => select(i)}>
                  {name}
                </button>
              ))}
            </div>
          </div>
          <ol
            className="orbit"
            key={category}
            ref={track}
            aria-label={title}
            data-cursor={count > 1 ? 'DRAG' : undefined}
            onPointerDown={(event) => {
              if (count < 2 || !event.isPrimary || event.button !== 0) return
              const s = motion.current
              Object.assign(s, {
                pointer: event.pointerId,
                startX: event.clientX,
                startY: event.clientY,
                startPhase: s.phase,
                suppressClick: false,
              })
            }}
            onPointerMove={(event) => {
              const s = motion.current
              if (event.pointerId !== s.pointer) return
              const dx = s.startX - event.clientX
              if (!s.dragging) {
                const dy = Math.abs(event.clientY - s.startY)
                if (Math.max(Math.abs(dx), dy) < 7) return
                if (dy >= Math.abs(dx)) {
                  s.pointer = -1
                  return
                }
                s.dragging = true
                event.currentTarget.setPointerCapture(event.pointerId)
              }
              const offset = dx / s.spacing
              s.phase =
                count === 2
                  ? Math.max(0, Math.min(1, s.startPhase + offset))
                  : s.startPhase + offset
            }}
            onPointerLeave={(event) => {
              if (!motion.current.dragging) release(event)
            }}
            onPointerUp={release}
            onPointerCancel={release}
            onLostPointerCapture={(event) => {
              // Touch transfers implicit capture from the card to the track during a drag.
              if (event.target === event.currentTarget) release(event)
            }}
            onClickCapture={(e) => {
              if (motion.current.suppressClick) {
                e.preventDefault()
                e.stopPropagation()
                motion.current.suppressClick = false
              }
            }}
          >
            {names.map((name, i) => (
              <li className="skill-face" key={name} aria-hidden={i !== front}>
                <Mark name={name} />
                <strong>{label(name)}</strong>
                <Caption name={name} />
              </li>
            ))}
          </ol>
          <Evidence name={names[front]} />
          {count > 1 && (
            <div className="controls flex justify-center gap-3">
              <button className="icon" aria-label="Previous skill" onClick={() => move(-1)}>
                <ArrowLeft size={20} />
              </button>
              <button className="play" onClick={() => setPaused(!paused)}>
                {paused ? (
                  <>
                    <Play size={16} />
                    Play
                  </>
                ) : (
                  <>
                    <Pause size={16} />
                    Pause
                  </>
                )}
              </button>
              <button className="icon" aria-label="Next skill" onClick={() => move(1)}>
                <ArrowRight size={20} />
              </button>
            </div>
          )}
        </>
      )}
    </section>
  )
}
