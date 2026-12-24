import {
  CodeXml,
  PanelsTopLeft,
  Server,
  BrainCircuit,
  Database,
  GitBranch,
  Terminal,
  Braces,
  Network,
  type LucideIcon,
} from 'lucide-react'
export const skills: [string, LucideIcon, string[]][] = [
  ['Languages', CodeXml, ['Python', 'JavaScript', 'SQL']],
  ['Frontend', PanelsTopLeft, ['HTML', 'CSS', 'React', 'Tailwind CSS', 'Bootstrap']],
  ['Backend', Server, ['FastAPI', 'Node.js', 'Express', 'REST APIs']],
  [
    'AI & LLMs',
    BrainCircuit,
    ['AI agents', 'prompt writing', 'Groq', 'Gemini', 'multi-agent workflows'],
  ],
  ['Databases', Database, ['PostgreSQL', 'MongoDB', 'Firestore']],
  ['Developer tools', GitBranch, ['Git', 'GitHub', 'VS Code']],
  ['Environment', Terminal, ['Docker', 'Linux']],
  ['API development', Braces, ['Postman', 'Pydantic', 'API integration']],
  ['Computer science', Network, ['Data structures', 'algorithms', 'OOP', 'DBMS', 'OS', 'networks']],
]
export const learning = new Set(['Docker', 'Postman', 'AI agents'])
