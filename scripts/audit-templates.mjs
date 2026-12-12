// 템플릿 감사: 소스에서 읽을 수 있는 문제와, 브라우저 검사(e2e/templates.test.mjs)가 남긴 빚 목록을 합쳐
// 템플릿마다 점수와 고칠 점을 docs/templates-audit.md 에 쓴다.
// 사용: node scripts/audit-templates.mjs [--quality template-quality.json]
import { existsSync, readFileSync, writeFileSync } from 'node:fs'

import { loadTemplates, ROOT } from './templates.mjs'

const args = process.argv.slice(2)
const qualityFile = args.includes('--quality') ? args[args.indexOf('--quality') + 1] : null
const debt = JSON.parse(readFileSync(ROOT + 'e2e/template-debt.json', 'utf8'))
const quality = qualityFile && existsSync(qualityFile) ? JSON.parse(readFileSync(qualityFile, 'utf8')) : null

// --- 색 ---
const hexToRgb = (hex) => {
  let h = hex.slice(1)
  if (h.length === 3) h = [...h].map((c) => c + c).join('')
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))
}
/** sRGB → OKLCH 의 채도(C). 0.15 를 넘으면 꽤 진한 색, 0.25 는 형광에 가깝다. */
export function chroma([r, g, b]) {
  const lin = (v) => {
    const c = v / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  const [R, G, B] = [lin(r), lin(g), lin(b)]
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B)
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B)
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B)
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const Bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  return Math.hypot(A, Bb)
}

