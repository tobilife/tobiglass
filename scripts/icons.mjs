// Lucide 아이콘(lucide-static, ISC)과 tobiglass 가 직접 그린 아이콘(icons/*.svg, MIT)을 tobiglass 아이콘 데이터로 바꾼다.
// 빌드·타입검사·테스트 전에 돈다. 결과: src/icons/lucide.ts, src/icons/own.ts (생성물, git 에 넣지 않음).
// 사이트용 목록은 iconCatalog() 로 준다.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const require = createRequire(import.meta.url)
const LUCIDE = path.dirname(require.resolve('lucide-static/package.json'))
const OUT = path.join(ROOT, 'src/icons/lucide.ts')
const OWN = path.join(ROOT, 'icons')
const OWN_OUT = path.join(ROOT, 'src/icons/own.ts')
/** 직접 그린 아이콘 파일의 첫 줄: Lucide 와 같은 24 격자, 2 굵기, 둥근 끝 */
export const OWN_SVG_OPEN =
  '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'

/** `arrow-right` → `ArrowRight` (lucide-react 와 같은 이름) */
export const exportName = (name) => name.replace(/(^|-)([a-z0-9])/g, (_, __, c) => c.toUpperCase())

const ATTRS = {
  path: ['d'],
  circle: ['cx', 'cy', 'r', 'fill'],
  ellipse: ['cx', 'cy', 'rx', 'ry'],
  rect: ['x', 'y', 'width', 'height', 'rx', 'ry'],
  line: ['x1', 'y1', 'x2', 'y2'],
  polyline: ['points'],
  polygon: ['points'],
}

const escape = (v) => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

/** [[tag, attrs], …] → `<path d="…"/>…` (모르는 태그·속성은 거부: 생성물에 낯선 것이 섞이지 않게) */
function body(name, nodes) {
  return nodes
    .map(([tag, attrs]) => {
      const allowed = ATTRS[tag]
      if (!allowed) throw new Error(`${name}: unknown element <${tag}>`)
      const parts = Object.entries(attrs).map(([key, value]) => {
        if (key === 'key') return ''
        if (!allowed.includes(key)) throw new Error(`${name}: unknown attribute ${tag}.${key}`)
        return ` ${key}="${escape(value)}"`
      })
      return `<${tag}${parts.join('')}/>`
    })
    .join('')
}

/** 옛 이름(별칭) → 지금 이름. lucide-static 의 icons/ 에서 내용이 같은 파일을 찾는다. */
function aliases(names) {
  const inner = (file) => readFileSync(file, 'utf8').replace(/<!--[\s\S]*?-->/g, '').replace(/class="[^"]*"/, '').replace(/\s+/g, ' ').trim()
  const known = new Set(names)
  const byContent = new Map()
  for (const name of names) byContent.set(inner(path.join(LUCIDE, 'icons', `${name}.svg`)), name)
  const out = {}
  for (const file of readdirSync(path.join(LUCIDE, 'icons'))) {
    const name = file.replace(/\.svg$/, '')
    if (known.has(name)) continue
    const target = byContent.get(inner(path.join(LUCIDE, 'icons', file)))
    if (target) out[name] = target
  }
  return out
}

