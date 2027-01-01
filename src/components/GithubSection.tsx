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

const getFrom = async (url: string, signal: AbortSignal): Promise<Day[]> => {
  const res = await fetch(url, { signal })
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

const getDays = (signal: AbortSignal) =>
  getFrom('/api/contributions', signal).catch(() => {
    signal.throwIfAborted()
    return getFrom(`https://github-contributions-api.jogruber.de/v4/${USER}?y=last`, signal)
  })

// Months to highlight: 1 = January. Add 7 and 8 to light up July and August too.
const FEATURED = [3, 4, 6, 9, 10, 11, 12]
const month = (date: string) => new Date(date).getUTCMonth() + 1

const getStats = (days: Day[]) => {
  let run = 0,
    streak = 0,
    total = 0,
    active = 0
  for (const day of days) {
    total += day.count
    if (day.count) active++
    run = day.count ? run + 1 : 0
    streak = Math.max(streak, run)
  }
  return { total, active, streak }
}

function Graph({ days, onPick }: { days: Day[]; onPick: (day: Day | null) => void }) {
  // The fallback feed can start partway through a week.
  const offset = days.length ? new Date(days[0].date).getUTCDay() : 0
  const weeks = Math.max(53, Math.ceil((offset + days.length) / 7))
  const lit = new Set(
    days.filter((d) => d.count && FEATURED.includes(month(d.date))).map((d) => d.date.slice(0, 7)),
  )
  return (
    <svg
      viewBox={`0 0 ${30 + weeks * 14} 118`}
      onPointerLeave={(event) => {
        if (event.pointerType !== 'touch') onPick(null)
      }}
    >
      {['Mon', 'Wed', 'Fri'].map((name, i) => (
        <text key={name} x="0" y={43 + i * 28}>
          {name}
        </text>
      ))}
      {days.map((day, i) => {
        const index = i + offset
        const x = 30 + Math.floor(index / 7) * 14
        const starts = index % 7 === 0 && month(day.date) !== month(days[Math.max(0, i - 7)].date)
        return (
          <g key={day.date} className={lit.has(day.date.slice(0, 7)) ? 'lit' : 'dim'}>
            {starts && (
              <text x={x} y="10">
                {new Date(day.date).toLocaleDateString('en', { month: 'short', timeZone: 'UTC' })}
              </text>
            )}
            <rect
              className={`lv${day.level}`}
              x={x}
              y={20 + (index % 7) * 14}
              width="11"
              height="11"
              rx="2.5"
              onPointerEnter={() => onPick(day)}
              onClick={() => onPick(day)}
            />
          </g>
        )
      })}
    </svg>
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
        {/* Keep Contact in place while the graph loads, including on a direct #contact visit. */}
        <div className="gh-chart" aria-hidden={!stats}>
          <div className="gh-main">
            <div
              className="gh-scroll"
              ref={scroller}
              role="img"
              aria-label={stats ? `${plural(stats.total)} on GitHub in the last year` : undefined}
            >
              <Graph days={days ?? []} onPick={setPicked} />
            </div>
            <p className="gh-readout">
              {picked ? `${plural(picked.count)} on ${format(picked.date)}` : 'Hover or tap a day'}
            </p>
          </div>
          <dl className="gh-stats">
            <div>
              <dt>Total contributions</dt>
              <dd>{stats?.total ?? '—'}</dd>
            </div>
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
