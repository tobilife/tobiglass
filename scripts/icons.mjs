// Lucide 아이콘(lucide-static, ISC)을 tobiglass 아이콘 데이터로 바꾼다. 빌드·타입검사·테스트 전에 돈다.
// 결과: src/icons/lucide.ts (생성물, git 에 넣지 않음). 사이트용 목록은 iconCatalog() 로 준다.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const require = createRequire(import.meta.url)
const LUCIDE = path.dirname(require.resolve('lucide-static/package.json'))
const OUT = path.join(ROOT, 'src/icons/lucide.ts')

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

/** 사이트·테스트용: 이름, 내보낸 이름, 검색어, 본문 */
export function iconCatalog() {
  const nodes = JSON.parse(readFileSync(path.join(LUCIDE, 'icon-nodes.json'), 'utf8'))
  const tags = JSON.parse(readFileSync(path.join(LUCIDE, 'tags.json'), 'utf8'))
  const names = Object.keys(nodes).sort()
  return {
    version: JSON.parse(readFileSync(path.join(LUCIDE, 'package.json'), 'utf8')).version,
    icons: names.map((name) => ({ name, id: exportName(name), tags: tags[name] ?? [], body: body(name, nodes[name]) })),
    aliases: aliases(names),
  }
}

function generate() {
  const { version, icons, aliases: alias } = iconCatalog()
  const seen = new Set()
  for (const icon of icons) {
    if (!/^[A-Z][A-Za-z0-9]*$/.test(icon.id)) throw new Error(`bad export name ${icon.id}`)
    if (seen.has(icon.id)) throw new Error(`duplicate export name ${icon.id}`)
    seen.add(icon.id)
  }
  const lines = [
    `// 생성물: scripts/icons.mjs 가 lucide-static ${version} 에서 만든다. 고치지 말 것.`,
    '/*! Icons from Lucide (https://lucide.dev). ISC License. Copyright (c) Lucide Icons and Contributors. See NOTICE. */',
    "import type { IconData } from './types'",
    '',
    `export const LUCIDE_VERSION = '${version}'`,
    '',
    ...icons.map((i) => `export const ${i.id}: IconData = ['${i.name}', '${i.body.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}']`),
    '',
    '/** 옛 이름 → 지금 이름 (`<tobi-icon name>` 이 옛 이름도 찾게) */',
    `export const LUCIDE_ALIASES: Readonly<Record<string, string>> = ${JSON.stringify(alias)}`,
    '',
  ]
  const text = lines.join('\n')
  if (existsSync(OUT) && readFileSync(OUT, 'utf8') === text) return icons.length
  mkdirSync(path.dirname(OUT), { recursive: true })
  writeFileSync(OUT, text)
  return icons.length
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  console.log(`icons: ${generate()} from lucide-static → src/icons/lucide.ts`)
}
