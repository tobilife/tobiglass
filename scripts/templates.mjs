// 템플릿을 읽고 규칙을 검사한다. 규칙을 어긴 파일이 있으면 던진다.
import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export const ROOT = fileURLToPath(new URL('..', import.meta.url))
export const SITE = 'https://tobilife.github.io/tobiglass'
export const CATEGORIES = ['Marketing', 'Auth', 'App', 'Navigation', 'Feedback', 'Commerce', 'Content', 'Data', 'Forms', 'Desktop']
export const LOCAL_SCRIPT = '<script src="../dist/tobiglass.global.js"></script>'

const META = /^<!-- @meta (\{.*\}) -->\n/

export function loadTemplates() {
  const dir = ROOT + 'templates/'
  const problems = []
  const seen = new Set()
  const templates = []
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.html')).sort()) {
    const fail = (why) => problems.push(`${file}: ${why}`)
    const source = readFileSync(dir + file, 'utf8')
    const match = META.exec(source)
    if (!match) {
      fail('first line must be <!-- @meta {…} -->')
      continue
    }
    let meta
    try {
      meta = JSON.parse(match[1])
    } catch {
      fail('@meta is not valid JSON')
      continue
    }
    const html = source.slice(match[0].length)
    for (const key of ['id', 'slug', 'title', 'category', 'summary']) if (typeof meta[key] !== 'string' || !meta[key].trim()) fail(`@meta.${key} is required`)
    if (!Array.isArray(meta.tags) || !meta.tags.length) fail('@meta.tags must list at least one tag')
    if (file !== `${meta.id}-${meta.slug}.html`) fail('file name must be <id>-<slug>.html')
    if (!/^\d{2,4}$/.test(meta.id ?? '')) fail('@meta.id must be two to four digits')
    if (seen.has(meta.id)) fail(`duplicate id ${meta.id}`)
    seen.add(meta.id)
    if (!CATEGORIES.includes(meta.category)) fail(`category must be one of ${CATEGORIES.join(', ')}`)
    if ((meta.summary ?? '').length > 160) fail('summary is longer than 160 characters')
    if (!html.startsWith('<!doctype html>')) fail('must start with <!doctype html> after @meta')
    if (!/<html lang="[a-z-]+">/i.test(html)) fail('<html> needs a lang')
    if (!html.includes('<meta name="viewport"')) fail('missing viewport meta')
    if (!/<title>[^<]+<\/title>/.test(html)) fail('missing <title>')
    if (html.split(LOCAL_SCRIPT).length !== 2) fail(`must load the library exactly once with ${LOCAL_SCRIPT}`)
    // 혼자 서야 한다: 바깥 자원을 부르지 않는다
    if (/(src|href)\s*=\s*["']?(https?:)?\/\//i.test(html) || /url\(\s*["']?(https?:)?\/\//i.test(html) || /@import/i.test(html)) fail('no external resources')
    if (!/data-glass|<tobi-/.test(html)) fail('uses no glass')
    if (!html.includes('light-dark(') || !html.includes(':root[data-theme=dark]{color-scheme:dark}')) fail('must support light and dark: light-dark() colours and the data-theme override')
    if (html.includes('prefers-color-scheme')) fail('use light-dark() instead of prefers-color-scheme, so data-theme can override the system')
    if (/@keyframes|animation\s*:/.test(html) && !html.includes('prefers-reduced-motion')) fail('animates without a prefers-reduced-motion rule')
    if (/\son[a-z]+\s*=\s*["']/i.test(html)) fail('no inline event handlers')
    if (!/data-reveal/.test(html)) fail('no entrance motion: add data-reveal or data-reveal-stagger')
    if (!/scroll-behavior:\s*smooth/.test(html)) fail('add html{scroll-behavior:smooth} (with a prefers-reduced-motion rule)')
    if (/<img(?![^>]*\salt=)/i.test(html)) fail('<img> without alt')
    // `font: 600 15px/1 inherit` 은 잘못된 단축 속성이라 통째로 버려지고 브라우저 기본 글꼴이 된다
    if (/font\s*:[^;}]*\d(px|rem|em|%)[^;}]*\sinherit\s*[;}]/i.test(html)) fail('invalid font shorthand: a size with inherit is dropped; use font:inherit then font-weight/font-size')
    templates.push({ ...meta, file, html })
  }
  if (problems.length) throw new Error('Template rules broken:\n  ' + problems.join('\n  '))
  if (!templates.length) throw new Error('No templates found')
  // 번호순 (자릿수가 달라도)
  templates.sort((a, b) => Number(a.id) - Number(b.id))
  return templates
}

/** 복사해 가는 코드: 라이브러리를 공개 주소에서 부른다. */
export function standalone(template) {
  const header = `<!-- tobiglass template ${template.id} "${template.title}" · MIT · ${SITE}/templates/#${template.id} -->\n`
  return header + template.html.replace(LOCAL_SCRIPT, () => `<script src="${SITE}/tobiglass.global.js"></script>`)
}

/** AI 코딩 도구에 붙여 넣는 프롬프트. */
export function prompt(template) {
  return `Port this tobiglass template into my project.

Template: ${template.title} (#${template.id}, ${template.category})
What it is: ${template.summary}
Insertion point: [where it goes in my app]

Before writing code:
1. Check my framework, styling and theming setup, and whether tobiglass is already installed. If not, load it the way the template does (the <script> tag) or install the package and import 'tobiglass/auto' and 'tobiglass/elements'.
2. Keep every data-glass attribute and <tobi-*> element exactly as written: they are what draws the glass and what carries the keyboard, form and screen reader behaviour. Do not re-implement the glass in CSS or canvas.
3. Map the colour variables at the top of the <style> (--ink, --soft, --tint, --line, --accent, --bg) to my theme tokens. Keep both values of every light-dark() colour, and the data-theme override.
4. Replace the sample text, links and data with mine. Keep labels, aria attributes and the reduced-motion and colour-scheme rules.
5. Glass inside glass only bends its glass parent's contents: keep glass elements as siblings where the template has them as siblings.

Then report what you changed, what you could not check, and anything in my project that will stop the bend from showing (it needs a Chromium browser; others get a frosted fallback).

Code:

${standalone(template)}`
}
