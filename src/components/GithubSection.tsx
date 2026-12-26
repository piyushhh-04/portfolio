import { useEffect, useRef, useState } from 'react'
import './GithubSection.css'

type Day = { date: string; count: number; level: number }

const USER = 'piyushhh-04'
const PROFILE = `https://github.com/${USER}`

// Same order as the pins on GitHub. Edit this list when the pins change.
const projects = [
  ['ai-calendar-agent', 'Python', 'AI agent in Python that helps manage calendar events.'],
  ['CareerSim-Ai', 'JavaScript', 'AI based Career Simulator'],
  [
    'CodeQuiz',
    'JavaScript',
    'AI-powered coding quiz web app with a Gemini tutor, built with Node.js, Express and Firebase.',
  ],
  [
    'CommitVerse',
    'Python',
    'Custom Git engine and developer collaboration platform built with Python.',
  ],
  [
    'multi-agent',
    'Python',
    'Multi-agent research assistant in Python: plans, routes and combines tasks into one answer using Groq.',
  ],
  ['MINI-AI-AGENT', 'Python', ''],
]

const getDays = async (signal: AbortSignal): Promise<Day[]> => {
  const res = await fetch(`https://github-contributions-api.jogruber.de/v4/${USER}?y=last`, {
    signal,
  })
  if (!res.ok) throw new Error(`GitHub data: ${res.status}`)
  const { contributions } = await res.json()
  if (
    !Array.isArray(contributions) ||
    !contributions.length ||
    !contributions.every(
      (day) =>
        typeof day?.date === 'string' &&
        Number.isFinite(Date.parse(day.date)) &&
        Number.isInteger(day.count) &&
        day.count >= 0 &&
        Number.isInteger(day.level) &&
        day.level >= 0 &&
        day.level <= 4,
    )
  )
    throw new Error('Invalid GitHub contribution data')
  return contributions
}

const format = (date: string) =>
  new Date(date).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
const plural = (n: number) => `${n} contribution${n === 1 ? '' : 's'}`

const getStats = (days: Day[]) => {
  let run = 0,
    streak = 0,
    total = 0,
    active = 0,
    best = days[0]
  for (const day of days) {
    total += day.count
    if (day.count > 0) active++
    run = day.count ? run + 1 : 0
    streak = Math.max(streak, run)
    if (day.count > best.count) best = day
  }
  return { total, active, streak, best }
}

function Block({ day, index, onPick }: { day: Day; index: number; onPick: (day: Day) => void }) {
  const x = Math.floor(index / 7) * 15 + (6 - (index % 7)) * 7
  const y = (index % 7) * 8
  const t = y - (day.count ? Math.min(80, 6 + Math.sqrt(day.count) * 15) : 3)
  return (
    <g className={`lv${day.level}`} onPointerEnter={() => onPick(day)} onClick={() => onPick(day)}>
      <polygon
        className="top"
        points={`${x},${t} ${x + 10},${t} ${x + 15},${t - 6} ${x + 5},${t - 6}`}
      />
      <polygon
        className="side"
        points={`${x + 10},${y} ${x + 15},${y - 6} ${x + 15},${t - 6} ${x + 10},${t}`}
      />
      <rect className="front" x={x} y={t} width="10" height={y - t} />
    </g>
  )
}

export default function GithubSection() {
  const [days, setDays] = useState<Day[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [picked, setPicked] = useState<Day | null>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort(), 12000)
    let active = true
    getDays(controller.signal)
      .then((data) => {
        if (active) setDays(data)
      })
      .catch(() => {
        if (active) setFailed(true)
      })
      .finally(() => clearTimeout(timeout))
    return () => {
      active = false
      clearTimeout(timeout)
      controller.abort()
    }
  }, [])

  // On phones, start at the newest weeks
  useEffect(() => {
    if (days && scroller.current) scroller.current.scrollLeft = scroller.current.scrollWidth
  }, [days])

  const stats = days?.length ? getStats(days) : null

  return (
    <section id="github" className="wrap chapter gh">
      <h2 tabIndex={-1}>
        Built in <em>public.</em>
      </h2>

      <div className="gh-activity">
        {!stats && (
          <p className="gh-status">
            {failed ? (
              <>
                GitHub data did not load.{' '}
                <a className="textlink" href={PROFILE}>
                  See my profile on GitHub
                </a>
                .
              </>
            ) : (
              'Loading contributions…'
            )}
          </p>
        )}
        {/* Keep Contact in place while the skyline loads, including on a direct #contact visit. */}
        <div className="gh-chart" aria-hidden={!stats}>
          <p className="gh-readout">
            {picked
              ? `${plural(picked.count)} on ${format(picked.date)}`
              : stats && `${plural(stats.total)} in the last year`}
          </p>
          <div className="gh-scroll" ref={scroller}>
            <svg
              viewBox="-4 -92 848 144"
              role="img"
              aria-label={stats ? `${plural(stats.total)} on GitHub in the last year` : undefined}
              onPointerLeave={() => setPicked(null)}
            >
              {days?.map((day, i) => (
                <Block key={day.date} day={day} index={i} onPick={setPicked} />
              ))}
            </svg>
          </div>
          <div className="gh-legend" aria-hidden="true">
            Less{' '}
            {[0, 1, 2, 3, 4].map((n) => (
              <i key={n} style={{ background: `var(--l${n})` }} />
            ))}{' '}
            More
          </div>
          <dl className="gh-stats">
            <div>
              <dt>Active days</dt>
              <dd>{stats?.active ?? '—'}</dd>
            </div>
            <div>
              <dt>Longest streak</dt>
              <dd>
                {stats?.streak ?? '—'} {stats?.streak === 1 ? 'day' : 'days'}
              </dd>
            </div>
            <div>
              <dt>Busiest day</dt>
              <dd>
                {stats?.best.count ?? '—'} <small>{stats ? format(stats.best.date) : '—'}</small>
              </dd>
            </div>
          </dl>
        </div>
      </div>

      <h3>Pinned projects</h3>
      <ul className="gh-projects">
        {projects.map(([name, language, about]) => (
          <li key={name}>
            <a href={`${PROFILE}/${name}`} target="_blank" rel="noopener noreferrer">
              <strong>{name}</strong>
              <span>{about}</span>
              <small>{language}</small>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}
