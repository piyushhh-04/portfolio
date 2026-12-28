import { useId } from 'react'
import type { DiagramName } from '../data/projects'
import {
  FileText,
  Video,
  Mail,
  BrainCircuit,
  Route,
  Search,
  Layers,
  CalendarDays,
  type LucideIcon,
} from 'lucide-react'

type Node = [number, number, string, LucideIcon]
const charts: Record<DiagramName, { paths: string[]; nodes: Node[] }> = {
  news: {
    paths: ['M84 85C191 85 153 165 249 165H464M84 241C191 241 153 165 249 165'],
    nodes: [
      [84, 85, 'Articles', FileText],
      [84, 241, 'Videos', Video],
      [254, 165, 'Summarize', BrainCircuit],
      [457, 165, 'Top ten', Mail],
    ],
  },
  research: {
    paths: [
      'M82 166C180 166 159 85 271 85S370 166 478 166M82 166C180 166 159 245 271 245S370 166 478 166',
    ],
    nodes: [
      [82, 166, 'Plan', Route],
      [280, 85, 'Research', Search],
      [280, 245, 'Tool', Layers],
      [478, 166, 'Answer', FileText],
    ],
  },
  calendar: {
    paths: ['M145 120C275 120 265 212 410 212'],
    nodes: [
      [145, 120, 'Study · 9 am', CalendarDays],
      [410, 212, 'Study · 2 pm', CalendarDays],
    ],
  },
  terminal: { paths: [], nodes: [] },
}

export function Diagram({ name, alt }: { name: DiagramName; alt: string }) {
  const id = 'metal' + useId().replace(/[^a-z0-9]/gi, '')
  const { paths, nodes } = charts[name]
  const stroke = 'url(#' + id + ')'
  return (
    <svg viewBox="0 0 560 350" role="img" aria-label={alt}>
      <defs>
        <linearGradient id={id} x2=".25" y2="1">
          <stop stopColor="#fff" />
          <stop offset=".24" stopColor="#abb4c5" />
          <stop offset=".58" stopColor="#535763" />
          <stop offset=".8" stopColor="#e9e2dc" />
          <stop offset="1" stopColor="#858497" />
        </linearGradient>
        <pattern id={id + 'grid'} width="22" height="22" patternUnits="userSpaceOnUse">
          <circle cx="11" cy="11" r=".9" fill="currentColor" opacity=".32" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={'url(#' + id + 'grid)'} />
      <g stroke="currentColor" fill="none" strokeWidth="2">
        {paths.map((path) => (
          <path key={path} d={path} />
        ))}
      </g>
      {paths.map((path, i) => (
        <circle
          key={path}
          r="5"
          className="pulse"
          fill="currentColor"
          style={{ offsetPath: 'path("' + path + '")', animationDelay: -i + 's' }}
        />
      ))}
      {nodes.map(([x, y, name, Icon]) => (
        <g key={name} transform={'translate(' + x + ' ' + y + ')'}>
          <circle r="40" fill={stroke} className="node" />
          <circle r="37" fill="var(--node)" />
          <Icon x="-16" y="-16" width="32" height="32" strokeWidth={1.5} />
          <text y="72">{name}</text>
        </g>
      ))}
      {name === 'terminal' && (
        <g>
          <rect
            x="70"
            y="70"
            width="420"
            height="210"
            rx="21"
            stroke={stroke}
            strokeWidth="3"
            fill="#151620"
            className="node"
          />
          {[102, 120, 138].map((x) => (
            <circle key={x} cx={x} cy="97" r="5" fill={stroke} />
          ))}
          <g style={{ textAnchor: 'start', fontFamily: 'monospace' }}>
            <text x="101" y="151">
              $ add "Read a chapter"
            </text>
            <text x="101" y="197">
              $ list
            </text>
            <text x="101" y="242">
              01 Read a chapter
            </text>
          </g>
        </g>
      )}
    </svg>
  )
}
