import { useId } from 'react'
import { projects } from '../data/projects'
import {
  GitMerge,
  GitBranch,
  UserRound,
  Flag,
  Timer,
  SlidersHorizontal,
  ListChecks,
  FileText,
  Video,
  Mail,
  BrainCircuit,
  Route,
  Search,
  Layers,
  Globe,
  Server,
  Stars,
  CalendarDays,
  type LucideIcon,
} from 'lucide-react'

type Node = [number, number, string, LucideIcon]
const charts: { paths: string[]; nodes: Node[] }[] = [
  {
    paths: ['M60 225H501', 'M119 225C178 225 157 113 237 113H306C378 113 358 225 422 225'],
    nodes: [
      [119, 225, 'Commit', GitBranch],
      [282, 113, 'Review', FileText],
      [422, 225, 'Merge', GitMerge],
    ],
  },
  {
    paths: ['M113 175C240 175 211 86 324 86H445M113 175C240 175 211 254 324 254H445'],
    nodes: [
      [113, 175, 'Profile', UserRound],
      [426, 86, 'Path A', Flag],
      [426, 254, 'Path B', Flag],
    ],
  },
  {
    paths: ['M88 163H472'],
    nodes: [
      [91, 163, 'Difficulty', SlidersHorizontal],
      [280, 163, 'Round', Timer],
      [469, 163, 'Review', ListChecks],
    ],
  },
  {
    paths: ['M84 85C191 85 153 165 249 165H464M84 241C191 241 153 165 249 165'],
    nodes: [
      [84, 85, 'Articles', FileText],
      [84, 241, 'Videos', Video],
      [254, 165, 'Summarize', BrainCircuit],
      [457, 165, 'Top ten', Mail],
    ],
  },
  {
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
  {
    paths: ['M145 120C275 120 265 212 410 212'],
    nodes: [
      [145, 120, 'Study · 9 am', CalendarDays],
      [410, 212, 'Study · 2 pm', CalendarDays],
    ],
  },
  { paths: [], nodes: [] },
  {
    paths: ['M90 165H470M280 165C290 38 460 38 470 165'],
    nodes: [
      [90, 165, 'Browser', Globe],
      [280, 165, 'Express', Server],
      [470, 165, 'Gemini', Stars],
    ],
  },
  { paths: [], nodes: [] },
  { paths: ['M66 176H494'], nodes: [] },
  {
    paths: ['M90 165H470'],
    nodes: [
      [90, 165, 'Bank', Layers],
      [280, 165, 'Select', ListChecks],
      [470, 165, 'Paper', FileText],
    ],
  },
  {
    paths: ['M90 165H470'],
    nodes: [
      [90, 165, 'Send', Mail],
      [280, 165, 'Server', Server],
      [470, 165, 'Receive', Mail],
    ],
  },
  {
    paths: ['M90 165H470'],
    nodes: [
      [90, 165, 'Geometry', Layers],
      [280, 165, 'ASCII', FileText],
      [470, 165, 'Animate', Stars],
    ],
  },
  {
    paths: ['M90 165H470'],
    nodes: [
      [90, 165, 'Menu', FileText],
      [280, 165, 'Cart', ListChecks],
      [470, 165, 'Order', Flag],
    ],
  },
]
export function Diagram({ index }: { index: number }) {
  const id = 'metal' + useId().replace(/[^a-z0-9]/gi, '')
  const { paths, nodes } = charts[index]
  const stroke = 'url(#' + id + ')'
  return (
    <div className={'diagram d' + index}>
      <svg viewBox="0 0 560 350" role="img" aria-label={projects[index].alt}>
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
        {index === 0 && (
          <>
            {[68, 270, 496].map((x) => (
              <circle key={x} cx={x} cy={225} r="8" fill={stroke} />
            ))}
            <circle cx="220" cy="114" r="7" fill={stroke} />
          </>
        )}
        {index === 1 &&
          [272, 334].map((x) => (
            <g key={x}>
              <circle cx={x} cy={x === 272 ? 96 : 86} r="8" fill={stroke} />
              <circle cx={x} cy={x === 272 ? 244 : 254} r="8" fill={stroke} />
            </g>
          ))}
        {index === 6 && (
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
        {index === 8 && (
          <g className="node">
            <path d="M145 143 280 43 415 143V285H145Z" fill="#444957" />
            <rect x="177" y="94" width="206" height="170" rx="9" fill="#edf2f4" />
            <path d="M145 143 280 229 415 143V285H145Z" fill={stroke} />
            <path d="M145 285 280 200 415 285" fill="#b9b8bf" stroke="#edf2f4" />
            <circle cx="280" cy="210" r="20" fill={stroke} />
          </g>
        )}
        {index === 9 &&
          ['0732454', '5f76d8f'].map((s, i) => (
            <g key={s} transform={'translate(' + (158 + 244 * i) + ' 176)'}>
              <circle r="18" fill={stroke} />
              <circle r="10" fill="var(--node)" />
              <text y="-46">{i ? 'two' : 'one'}.txt</text>
              <text y="60" style={{ fontFamily: 'monospace' }}>
                {s}
              </text>
            </g>
          ))}
      </svg>
    </div>
  )
}
