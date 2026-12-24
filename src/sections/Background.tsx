import { useContext, useState } from 'react'
import { ArrowUpRight, Plus } from 'lucide-react'
import { ShowProject } from './Projects'
import { profile, type Portrait } from '../data/profile'
import { projects } from '../data/projects'
export function Frame({ portrait }: { portrait: Portrait | null }) {
  const [failed, setFailed] = useState('')
  const p = portrait?.src && portrait.src !== failed ? portrait : null
  return (
    <div className="portrait" aria-hidden={!p || undefined}>
      {p && (
        <img
          src={p.src}
          alt={p.alt}
          loading="lazy"
          width="960"
          height="1200"
          style={{ objectPosition: p.position }}
          onError={() => setFailed(p.src)}
        />
      )}
    </div>
  )
}
export function About() {
  const show = useContext(ShowProject)
  return (
    <section id="about" className="wrap chapter">
      <div className="about-title">
        <p className="label">
          About me <span>/</span> Bilimora, India
        </p>
        <h2 tabIndex={-1}>
          I like knowing
          <br />
          <em>how things work.</em>
        </h2>
      </div>
      <div className="portrait-area">
        <svg viewBox="0 0 600 440" aria-hidden="true">
          <g transform="rotate(19 300 220)">
            <ellipse cx="300" cy="220" rx="320" ry="74" />
            <path d="M300 146A320 74 0 0 1 620 220" pathLength={1} />
            <circle cx="620" cy="220" r="3" />
          </g>
        </svg>
        <Frame portrait={profile.portrait} />
      </div>
      <div className="bio">
        <p>
          That curiosity led me to build{' '}
          <span className="whitespace-nowrap">
            <button className="textlink" onClick={() => show(0)}>
              CommitVerse
            </button>
            ,
          </span>{' '}
          my own version-control engine in Python. I wanted to understand what happens when I make a
          commit or switch branches.
        </p>
        <p>
          I’m a final-year Computer Engineering student at Uka Tarsadia University. During my
          internship at Toshal Infotech, I built tools that turn a day’s news into a short email and
          help people compare career paths.
        </p>
        <p>Away from the screen, I enjoy football, chess and travelling.</p>
      </div>
    </section>
  )
}
export function Background() {
  const show = useContext(ShowProject),
    r = profile.role
  const project = (i: number) => (
    <button className="textlink" onClick={() => show(i)}>
      {projects[i].title}
    </button>
  )
  return (
    <>
      <section id="experience" className="wrap chapter">
        <h2 tabIndex={-1}>Experience.</h2>
        <div className="event">
          <span>{r.year}</span>
          <div className="role">
            <h3>{r.title}</h3>
            <p>
              {r.company} · {r.place}
            </p>
            <p>
              I worked on Python applications and AI agents through mentor-guided assignments. Two
              projects brought the pieces together.
            </p>
            <ul>
              <li>
                {project(3)} collected articles and transcripts, ranked summaries and assembled a
                daily email digest.
              </li>
              <li>
                {project(1)} turned a user profile into career comparisons with a FastAPI backend
                and interactive charts.
              </li>
            </ul>
            <details>
              <summary>
                More internship work <Plus size={20} />
              </summary>
              <p>
                In the {project(4)}, I routed subtasks to different workers. I used short-term
                memory to keep recent messages in {project(6)} and validated event requests before
                taking action in {project(5)}.
              </p>
            </details>
            {r.certificate && (
              <a className="inline-link" href={r.certificate} target="_blank" rel="noopener">
                View certificate <ArrowUpRight />
              </a>
            )}
          </div>
        </div>
      </section>
      <section id="education" className="wrap chapter">
        <h2 tabIndex={-1}>Education.</h2>
        {profile.education.map(([year, name, school]) => (
          <div className="event" key={year}>
            <span>{year}</span>
            <div>
              <h3>{name}</h3>
              <p>{school}</p>
            </div>
          </div>
        ))}
      </section>
      <section id="github" className="wrap chapter">
        <div className="section-top">
          <h2 tabIndex={-1}>
            On <em>GitHub.</em>
          </h2>
          <a href={profile.github} className="inline-link" target="_blank" rel="noopener">
            @piyushhh-04 <ArrowUpRight size={18} />
          </a>
        </div>
        <div className="repos">
          {[projects[0], projects[1], projects[4]].map((p) => (
            <a key={p.slug} href={p.repo} target="_blank" rel="noopener">
              <span className="label">{p.tags[0]}</span>
              <span>
                {p.title} <ArrowUpRight />
              </span>
            </a>
          ))}
        </div>
      </section>
    </>
  )
}
