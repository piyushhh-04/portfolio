// Run once: node tools/skill-icons.mjs
import { copyFileSync, writeFileSync, mkdirSync } from 'node:fs'
import * as si from 'simple-icons'

const out = 'public/skill-icons'
mkdirSync(out, { recursive: true })

const devicon = [
  'python',
  'javascript',
  'html5',
  'css3',
  'react',
  'tailwindcss',
  'bootstrap',
  'fastapi',
  'nodejs',
  'express',
  'postgresql',
  'mongodb',
  'firebase',
  'git',
  'github',
  'vscode',
  'docker',
  'linux',
  'postman',
]
for (const name of devicon)
  copyFileSync(`node_modules/devicon/icons/${name}/${name}-original.svg`, `${out}/${name}.svg`)

for (const [name, icon] of [
  ['gemini', si.siGooglegemini],
  ['pydantic', si.siPydantic],
])
  writeFileSync(`${out}/${name}.svg`, icon.svg.replace('<svg ', `<svg fill="#${icon.hex}" `))

copyFileSync('node_modules/devicon/LICENSE', `${out}/devicon-LICENSE.txt`)

console.log(`${devicon.length + 2} icons written`)
