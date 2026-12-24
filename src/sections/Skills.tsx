import { useContext, useRef, useLayoutEffect, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Pause,
  Play,
  LayoutGrid,
  Orbit,
  Network,
  Database,
  Cloud,
  Pencil,
  Sparkles,
  Code2,
  ArrowUpRight,
} from 'lucide-react'
import gsap from 'gsap'
import { skills, learning } from '../data/skills'
import { useMotion } from '../motion/Motion'
import { ShowProject } from './Projects'
import { projects } from '../data/projects'
import '../styles/skills.css'

const sequence = [0, 3, 1, 4, 5, 6, 7, 8, 2]
const shortcuts = [
  { skill: 'Python', projects: ['CommitVerse', 'AI Calendar Agent'] },
  { skill: 'FastAPI', projects: ['CareerSim AI', 'CommitVerse'] },
  { skill: 'PostgreSQL', projects: ['CommitVerse', 'AI News Aggregator'] },
  { skill: 'Docker', projects: ['AI News Aggregator', 'CommitVerse'] },
  { skill: 'AI agents', projects: ['Multi-Agent Research Assistant', 'AI Calendar Agent'] },
]
const brands: Record<string, string> = {
  Python: 'python',
  FastAPI: 'fastapi',
  PostgreSQL: 'postgresql',
  Docker: 'docker',
  JavaScript: 'javascript',
  'Node.js': 'nodejs',
}
function Mark({ name }: { name: string }) {
  if (brands[name])
    return <img className="skill-mark" src={'/skill-icons/' + brands[name] + '.svg'} alt="" />
  const Glyph =
    name === 'SQL'
      ? Database
      : name === 'REST APIs'
        ? Cloud
        : name === 'prompt writing'
          ? Pencil
          : name === 'Gemini'
            ? Sparkles
            : name === 'AI agents'
              ? Network
              : Code2
  return <Glyph className="skill-mark" aria-hidden="true" strokeWidth={1.5} />
}
const poses = [
  [0, 0, 1, 1, 1],
  [468, -10, 0.74, 0.8, 1],
  [565, 0, 0.58, 0.54, 0.28],
  [360, -8, 0.52, 0.48, 0],
  [0, -30, 0.45, 0.42, 0],
]
const step = (Math.PI * 2) / skills.length
export function Skills() {
  const { reduced } = useMotion()
  const [all, setAll] = useState(navigator.hardwareConcurrency <= 2),
    [paused, setPaused] = useState(false)
  const openProject = useContext(ShowProject)
  const [front, setFront] = useState(0)
  const [announcement, announce] = useState('')
  const firstHold = useRef(2400)
  const firstRects = useRef<DOMRect[]>([])
  const grid = all || reduced
  const track = useRef<HTMLOListElement>(null)
  const state = useRef({
    angle: 0,
    target: 0,
    drag: false,
    pending: false,
    startY: 0,
    startX: 0,
    startA: 0,
    velocity: 0,
    last: 0,
    time: 0,
    hover: false,
  })
  useLayoutEffect(() => {
    const el = track.current!,
      s = state.current,
      items = Array.from(el.children) as HTMLElement[]
    items.forEach((item) => item.getAnimations().forEach((animation) => animation.cancel()))
    if (grid) {
      delete el.dataset.moving
      items.forEach((i) => {
        i.removeAttribute('style')
        i.inert = false
      })
      firstRects.current.forEach((before, i) => {
        const item = items[i],
          after = item.getBoundingClientRect()
        if (!reduced && before.width)
          item.animate(
            [
              {
                transform: `translate(${before.x - after.x}px, ${before.y - after.y}px) scale(${before.width / after.width}, ${before.height / after.height})`,
                transformOrigin: 'top left',
                opacity: 0.4,
              },
              { transform: 'none', opacity: 1 },
            ],
            { duration: 550, easing: 'ease-out' },
          )
      })
      firstRects.current = []
      return
    }
    let lastFront = -1
    let visible = true,
      radius = 0,
      old = Infinity
    function render() {
      if (old === s.angle) return
      old = s.angle
      items.forEach((item, i) => {
        const d = ((sequence.indexOf(i) - s.angle / step + 49.5) % 9) - 4.5
        const depth = Math.abs(d),
          slot = Math.min(3, Math.floor(depth)),
          mix = Math.min(1, depth - slot)
        const pose = poses[slot].map((v, j) => v + (poses[slot + 1][j] - v) * mix)
        item.style.transform = `translate(-50%,-50%) translate(${Math.sign(d) * pose[0] * radius}px,${pose[1] * radius}px) perspective(850px) rotateY(${-Math.sign(d) * Math.min(depth, 1) * 19}deg) scale(${pose[2]},${pose[3]})`
        item.style.zIndex = String(Math.round(100 - depth * 20))
        item.style.opacity = String(pose[4])
        item.inert = depth > 0.5
        if (depth < 0.5 && lastFront !== i) {
          lastFront = i
          setFront(i)
        }
      })
    }
    const resize = new ResizeObserver(() => {
      radius = Math.max(el.clientWidth / 1586, Math.min(el.clientWidth * 0.65, 430) / 500)
      old = Infinity
      render()
      firstRects.current.forEach((before, i) => {
        const card = items[i],
          after = card.getBoundingClientRect()
        card.animate(
          [
            {
              translate: `${before.x + before.width / 2 - after.x - after.width / 2}px ${before.y + before.height / 2 - after.y - after.height / 2}px`,
              opacity: 0.35,
            },
            { translate: '0 0', opacity: Number(card.style.opacity) },
          ],
          { duration: 550, easing: 'ease-out' },
        )
      })
      firstRects.current = []
    })
    resize.observe(el)
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting))
    io.observe(el)
    const tick = (_: number, dt: number) => {
      if (!visible || document.hidden) return
      firstHold.current = Math.max(0, firstHold.current - dt)
      if (!s.drag) {
        if (
          !firstHold.current &&
          !paused &&
          !s.hover &&
          !el.parentElement?.matches(':focus-within:not(:has(.play:focus))')
        )
          s.target += (Math.min(50, dt) * 2 * Math.PI) / 88000
        s.angle += (s.target - s.angle) * (1 - Math.exp(-dt / 105))
        if (Math.abs(s.angle - s.target) < 0.0001) s.angle = s.target
        if (Math.abs(s.angle) > 2 * Math.PI) {
          const turn = Math.sign(s.angle) * Math.PI * 2
          s.angle -= turn
          s.target -= turn
        }
      }
      const moving = Number.isFinite(old) && Math.abs(s.angle - old) > 0.00002
      if (moving !== el.hasAttribute('data-moving')) el.toggleAttribute('data-moving', moving)
      render()
    }
    gsap.ticker.add(tick)
    return () => {
      gsap.ticker.remove(tick)
      io.disconnect()
      resize.disconnect()
      s.drag = false
    }
  }, [grid, paused, reduced])
  function move(dir: number) {
    setPaused(true)
    const s = state.current
    s.target = (Math.round(s.target / step) + dir) * step
    announce(skills[sequence[((Math.round(s.target / step) % 9) + 9) % 9]][0])
  }
  function end() {
    const s = state.current
    s.pending = false
    if (!s.drag) return
    s.drag = false
    s.target =
      Math.round((s.angle + Math.max(-step, Math.min(step, s.velocity * 94))) / step) * step
  }
  return (
    <section id="skills" className="chapter">
      <div className="wrap section-top">
        <h2 tabIndex={-1}>Skills.</h2>
        {!reduced && (
          <button
            className="inline-link"
            onClick={() => {
              firstRects.current = Array.from(track.current!.children, (x) =>
                x.getBoundingClientRect(),
              )
              setAll(!all)
            }}
          >
            {all ? <Orbit size={18} /> : <LayoutGrid size={18} />}
            {all ? 'Show orbit' : 'Show all skills'}
          </button>
        )}
      </div>
      <div className="core-stack wrap">
        <span>Core stack</span>
        {shortcuts.map(({ skill }) => {
          const index = skills.findIndex(([, , names]) => names.includes(skill))
          return (
            <button
              key={skill}
              aria-pressed={index === front}
              onClick={() => {
                const s = state.current
                s.target =
                  s.angle + (((sequence.indexOf(index) - s.angle / step + 49.5) % 9) - 4.5) * step
                setPaused(true)
                setFront(index)
                announce(skill + ' · ' + skills[index][0])
                if (grid) {
                  s.angle = s.target
                  ;(track.current!.children[index] as HTMLElement).focus()
                }
              }}
            >
              <Mark name={skill} />
              {skill === 'AI agents' ? 'AI Agents' : skill}
            </button>
          )
        })}
      </div>
      <span className="sr-only" role="status">
        {announcement}
      </span>
      <div className="deck">
        <ol
          ref={track}
          className={grid ? 'skills-grid wrap' : 'orbit'}
          data-cursor={grid ? undefined : 'DRAG'}
          onPointerEnter={(e) => {
            state.current.hover = e.pointerType === 'mouse'
          }}
          onPointerLeave={() => (state.current.hover = false)}
          onPointerDown={(e) => {
            if (grid || e.button !== 0 || (e.target as Element).closest('button,a')) return
            const s = state.current

            Object.assign(s, {
              pending: true,
              startY: e.clientY,
              startX: e.clientX,
              last: e.clientX,
              time: e.timeStamp,
              startA: s.angle,
              velocity: 0,
            })
          }}
          onPointerMove={(e) => {
            const s = state.current
            if (s.pending && !s.drag) {
              const dx = Math.abs(e.clientX - s.startX),
                dy = Math.abs(e.clientY - s.startY)
              if (dy > 6 && dy > dx) {
                s.pending = false
                return
              }
              if (dx < 5) return
              s.drag = true
              s.pending = false
              e.currentTarget.setPointerCapture(e.pointerId)
            }
            if (!s.drag) return
            const k = step / Math.min(300, innerWidth * 0.55)
            s.angle = s.startA + (s.startX - e.clientX) * k
            s.velocity = ((s.last - e.clientX) * k) / Math.max(8, e.timeStamp - s.time)
            s.last = e.clientX
            s.time = e.timeStamp
          }}
          onPointerUp={() => {
            state.current.pending = false
            if (state.current.drag) {
              end()
              setPaused(true)
            }
          }}
          onPointerCancel={end}
          onLostPointerCapture={end}
        >
          {skills.map(([name, Icon, items], i) => (
            <li key={name} tabIndex={-1} className={front === i ? 'skill-front' : undefined}>
              <div className="flex items-center justify-between">
                <Icon size={32} strokeWidth={1.35} />
                <span className="label">0{i + 1} / 09</span>
              </div>
              <h3>{name}</h3>
              <ul>
                {items.map((item) => (
                  <li
                    key={item}
                    className={
                      item === 'Python'
                        ? 'primary-skill'
                        : shortcuts.some((x) => x.skill === item)
                          ? 'selected-skill'
                          : undefined
                    }
                  >
                    <Mark name={item} />
                    {item}
                    {item === 'Python' && <span>Primary</span>}
                    {learning.has(item) && <small>Learning</small>}
                  </li>
                ))}
              </ul>
              {(grid || front === i) &&
                shortcuts
                  .filter((x) => items.includes(x.skill))
                  .map((x) => (
                    <div className="skill-evidence" key={x.skill}>
                      <span>Used in</span>
                      <div>
                        {x.projects.map((title) => {
                          const index = projects.findIndex((p) => p.title === title)
                          return (
                            index >= 0 && (
                              <button key={title} onClick={() => openProject(index)}>
                                {title}
                                <ArrowUpRight size={15} />
                              </button>
                            )
                          )
                        })}
                      </div>
                    </div>
                  ))}
            </li>
          ))}
        </ol>
        {!grid && (
          <div className="controls flex justify-center gap-3">
            <button className="icon" aria-label="Previous skill" onClick={() => move(-1)}>
              <ArrowLeft size={20} />
            </button>
            <button
              className="play"
              onClick={(e) => {
                setPaused(!paused)
                if (paused) {
                  state.current.hover = false
                  e.currentTarget.focus({ preventScroll: true })
                }
              }}
            >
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
      </div>
    </section>
  )
}