// --- 장면 ---
/** 장면 SVG 에서 흐림 묶음 밖의 또렷한 도형 수와, 그 도형들이 쓰는 색의 진하기. */
function scene(html) {
  const svg = /<div class="scene"[^>]*>([\s\S]*?)<\/div>/.exec(html)?.[1] ?? ''
  const body = svg.replace(/<defs>[\s\S]*?<\/defs>/, '').replace(/<g filter="url\(#scene-blur\)">[\s\S]*?<\/g>/, '')
  const shapes = [...body.matchAll(/<(circle|ellipse|rect|path|line|polygon|polyline|use|text)\b[^>]*>/g)].filter((m) => !/class="grain"/.test(m[0]))
  const classes = new Set(shapes.flatMap((m) => /class="([^"]+)"/.exec(m[0])?.[1].split(/\s+/) ?? []))
  const rules = [...html.matchAll(/\.scene \.([a-z0-9-]+)\{([^}]*)\}/g)]
  let light = 0
  let dark = 0
  for (const [, cls, decl] of rules) {
    if (!classes.has(cls)) continue
    for (const [, a, b] of decl.matchAll(/light-dark\((#[0-9a-f]{3,6})\s*,\s*(#[0-9a-f]{3,6})\)/gi)) {
      light = Math.max(light, chroma(hexToRgb(a)))
      dark = Math.max(dark, chroma(hexToRgb(b)))
    }
  }
  return { crisp: shapes.length, light, dark }
}

// --- 소스에서 읽는 문제 ---
/** 템플릿이 쓰는 글자 크기 사다리 (px). docs/templates-authoring.md와 같다. 큰 제목은 이 값들을 clamp()로 잇는다. */
export const TYPE_SCALE = [11, 12, 13, 14, 15, 16, 17, 18, 20, 22, 24, 28, 32, 34, 40, 44, 48, 56, 64]

function staticIssues(t) {
  const html = t.html
  const css = (/<style>([\s\S]*?)<\/style>/.exec(html)?.[1] ?? '').replace(/\/\*[\s\S]*?\*\//g, '')
  const out = []
  const s = scene(html)
  // 또렷한 도형이 많고 진하면 글자와 유리가 장면에 묻힌다
  const loud = s.crisp > 28 || Math.max(s.light, s.dark) > 0.2
  if (loud) out.push({ key: 'loud-scene', weight: 12, note: `busy backdrop: ${s.crisp} crisp shapes, strongest colour C=${Math.max(s.light, s.dark).toFixed(2)}` })
  const tiny = [...css.matchAll(/font-size:\s*(\d+(?:\.\d+)?)px/g)].map((m) => Number(m[1])).filter((n) => n < 12)
  if (tiny.length) out.push({ key: 'small-type', weight: 6, note: `${tiny.length} rule(s) below 12px (${[...new Set(tiny)].join(', ')}px)` })
  // 글자 크기는 한 사다리에서만 고른다: 반 픽셀이나 19·21·26px 같은 어중간한 크기는 한 화면의 위계를 흐린다
  const offScale = [...new Set([...css.matchAll(/font-size:\s*(\d+(?:\.\d+)?)px/g)].map((m) => Number(m[1])).filter((n) => !TYPE_SCALE.includes(n)))]
  if (offScale.length) out.push({ key: 'type-scale', weight: 2, note: `font sizes off the type scale: ${offScale.join(', ')}px` })
  const fixed = [...css.matchAll(/(?<![a-z-])(width|min-width):\s*(\d{3,})px/g)].filter((m) => Number(m[2]) > 300)
  if (fixed.length) out.push({ key: 'fixed-width', weight: 4, note: `fixed widths over 300px: ${fixed.map((m) => m[0]).slice(0, 3).join(', ')}` })
  const glass = (html.match(/data-glass(?![-\w])/g) ?? []).length
  if (glass > 40) out.push({ key: 'glass-heavy', weight: 4, note: `${glass} glass surfaces (more than 40 costs GPU on phones)` })
  if (!/:focus-visible/.test(css)) out.push({ key: 'no-focus-style', weight: 6, note: 'no :focus-visible rule' })
  const radios = (html.match(/type="radio"/g) ?? []).length
  if (radios >= 3 && !/<tobi-(segmented|radio-group)/.test(html)) out.push({ key: 'hand-rolled', weight: 3, note: `${radios} hand-styled radio inputs (use <tobi-radio-group>, or <tobi-segmented> for a short row)` })
  if (/role="listbox"/.test(html) && !/role="combobox"/.test(html) && !/<tobi-listbox/.test(html)) out.push({ key: 'hand-rolled', weight: 4, note: 'hand-rolled role="listbox" (use <tobi-listbox>)' })
  if (/<details/.test(html) && !/<tobi-disclosure/.test(html)) out.push({ key: 'hand-rolled', weight: 2, note: 'bare <details> (wrap in <tobi-disclosure> for the shared look and the opening motion)' })
  // 자리에 붙어 뜨는 비모달 말풍선은 네이티브 popover로 맨 위 층에 띄우면 손으로 만든 것이 아니다 (tobi-dialog는 모달이다)
  if ([...html.matchAll(/<[^>]*role="dialog"[^>]*>/g)].some((m) => !/\spopover(=|\s|>)/.test(m[0])) && !/<tobi-dialog/.test(html)) out.push({ key: 'hand-rolled', weight: 6, note: 'hand-rolled role="dialog" (use <tobi-dialog>)' })
  if (/type="range"/.test(html)) out.push({ key: 'hand-rolled', weight: 4, note: 'native range input (use <tobi-slider>)' })
  if (/type="checkbox"/.test(html)) out.push({ key: 'hand-rolled', weight: 4, note: 'native checkbox (use <tobi-checkbox> or <tobi-switch>)' })
  if (/lorem ipsum/i.test(html)) out.push({ key: 'placeholder-copy', weight: 10, note: 'lorem ipsum' })
  return { issues: out, scene: s, glass }
}

const DYNAMIC = {
  overflow320: { weight: 12, note: 'wider than a 320px phone' },
  tinyText: { weight: 6, note: 'text drawn below 11px' },
  targets: { weight: 8, note: 'touch targets below 24px that crowd each other' },
  contrast: { weight: 16, note: 'text under 4.5:1 (3:1 large) against what is drawn behind it' },
  solid: { weight: 10, note: 'text unreadable when reduced transparency turns glass solid' },
  focus: { weight: 12, note: 'keyboard focus missing or off screen' },
}

// --- 겹치는 템플릿 ---
const words = (t) => new Set([...t.tags, ...t.title.toLowerCase().split(/[^a-z]+/)].filter((w) => w.length > 2))
function overlaps(templates) {
  const pairs = []
  for (let i = 0; i < templates.length; i++)
    for (let j = i + 1; j < templates.length; j++) {
      const a = templates[i]
      const b = templates[j]
      if (a.category !== b.category) continue
      const A = words(a)
      const B = words(b)
      const inter = [...A].filter((w) => B.has(w)).length
      const jac = inter / (A.size + B.size - inter)
      if (jac >= 0.5) pairs.push([a, b, jac])
    }
  return pairs.sort((x, y) => y[2] - x[2])
}

const templates = loadTemplates()
const rows = templates.map((t) => {
  const found = staticIssues(t)
  const { scene: s, glass } = found
  const file = `${t.id}-${t.slug}.html`
  // 브라우저 검사가 320px 폰에서 실제로 쟀다면 그 결과가 정답이다: 가로 스크롤 상자 안의 넓은 표는 문제가 아니다
  const issues = quality ? found.issues.filter((i) => i.key !== 'fixed-width') : found.issues
  const owed = quality ? Object.keys(quality[file] ?? {}) : (debt[file] ?? [])
  for (const k of owed) issues.push({ key: k, weight: DYNAMIC[k]?.weight ?? 8, note: DYNAMIC[k]?.note ?? k, detail: quality?.[file]?.[k]?.slice(0, 2) })
  const score = Math.max(0, 100 - issues.reduce((n, i) => n + i.weight, 0))
  return { t, file, issues, score, scene: s, glass }
})

const pairs = overlaps(templates)
const byScore = [...rows].sort((a, b) => a.score - b.score || Number(a.t.id) - Number(b.t.id))
const count = (key) => rows.filter((r) => r.issues.some((i) => i.key === key)).length
const keys = [...new Set(rows.flatMap((r) => r.issues.map((i) => i.key)))].sort((a, b) => count(b) - count(a))
const cats = Object.entries(Object.groupBy(rows, (r) => r.t.category)).sort((a, b) => b[1].length - a[1].length)
const avg = (list) => (list.reduce((n, r) => n + r.score, 0) / list.length).toFixed(0)

const md = []
md.push('# Template audit', '')
md.push(`Generated by \`node scripts/audit-templates.mjs\` from ${rows.length} templates${quality ? ' and a browser run of e2e/templates.test.mjs' : ' and e2e/template-debt.json'}. Do not edit by hand.`, '')
md.push('## How a template is scored', '')
md.push('Each template starts at 100 and loses points for every problem below. Source checks read the HTML; browser checks come from `e2e/templates.test.mjs`, which measures the drawn page at 320 and 375 px in both themes (contrast is read from the pixels behind each piece of text, so glass and busy scenes count).', '')
md.push('| Problem | Points | Templates |', '| --- | ---: | ---: |')
const weightOf = (k) => rows.flatMap((r) => r.issues).find((i) => i.key === k)?.weight ?? 0
for (const k of keys) md.push(`| ${k} | ${weightOf(k)} | ${count(k)} |`)
md.push('', `Average score: ${avg(rows)}. Templates with no problems: ${rows.filter((r) => !r.issues.length).length}.`, '')
md.push('## Quality bar', '')
md.push(
  '- Realistic copy and data; no placeholders.',
  '- The shared tokens (`--ink`, `--soft`, `--tint`, `--line`, `--accent`, `--bg`), the radius and spacing steps, and a calm backdrop: colour fields carry the mood, crisp shapes stay quiet behind text.',
  '- Library controls (`<tobi-switch>`, `<tobi-checkbox>`, `<tobi-segmented>`, `<tobi-slider>`, `<tobi-radio-group>`, `<tobi-listbox>`, `<tobi-disclosure>`, `<tobi-dialog>`, toasts) instead of hand-made ones.',
  '- Keyboard and screen reader: names on every control, a visible focus ring on every stop, nothing focusable off screen.',
  '- Light and dark, reduced motion, reduced transparency.',
  '- One type scale: 11, 12, 13, 14, 15, 16, 17, 18, 20, 22, 24, 28, 32, 34, 40, 44, 48, 56 and 64 px (big titles may join two steps with `clamp()`).',
  '- Fits 320 px; touch targets at least 24 px; text at least 11 px and 4.5:1.',
  '- Passes the dead-control check and every browser test in Chromium and the WebGL path.',
  '',
)
md.push('## Categories', '', '| Category | Templates | Average score |', '| --- | ---: | ---: |')
for (const [c, list] of cats) md.push(`| ${c} | ${list.length} | ${avg(list)} |`)
md.push('')
md.push('## Overlapping templates', '')
md.push('Pairs in the same category whose title and tags mostly match. Each is reviewed by hand: keep both when they show different patterns, otherwise fold the weaker into the stronger. A pair that is not in the reviewed list below shows "to review".', '')
// 손으로 비교해 둘 다 남기기로 한 쌍(2026-12-11): 주제, 레이아웃, 상호작용이 서로 다르다
const KEPT = new Set(['188/294', '186/291', '179/264', '140/292', '189/295', '73/143', '76/289', '73/192', '97/267', '54/246', '73/188', '73/245', '143/188', '183/263'])
if (pairs.length) {
  md.push('| A | B | Overlap | Decision |', '| --- | --- | ---: | --- |')
  for (const [a, b, j] of pairs.slice(0, 40)) {
    const kept = KEPT.has(`${Number(a.id)}/${Number(b.id)}`) || KEPT.has(`${Number(b.id)}/${Number(a.id)}`)
    md.push(`| ${a.id} ${a.title} | ${b.id} ${b.title} | ${(j * 100).toFixed(0)}% | ${kept ? 'kept: different subject and interaction' : 'to review'} |`)
  }
} else md.push('None found.')
md.push('')
md.push('## Order of work', '')
md.push('Batches of 15 to 30, lowest score first within each category, so every batch also leaves one area of the gallery consistent.', '')
md.push('## Every template', '', '| Template | Category | Score | What to fix |', '| --- | --- | ---: | --- |')
for (const r of byScore) {
  const fix = r.issues.map((i) => `**${i.key}**: ${i.note}${i.detail?.length ? ` (${i.detail.join('; ').replace(/\|/g, '/')})` : ''}`).join('<br>') || 'nothing found'
  md.push(`| ${r.t.id} ${r.t.title} | ${r.t.category} | ${r.score} | ${fix} |`)
}
writeFileSync(ROOT + 'docs/templates-audit.md', md.join('\n') + '\n')
console.log(`audit: ${rows.length} templates, average ${avg(rows)}, ${pairs.length} overlapping pairs → docs/templates-audit.md`)