/** icons/<name>.svg → [[tag, attrs], …]. 첫 줄은 OWN_SVG_OPEN 그대로, 안은 닫힌 요소만 (변형·채움·클래스 없이). */
export function ownNodes(name, text) {
  const where = `icons/${name}.svg`
  const source = text.trim()
  if (!source.startsWith(OWN_SVG_OPEN) || !source.endsWith('</svg>')) throw new Error(`${where}: must start with the shared <svg …> line and end with </svg>`)
  const nodes = []
  const rest = source.slice(OWN_SVG_OPEN.length, -'</svg>'.length).replace(/<([a-z]+)((?:\s+[a-z-]+="[^"]*")*)\s*\/>/g, (_, tag, attrs) => {
    nodes.push([tag, Object.fromEntries([...attrs.matchAll(/([a-z-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]))])
    return ''
  })
  if (rest.trim()) throw new Error(`${where}: only self-closing shape elements may sit inside <svg>`)
  if (!nodes.length) throw new Error(`${where}: draws nothing`)
  for (const [tag, attrs] of nodes) {
    for (const [key, value] of Object.entries(attrs)) {
      if (key === 'fill' && value !== 'currentColor') throw new Error(`${where}: fill may only be currentColor`)
      if (key !== 'fill' && key !== 'd' && key !== 'points' && !/^-?(\d+\.?\d*|\.\d+)$/.test(value)) throw new Error(`${where}: ${tag}.${key} must be a number`)
    }
  }
  return nodes
}

/** 직접 그린 아이콘: 이름 순. Lucide 이름·옛 이름과 겹치면 던진다 (같은 이름이 두 그림을 가리키지 않게). */
export function ownIcons(taken = new Set()) {
  const tags = JSON.parse(readFileSync(path.join(OWN, 'tags.json'), 'utf8'))
  const names = readdirSync(OWN)
    .filter((f) => f.endsWith('.svg'))
    .map((f) => f.slice(0, -4))
    .sort()
  for (const name of Object.keys(tags)) if (!names.includes(name)) throw new Error(`icons/tags.json: ${name} has no icons/${name}.svg`)
  return names.map((name) => {
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) throw new Error(`icons/${name}.svg: name must be kebab-case`)
    if (taken.has(name)) throw new Error(`icons/${name}.svg: Lucide already has an icon (or an old name) called ${name}`)
    if (!Array.isArray(tags[name]) || tags[name].length < 3) throw new Error(`icons/tags.json: ${name} needs at least three search words`)
    return { name, id: exportName(name), tags: tags[name], body: body(name, ownNodes(name, readFileSync(path.join(OWN, `${name}.svg`), 'utf8'))), set: 'tobiglass' }
  })
}

/** 사이트·테스트용: 이름, 내보낸 이름, 검색어, 본문, 출처(lucide | tobiglass). 이름 순. */
export function iconCatalog() {
  const nodes = JSON.parse(readFileSync(path.join(LUCIDE, 'icon-nodes.json'), 'utf8'))
  const tags = JSON.parse(readFileSync(path.join(LUCIDE, 'tags.json'), 'utf8'))
  const names = Object.keys(nodes).sort()
  const alias = aliases(names)
  const lucide = names.map((name) => ({ name, id: exportName(name), tags: tags[name] ?? [], body: body(name, nodes[name]), set: 'lucide' }))
  const own = ownIcons(new Set([...names, ...Object.keys(alias)]))
  return {
    version: JSON.parse(readFileSync(path.join(LUCIDE, 'package.json'), 'utf8')).version,
    icons: [...lucide, ...own].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0)),
    aliases: alias,
  }
}

const constLine = (i) => `export const ${i.id}: IconData = ['${i.name}', '${i.body.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}']`

/** 내용이 같으면 쓰지 않는다 (감시 중인 도구가 다시 돌지 않게) */
function write(file, text) {
  if (existsSync(file) && readFileSync(file, 'utf8') === text) return
  mkdirSync(path.dirname(file), { recursive: true })
  writeFileSync(file, text)
}

function generate() {
  const { version, icons, aliases: alias } = iconCatalog()
  const seen = new Set()
  for (const icon of icons) {
    if (!/^[A-Z][A-Za-z0-9]*$/.test(icon.id)) throw new Error(`bad export name ${icon.id}`)
    if (seen.has(icon.id)) throw new Error(`duplicate export name ${icon.id}`)
    seen.add(icon.id)
  }
  const lucide = icons.filter((i) => i.set === 'lucide')
  const own = icons.filter((i) => i.set === 'tobiglass')
  write(
    OUT,
    [
      `// 생성물: scripts/icons.mjs 가 lucide-static ${version} 에서 만든다. 고치지 말 것.`,
      '/*! Icons from Lucide (https://lucide.dev). ISC License. Copyright (c) Lucide Icons and Contributors. See NOTICE. */',
      "import type { IconData } from './types'",
      '',
      `export const LUCIDE_VERSION = '${version}'`,
      '',
      ...lucide.map(constLine),
      '',
      '/** 옛 이름 → 지금 이름 (`<tobi-icon name>` 이 옛 이름도 찾게) */',
      `export const LUCIDE_ALIASES: Readonly<Record<string, string>> = ${JSON.stringify(alias)}`,
      '',
    ].join('\n'),
  )
  write(
    OWN_OUT,
    [
      '// 생성물: scripts/icons.mjs 가 icons/*.svg 에서 만든다. 고치지 말 것.',
      '/*! tobiGlass original icons. MIT License. Copyright (c) 2026 tobiGlass contributors. */',
      "import type { IconData } from './types'",
      '',
      ...own.map(constLine),
      '',
    ].join('\n'),
  )
  return { lucide: lucide.length, own: own.length }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const counts = generate()
  console.log(`icons: ${counts.lucide} from lucide-static → src/icons/lucide.ts, ${counts.own} from icons/ → src/icons/own.ts`)
}
